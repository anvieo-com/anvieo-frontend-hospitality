'use client';

import React, { useState, useEffect, useCallback, useMemo } from 'react';
import { createPortal } from 'react-dom';
import {
  Coffee, RefreshCw, Plus, Edit2, Trash2, CheckCircle,
  AlertCircle, AlertTriangle, X, Check, Search,
  Layers, FileText, Database, Copy, Sliders,
  Receipt, Sparkles, Building2, Ticket, QrCode,
  Calendar, Users, Clock, Utensils, Printer, Eye,
  ArrowRight, ShieldCheck, CheckSquare, Palette
} from 'lucide-react';
import { api, apiErrorMessage } from '@/lib/api';
import LoadingOverlay from '@/components/LoadingOverlay';

interface MealPlanCharge {
  id: string;
  meal_plan_id?: string;
  charge_name: string;
  frequency: 'PER_NIGHT' | 'PER_STAY';
  cost_adult: number;
  cost_child: number;
  cost_extra_adult: number;
  cost_extra_child: number;
  is_percentage: boolean;
  percentage_amount: number;
  print_coupon: boolean;
  meal_session: string;
}

interface MealPlanItem {
  id: string;
  alias: string;
  name: string;
  description: string;
  sort_key: number;
  post_charges_separately: boolean;
  is_active: boolean;
  charges_count: number;
  has_print_coupon: boolean;
  charges: MealPlanCharge[];
  created_at?: string;
}

interface CouponTemplate {
  id: string;
  name: string;
  is_default: boolean;
  width_px: number;
  height_px: number;
  suppress_caption: boolean;
  background_color: string;
  border_color: string;
  layout_config: Array<{
    id: string;
    label: string;
    field: string;
    x: number;
    y: number;
    font_size: number;
    font_weight: string;
    color: string;
    visible: boolean;
  }>;
}

interface GuestCoupon {
  id: string;
  coupon_no: string;
  folio_id: string;
  room_number: string;
  guest_name: string;
  meal_plan_alias: string;
  meal_plan_name: string;
  valid_for_date: string;
  meal_session: string;
  pax_adult: number;
  pax_child: number;
  is_redeemed: boolean;
  redeemed_at?: string;
  redeemed_by_staff?: string;
  created_at?: string;
}

export default function MealPlansPage() {
  const [mounted, setMounted] = useState(false);
  const [activeTab, setActiveTab] = useState<'MEAL_PLANS' | 'CHARGES_MATRIX' | 'COUPON_DESIGNER' | 'GUEST_COUPONS'>('MEAL_PLANS');

  useEffect(() => {
    setMounted(true);
  }, []);
  const [plans, setPlans] = useState<MealPlanItem[]>([]);
  const [coupons, setCoupons] = useState<GuestCoupon[]>([]);
  const [template, setTemplate] = useState<CouponTemplate | null>(null);
  const [stats, setStats] = useState<any>(null);
  const [loading, setLoading] = useState(true);
  const [toast, setToast] = useState<{ msg: string; ok: boolean } | null>(null);

  // Helper Formatter Rupiah (IDR)
  const formatRupiah = (val: number | string | undefined | null) => {
    const num = typeof val === 'string' ? parseFloat(val) : (val ?? 0);
    if (isNaN(num)) return 'Rp 0';
    return `Rp ${Math.round(num).toLocaleString('id-ID')}`;
  };

  // Filters
  const [searchPlan, setSearchPlan] = useState('');
  const [filterPlanStatus, setFilterPlanStatus] = useState('ALL');
  const [searchCoupon, setSearchCoupon] = useState('');
  const [filterCouponStatus, setFilterCouponStatus] = useState('ALL');
  const [filterCouponDate, setFilterCouponDate] = useState('');

  // Modal State: Create / Edit Meal Plan
  const [showPlanModal, setShowPlanModal] = useState(false);
  const [isEditingPlan, setIsEditingPlan] = useState(false);
  const [editingPlanId, setEditingPlanId] = useState<string | null>(null);
  const [planFormData, setPlanFormData] = useState({
    alias: '',
    name: '',
    description: '',
    sort_key: 1,
    post_charges_separately: false,
    is_active: true
  });
  const [savingPlan, setSavingPlan] = useState(false);

  // Modal State: Add / Edit Charge Rule (Default Rupiah)
  const [showChargeModal, setShowChargeModal] = useState(false);
  const [targetPlanId, setTargetPlanId] = useState<string>('');
  const [editingChargeId, setEditingChargeId] = useState<string | null>(null);
  const [chargeFormData, setChargeFormData] = useState({
    charge_name: '',
    frequency: 'PER_NIGHT' as 'PER_NIGHT' | 'PER_STAY',
    cost_adult: 75000,
    cost_child: 40000,
    cost_extra_adult: 75000,
    cost_extra_child: 40000,
    is_percentage: false,
    percentage_amount: 0.00,
    print_coupon: true,
    meal_session: 'BREAKFAST'
  });
  const [savingCharge, setSavingCharge] = useState(false);

  // Modal State: Issue Coupons Manual
  const [showIssueModal, setShowIssueModal] = useState(false);
  const [issueFormData, setIssueFormData] = useState({
    folio_id: 'FOL-2026-905',
    room_no: '204',
    guest_name: 'Mr. Rendy Ariawindana',
    plan_alias: 'AP',
    arrival_date: new Date().toISOString().split('T')[0],
    departure_date: new Date(Date.now() + 2 * 86400000).toISOString().split('T')[0],
    adults: 2,
    children: 1,
    extra_adults: 0,
    extra_children: 0
  });
  const [issuingCoupons, setIssuingCoupons] = useState(false);

  // Modal State: Redeem Coupon
  const [showRedeemModal, setShowRedeemModal] = useState(false);
  const [selectedCouponForRedeem, setSelectedCouponForRedeem] = useState<GuestCoupon | null>(null);
  const [redeemStaff, setRedeemStaff] = useState('Front Desk / Restaurant Cashier');
  const [redeeming, setRedeeming] = useState(false);

  // Visual Designer State
  const [designerWidth, setDesignerWidth] = useState(380);
  const [designerHeight, setDesignerHeight] = useState(200);
  const [suppressCaption, setSuppressCaption] = useState(false);
  const [bgColor, setBgColor] = useState('#FFFFFF');
  const [borderColor, setBorderColor] = useState('#E2E8F0');
  const [layoutItems, setLayoutItems] = useState<any[]>([]);
  const [savingTemplate, setSavingTemplate] = useState(false);

  const showToast = (msg: string, ok = true) => {
    setToast({ msg, ok });
    setTimeout(() => setToast(null), 4000);
  };

  // Fetch Plans
  const fetchPlans = useCallback(async () => {
    try {
      const res = await api.get('/hotel-config/meal-plans');
      if (res && res.meal_plans) {
        setPlans(res.meal_plans);
        setStats(res.stats);
      }
    } catch (err: any) {
      console.error('Error fetching meal plans:', err);
    }
  }, []);

  // Fetch Coupons
  const fetchCoupons = useCallback(async () => {
    try {
      const res = await api.get('/hotel-config/meal-coupons');
      if (Array.isArray(res)) {
        setCoupons(res);
      }
    } catch (err: any) {
      console.error('Error fetching coupons:', err);
    }
  }, []);

  // Fetch Templates
  const fetchTemplates = useCallback(async () => {
    try {
      const res = await api.get('/hotel-config/coupon-templates');
      if (Array.isArray(res) && res.length > 0) {
        const def = res.find(t => t.is_default) || res[0];
        setTemplate(def);
        setDesignerWidth(def.width_px || 380);
        setDesignerHeight(def.height_px || 200);
        setSuppressCaption(def.suppress_caption || false);
        setBgColor(def.background_color || '#FFFFFF');
        setBorderColor(def.border_color || '#E2E8F0');
        setLayoutItems(def.layout_config || []);
      }
    } catch (err: any) {
      console.error('Error fetching templates:', err);
    }
  }, []);

  const reloadAll = useCallback(async () => {
    setLoading(true);
    await Promise.all([fetchPlans(), fetchCoupons(), fetchTemplates()]);
    setLoading(false);
  }, [fetchPlans, fetchCoupons, fetchTemplates]);

  useEffect(() => {
    reloadAll();
  }, [reloadAll]);

  // Filtered Plans
  const filteredPlans = useMemo(() => {
    return plans.filter(p => {
      const matchSearch =
        !searchPlan ||
        p.name.toLowerCase().includes(searchPlan.toLowerCase()) ||
        p.alias.toLowerCase().includes(searchPlan.toLowerCase()) ||
        p.description.toLowerCase().includes(searchPlan.toLowerCase());

      const matchStatus =
        filterPlanStatus === 'ALL' ||
        (filterPlanStatus === 'ACTIVE' && p.is_active) ||
        (filterPlanStatus === 'INACTIVE' && !p.is_active);

      return matchSearch && matchStatus;
    });
  }, [plans, searchPlan, filterPlanStatus]);

  // Filtered Coupons
  const filteredCoupons = useMemo(() => {
    return coupons.filter(c => {
      const matchSearch =
        !searchCoupon ||
        c.coupon_no.toLowerCase().includes(searchCoupon.toLowerCase()) ||
        c.room_number.toLowerCase().includes(searchCoupon.toLowerCase()) ||
        c.guest_name.toLowerCase().includes(searchCoupon.toLowerCase());

      const matchStatus =
        filterCouponStatus === 'ALL' ||
        (filterCouponStatus === 'REDEEMED' && c.is_redeemed) ||
        (filterCouponStatus === 'VALID' && !c.is_redeemed);

      const matchDate = !filterCouponDate || c.valid_for_date === filterCouponDate;

      return matchSearch && matchStatus && matchDate;
    });
  }, [coupons, searchCoupon, filterCouponStatus, filterCouponDate]);

  // Open Create Plan Modal
  const handleOpenCreatePlan = () => {
    setIsEditingPlan(false);
    setEditingPlanId(null);
    setPlanFormData({
      alias: '',
      name: '',
      description: '',
      sort_key: plans.length + 1,
      post_charges_separately: false,
      is_active: true
    });
    setShowPlanModal(true);
  };

  // Open Edit Plan Modal
  const handleOpenEditPlan = (plan: MealPlanItem) => {
    setIsEditingPlan(true);
    setEditingPlanId(plan.id);
    setPlanFormData({
      alias: plan.alias,
      name: plan.name,
      description: plan.description || '',
      sort_key: plan.sort_key,
      post_charges_separately: plan.post_charges_separately,
      is_active: plan.is_active
    });
    setShowPlanModal(true);
  };

  // Save Meal Plan
  const handleSavePlan = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!planFormData.alias.trim() || !planFormData.name.trim()) {
      showToast('Alias dan Nama Meal Plan wajib diisi.', false);
      return;
    }

    setSavingPlan(true);
    try {
      if (isEditingPlan && editingPlanId) {
        await api.put(`/hotel-config/meal-plans/${editingPlanId}`, planFormData);
        showToast(`Meal plan '${planFormData.name}' berhasil diperbarui.`);
      } else {
        await api.post('/hotel-config/meal-plans', planFormData);
        showToast(`Meal plan '${planFormData.name}' berhasil ditambahkan.`);
      }
      setShowPlanModal(false);
      await fetchPlans();
    } catch (err: any) {
      showToast(apiErrorMessage(err, 'Gagal menyimpan meal plan.'), false);
    } finally {
      setSavingPlan(false);
    }
  };

  // Delete Meal Plan
  const handleDeletePlan = async (plan: MealPlanItem) => {
    if (!confirm(`Hapus Meal Plan '${plan.name}' (${plan.alias})? Seluruh aturan biaya terkait juga akan dihapus.`)) {
      return;
    }
    try {
      await api.delete(`/hotel-config/meal-plans/${plan.id}`);
      showToast(`Meal plan '${plan.name}' berhasil dihapus.`);
      await fetchPlans();
    } catch (err: any) {
      showToast(apiErrorMessage(err, 'Gagal menghapus meal plan.'), false);
    }
  };

  // Open Add Charge Modal
  const handleOpenAddCharge = (planId?: string) => {
    const selectedId = planId || (plans[0]?.id || '');
    setTargetPlanId(selectedId);
    setEditingChargeId(null);
    setChargeFormData({
      charge_name: 'Breakfast Buffet',
      frequency: 'PER_NIGHT',
      cost_adult: 75000,
      cost_child: 40000,
      cost_extra_adult: 75000,
      cost_extra_child: 40000,
      is_percentage: false,
      percentage_amount: 0.00,
      print_coupon: true,
      meal_session: 'BREAKFAST'
    });
    setShowChargeModal(true);
  };

  // Open Edit Charge Modal
  const handleOpenEditCharge = (planId: string, charge: MealPlanCharge) => {
    setTargetPlanId(planId);
    setEditingChargeId(charge.id);
    setChargeFormData({
      charge_name: charge.charge_name,
      frequency: charge.frequency,
      cost_adult: charge.cost_adult,
      cost_child: charge.cost_child,
      cost_extra_adult: charge.cost_extra_adult,
      cost_extra_child: charge.cost_extra_child,
      is_percentage: charge.is_percentage,
      percentage_amount: charge.percentage_amount,
      print_coupon: charge.print_coupon,
      meal_session: charge.meal_session
    });
    setShowChargeModal(true);
  };

  // Save Charge Rule
  const handleSaveCharge = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!targetPlanId) {
      showToast('Pilih meal plan tujuan.', false);
      return;
    }

    setSavingCharge(true);
    try {
      if (editingChargeId) {
        await api.put(`/hotel-config/meal-plans/charges/${editingChargeId}`, chargeFormData);
        showToast('Aturan biaya berhasil diperbarui.');
      } else {
        await api.post(`/hotel-config/meal-plans/${targetPlanId}/charges`, chargeFormData);
        showToast('Aturan biaya baru berhasil ditambahkan.');
      }
      setShowChargeModal(false);
      await fetchPlans();
    } catch (err: any) {
      showToast(apiErrorMessage(err, 'Gagal menyimpan aturan biaya.'), false);
    } finally {
      setSavingCharge(false);
    }
  };

  // Delete Charge Rule
  const handleDeleteCharge = async (chargeId: string) => {
    if (!confirm('Hapus aturan biaya ini dari meal plan?')) return;
    try {
      await api.delete(`/hotel-config/meal-plans/charges/${chargeId}`);
      showToast('Aturan biaya berhasil dihapus.');
      await fetchPlans();
    } catch (err: any) {
      showToast(apiErrorMessage(err, 'Gagal menghapus aturan biaya.'), false);
    }
  };

  // Issue Coupons Handler
  const handleIssueCoupons = async (e: React.FormEvent) => {
    e.preventDefault();
    setIssuingCoupons(true);
    try {
      const res = await api.post('/hotel-config/meal-coupons/issue', issueFormData);
      showToast(apiErrorMessage(res, 'Kupon berhasil diterbitkan.'));
      setShowIssueModal(false);
      await Promise.all([fetchCoupons(), fetchPlans()]);
    } catch (err: any) {
      showToast(apiErrorMessage(err, 'Gagal menerbitkan kupon.'), false);
    } finally {
      setIssuingCoupons(false);
    }
  };

  // Redeem Coupon Handler
  const handleRedeemCoupon = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedCouponForRedeem) return;

    setRedeeming(true);
    try {
      const res = await api.post(`/hotel-config/meal-coupons/${selectedCouponForRedeem.coupon_no}/redeem`, {
        staff_name: redeemStaff
      });
      showToast(apiErrorMessage(res, 'Kupon berhasil ditebus.'));
      setShowRedeemModal(false);
      await fetchCoupons();
    } catch (err: any) {
      showToast(apiErrorMessage(err, 'Gagal menebus kupon.'), false);
    } finally {
      setRedeeming(false);
    }
  };

  // Save Coupon Designer Template
  const handleSaveDesigner = async () => {
    setSavingTemplate(true);
    try {
      await api.post('/hotel-config/coupon-templates', {
        name: template?.name || 'Standard Hotel Breakfast & Dining Voucher (380x200)',
        is_default: true,
        width_px: designerWidth,
        height_px: designerHeight,
        suppress_caption: suppressCaption,
        background_color: bgColor,
        border_color: borderColor,
        layout_config: layoutItems
      });
      showToast('Desain template voucher berhasil disimpan.');
      await fetchTemplates();
    } catch (err: any) {
      showToast(apiErrorMessage(err, 'Gagal menyimpan template voucher.'), false);
    } finally {
      setSavingTemplate(false);
    }
  };

  // Seed / Reset Default Baseline
  const handleSeedDefault = async () => {
    if (!confirm('Inisialisasi ulang master meal plans baseline (AP, MAP, CP, EP) dan template voucher?')) return;
    setLoading(true);
    try {
      const res = await api.post('/hotel-config/meal-plans/seed-default', {});
      showToast(apiErrorMessage(res, 'Master Meal Plan berhasil diinisialisasi.'));
      await reloadAll();
    } catch (err: any) {
      showToast(apiErrorMessage(err, 'Gagal menginisialisasi Meal Plan.'), false);
      setLoading(false);
    }
  };


  // Export CSV
  const handleExportCSV = () => {
    if (plans.length === 0) return;
    const headers = ['Alias', 'Name', 'Sort Key', 'Charges Count', 'Folio Mode', 'Print Coupon', 'Status', 'Description'];
    const rows = plans.map(p => [
      p.alias,
      `"${p.name.replace(/"/g, '""')}"`,
      p.sort_key,
      p.charges_count,
      p.post_charges_separately ? 'Separate Line' : 'Inclusive',
      p.has_print_coupon ? 'Yes' : 'No',
      p.is_active ? 'Active' : 'Inactive',
      `"${(p.description || '').replace(/"/g, '""')}"`
    ]);

    const csvContent = 'data:text/csv;charset=utf-8,' + [headers.join(','), ...rows.map(e => e.join(','))].join('\n');
    const encodedUri = encodeURI(csvContent);
    const link = document.createElement('a');
    link.setAttribute('href', encodedUri);
    link.setAttribute('download', `meal_plans_${new Date().toISOString().split('T')[0]}.csv`);
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    showToast('File CSV berhasil diunduh.');
  };

  return (
    <div className="erp-page">
      {/* 1. Loading & Toast Overlays */}
      <LoadingOverlay loading={loading} text="Memuat konfigurasi Meal Plan & Kupon..." />

      {/* Toast Notification */}
      {toast && (
        <div
          className={`erp-toast ${toast.ok ? 'success erp-toast-success' : 'error erp-toast-error'}`}
          style={{ position: 'fixed', top: 20, right: 20, zIndex: 99999 }}
        >
          {toast.ok ? <CheckCircle size={15} /> : <AlertCircle size={15} />}
          <span>{toast.msg}</span>
        </div>
      )}

      {/* 1. Pinned Top Bar (Sticky, Flush Top, No Margin Top) */}
      <div
        className="erp-topbar"
        style={{
          marginTop: 0,
          position: 'sticky',
          top: 0,
          zIndex: 40,
          flexShrink: 0,
        }}
      >
        <div>
          <div className="erp-topbar-title" style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
            <Coffee size={18} color="var(--brand)" />
            <span>Meal Plan & Dynamic Voucher Engine</span>
            <span className="chip chip-purple" style={{ fontSize: 10, padding: '2px 8px' }}>F&B Automation</span>
          </div>
          <div className="erp-topbar-sub">
            Konfigurasi Hotel &middot; Paket Konsumsi (AP / MAP / CP / EP) &middot; Biaya Demografis, Generator Kupon & Voucher Designer
          </div>
        </div>

        <div style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
          <button className="erp-btn erp-btn-icon" onClick={reloadAll} title="Muat Ulang Data">
            <RefreshCw size={15} />
          </button>
          <button className="erp-btn erp-btn-icon" onClick={() => setActiveTab('COUPON_DESIGNER')} title="Voucher Designer & Inspector">
            <Palette size={15} />
          </button>
          <button className="erp-btn erp-btn-icon" onClick={handleExportCSV} title="Ekspor Daftar ke CSV">
            <FileText size={15} />
          </button>
          <button className="erp-btn erp-btn-icon" onClick={handleSeedDefault} title="Inisialisasi Ulang Baseline AP/MAP/CP/EP & Template">
            <Sparkles size={15} />
          </button>
          <button className="erp-btn erp-btn-icon" onClick={() => setShowIssueModal(true)} title="Terbitkan Kupon Makan Tamu">
            <Ticket size={15} />
          </button>
          <button className="erp-btn erp-btn-primary" onClick={handleOpenCreatePlan}>
            <Plus size={14} /> Tambah Meal Plan
          </button>
        </div>
      </div>

      {/* 2. Scrollable Content Area */}
      <div className="erp-scroll">
        {/* KPI Stat Cards */}
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(220px, 1fr))', gap: 14, marginBottom: 18 }}>
          <div className="erp-card" style={{ padding: '14px 16px' }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
              <span style={{ fontSize: 11, fontWeight: 700, color: 'var(--text-sub)', textTransform: 'uppercase' }}>
                Total Meal Plans
              </span>
              <Coffee size={16} color="var(--brand)" />
            </div>
            <div style={{ fontSize: 24, fontWeight: 800, color: 'var(--text-main)', marginTop: 4 }}>
              {stats?.total_plans || plans.length} Paket
            </div>
            <div style={{ fontSize: 11, color: 'var(--brand)', marginTop: 2, fontWeight: 600 }}>
              {stats?.active_plans || plans.filter(p => p.is_active).length} Aktif &middot; AP, MAP, CP, EP
            </div>
          </div>

          <div className="erp-card" style={{ padding: '14px 16px' }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
              <span style={{ fontSize: 11, fontWeight: 700, color: 'var(--text-sub)', textTransform: 'uppercase' }}>
                Aturan Biaya Demografis
              </span>
              <Sliders size={16} color="#3b82f6" />
            </div>
            <div style={{ fontSize: 24, fontWeight: 800, color: 'var(--text-main)', marginTop: 4 }}>
              {stats?.total_charges || plans.reduce((acc, p) => acc + p.charges_count, 0)} Rules
            </div>
            <div style={{ fontSize: 11, color: '#3b82f6', marginTop: 2, fontWeight: 600 }}>
              Dewasa & Anak &middot; Extra Pax
            </div>
          </div>

          <div className="erp-card" style={{ padding: '14px 16px' }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
              <span style={{ fontSize: 11, fontWeight: 700, color: 'var(--text-sub)', textTransform: 'uppercase' }}>
                Kupon Makan Tamu
              </span>
              <Ticket size={16} color="#10b981" />
            </div>
            <div style={{ fontSize: 24, fontWeight: 800, color: 'var(--text-main)', marginTop: 4 }}>
              {stats?.total_coupons_issued || coupons.length} Lembar
            </div>
            <div style={{ fontSize: 11, color: '#10b981', marginTop: 2, fontWeight: 600 }}>
              {stats?.total_coupons_redeemed || coupons.filter(c => c.is_redeemed).length} Ditebus &middot; {stats?.pending_coupons || coupons.filter(c => !c.is_redeemed).length} Siap Pakai
            </div>
          </div>

          <div className="erp-card" style={{ padding: '14px 16px' }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
              <span style={{ fontSize: 11, fontWeight: 700, color: 'var(--text-sub)', textTransform: 'uppercase' }}>
                Kebijakan Folio Tamu
              </span>
              <Receipt size={16} color="#8b5cf6" />
            </div>
            <div style={{ fontSize: 24, fontWeight: 800, color: '#8b5cf6', marginTop: 4 }}>
              Inclusive Rate
            </div>
            <div style={{ fontSize: 11, color: 'var(--text-sub)', marginTop: 2, fontWeight: 500 }}>
              Pemisahan via Internal Revenue Breakdown
            </div>
          </div>
        </div>

        {/* Tab Navigation Pill Bar */}
        <div style={{ display: 'flex', gap: 6, marginBottom: 16, borderBottom: '1px solid var(--border)', paddingBottom: 8, overflowX: 'auto' }}>
          <button
            className={`erp-btn ${activeTab === 'MEAL_PLANS' ? 'erp-btn-primary' : ''}`}
            onClick={() => setActiveTab('MEAL_PLANS')}
            style={{ fontSize: 12, padding: '6px 14px', borderRadius: 6, whiteSpace: 'nowrap' }}
          >
            <Coffee size={14} /> Master Meal Plan ({plans.length})
          </button>
          <button
            className={`erp-btn ${activeTab === 'CHARGES_MATRIX' ? 'erp-btn-primary' : ''}`}
            onClick={() => setActiveTab('CHARGES_MATRIX')}
            style={{ fontSize: 12, padding: '6px 14px', borderRadius: 6, whiteSpace: 'nowrap' }}
          >
            <Sliders size={14} /> Matrix Biaya Demografis
          </button>
          <button
            className={`erp-btn ${activeTab === 'COUPON_DESIGNER' ? 'erp-btn-primary' : ''}`}
            onClick={() => setActiveTab('COUPON_DESIGNER')}
            style={{ fontSize: 12, padding: '6px 14px', borderRadius: 6, whiteSpace: 'nowrap' }}
          >
            <Palette size={14} /> Voucher Designer & Inspector
          </button>
          <button
            className={`erp-btn ${activeTab === 'GUEST_COUPONS' ? 'erp-btn-primary' : ''}`}
            onClick={() => setActiveTab('GUEST_COUPONS')}
            style={{ fontSize: 12, padding: '6px 14px', borderRadius: 6, whiteSpace: 'nowrap' }}
          >
            <Ticket size={14} /> Kupon Tamu & Kasir ({coupons.length})
          </button>
        </div>

        {/* TAB 1: MASTER MEAL PLANS */}
        {activeTab === 'MEAL_PLANS' && (
          <div style={{ display: 'flex', flexDirection: 'column', gap: 14 }}>
            {/* Filter Bar */}
            <div className="erp-card" style={{ padding: '12px 16px', display: 'flex', gap: 12, alignItems: 'center', flexWrap: 'wrap' }}>
              <div style={{ flex: 1, position: 'relative', minWidth: 220 }}>
                <Search size={14} style={{ position: 'absolute', left: 12, top: '50%', transform: 'translateY(-50%)', color: 'var(--text-faint)' }} />
                <input
                  className="erp-input"
                  style={{ paddingLeft: 34, fontSize: 12 }}
                  placeholder="Cari berdasarkan alias (AP, MAP), nama paket, atau deskripsi..."
                  value={searchPlan}
                  onChange={e => setSearchPlan(e.target.value)}
                />
              </div>

              <select className="erp-select" style={{ width: 160, fontSize: 12 }} value={filterPlanStatus} onChange={e => setFilterPlanStatus(e.target.value)}>
                <option value="ALL">Semua Status</option>
                <option value="ACTIVE">Aktif Saja</option>
                <option value="INACTIVE">Nonaktif Saja</option>
              </select>
            </div>

            {/* Table */}
            <div className="erp-card">
              <div className="erp-card-header" style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                <div className="erp-card-label" style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
                  <Coffee size={14} />
                  <span>Daftar Master Meal Plan ({filteredPlans.length})</span>
                </div>
                <div style={{ fontSize: 11, color: 'var(--text-sub)' }}>
                  Urutan sort key mengatur urutan pilihan paket konsumsi pada front office reservasi
                </div>
              </div>

              <div style={{ overflowX: 'auto' }}>
                <table className="erp-table">
                  <thead>
                    <tr>
                      <th style={{ width: 70, textAlign: 'center' }}>Sort</th>
                      <th style={{ width: 90 }}>Alias</th>
                      <th style={{ width: 220 }}>Nama Paket Konsumsi</th>
                      <th>Deskripsi & Layanan Inklusif</th>
                      <th style={{ width: 110, textAlign: 'center' }}>Aturan Biaya</th>
                      <th style={{ width: 130, textAlign: 'center' }}>Cetak Kupon</th>
                      <th style={{ width: 140 }}>Folio Posting</th>
                      <th style={{ width: 90, textAlign: 'center' }}>Status</th>
                      <th style={{ width: 110, textAlign: 'center' }}>Aksi</th>
                    </tr>
                  </thead>
                  <tbody>
                    {filteredPlans.length === 0 ? (
                      <tr>
                        <td colSpan={9} style={{ textAlign: 'center', padding: 40, color: 'var(--text-faint)' }}>
                          Tidak ada meal plan yang ditemukan.
                        </td>
                      </tr>
                    ) : (
                      filteredPlans.map(plan => (
                        <tr key={plan.id}>
                          <td style={{ textAlign: 'center', fontWeight: 700, color: 'var(--text-sub)' }}>
                            <span style={{
                              display: 'inline-block',
                              width: 24,
                              height: 24,
                              lineHeight: '24px',
                              borderRadius: 4,
                              background: 'var(--surface-hover)',
                              fontSize: 11
                            }}>
                              {plan.sort_key}
                            </span>
                          </td>
                          <td>
                            <span style={{
                              fontFamily: 'monospace',
                              fontWeight: 800,
                              fontSize: 12,
                              color: 'var(--brand)',
                              background: 'rgba(99, 102, 241, 0.08)',
                              padding: '2px 6px',
                              borderRadius: 4
                            }}>
                              {plan.alias}
                            </span>
                          </td>
                          <td style={{ fontWeight: 600, color: 'var(--text-main)' }}>
                            {plan.name}
                          </td>
                          <td style={{ fontSize: 12, color: 'var(--text-sub)' }}>
                            {plan.description || '-'}
                          </td>
                          <td style={{ textAlign: 'center' }}>
                            <span className="chip" style={{ fontSize: 11, fontWeight: 600 }}>
                              {plan.charges_count} Layanan
                            </span>
                          </td>
                          <td style={{ textAlign: 'center' }}>
                            <span className={`chip ${plan.has_print_coupon ? 'chip-success' : 'chip-warning'}`} style={{ fontSize: 10 }}>
                              {plan.has_print_coupon ? 'Cetak Otomatis' : 'Tanpa Kupon'}
                            </span>
                          </td>
                          <td>
                            <span className={`chip ${plan.post_charges_separately ? 'chip-purple' : 'chip-info'}`} style={{ fontSize: 10 }}>
                              {plan.post_charges_separately ? 'Separate Line' : 'Inclusive'}
                            </span>
                          </td>
                          <td style={{ textAlign: 'center' }}>
                            <span className={`chip ${plan.is_active ? 'chip-success' : 'chip-warning'}`}>
                              {plan.is_active ? 'Aktif' : 'Nonaktif'}
                            </span>
                          </td>
                          <td style={{ textAlign: 'center' }}>
                            <div style={{ display: 'inline-flex', gap: 4 }}>
                              <button
                                className="erp-btn-icon"
                                title="Tambah aturan biaya ke paket ini"
                                onClick={() => handleOpenAddCharge(plan.id)}
                              >
                                <Plus size={13} />
                              </button>
                              <button
                                className="erp-btn-icon"
                                title="Edit meal plan"
                                onClick={() => handleOpenEditPlan(plan)}
                              >
                                <Edit2 size={13} />
                              </button>
                              <button
                                className="erp-btn-icon"
                                title="Hapus meal plan"
                                onClick={() => handleDeletePlan(plan)}
                                style={{ color: '#ef4444' }}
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
            </div>
          </div>
        )}

        {/* TAB 2: DEMOGRAPHIC CHARGES MATRIX */}
        {activeTab === 'CHARGES_MATRIX' && (
          <div style={{ display: 'flex', flexDirection: 'column', gap: 16 }}>
            <div className="erp-card" style={{ padding: '12px 16px', display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
              <div>
                <div style={{ fontSize: 14, fontWeight: 700, color: 'var(--text-main)' }}>
                  Matrix Pemetaan Biaya & Demografi Konsumsi Tamu
                </div>
                <div style={{ fontSize: 11, color: 'var(--text-sub)', marginTop: 2 }}>
                  Menghitung tarif konsumsi spesifik per kategori tamu: Dewasa (*Adult*), Anak (*Child*), Dewasa Ekstra (*Extra Adult*), dan Anak Ekstra (*Extra Child*).
                </div>
              </div>
              <button className="erp-btn erp-btn-primary" onClick={() => handleOpenAddCharge()}>
                <Plus size={14} /> Tambah Aturan Biaya
              </button>
            </div>

            <div style={{ display: 'flex', flexDirection: 'column', gap: 16 }}>
              {plans.map(p => (
                <div key={p.id} className="erp-card">
                  <div className="erp-card-header" style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                    <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                      <span style={{ fontFamily: 'monospace', fontWeight: 800, fontSize: 13, color: 'var(--brand)' }}>
                        {p.alias}
                      </span>
                      <span style={{ fontWeight: 700, fontSize: 13, color: 'var(--text-main)' }}>
                        {p.name}
                      </span>
                      <span className={`chip ${p.post_charges_separately ? 'chip-purple' : 'chip-info'}`} style={{ fontSize: 10 }}>
                        {p.post_charges_separately ? 'Terpisah di Folio' : 'Inklusif Kamar'}
                      </span>
                    </div>

                    <button
                      className="erp-btn"
                      style={{ height: 28, fontSize: 11 }}
                      onClick={() => handleOpenAddCharge(p.id)}
                    >
                      <Plus size={12} /> Tambah Layanan
                    </button>
                  </div>

                  <div style={{ overflowX: 'auto' }}>
                    <table className="erp-table" style={{ fontSize: 12 }}>
                      <thead>
                        <tr>
                          <th>Nama Layanan / Konsumsi</th>
                          <th style={{ width: 120 }}>Frekuensi Posting</th>
                          <th style={{ width: 100 }}>Sesi Makan</th>
                          <th style={{ width: 120, textAlign: 'right' }}>Cost / Dewasa (Rp)</th>
                          <th style={{ width: 110, textAlign: 'right' }}>Cost / Anak (Rp)</th>
                          <th style={{ width: 120, textAlign: 'right' }}>Extra Dewasa (Rp)</th>
                          <th style={{ width: 110, textAlign: 'right' }}>Extra Anak (Rp)</th>
                          <th style={{ width: 110, textAlign: 'center' }}>Cetak Kupon</th>
                          <th style={{ width: 90, textAlign: 'center' }}>Aksi</th>
                        </tr>
                      </thead>
                      <tbody>
                        {p.charges.length === 0 ? (
                          <tr>
                            <td colSpan={9} style={{ textAlign: 'center', padding: 24, color: 'var(--text-faint)' }}>
                              Belum ada aturan biaya untuk paket ini (Room Only).
                            </td>
                          </tr>
                        ) : (
                          p.charges.map(c => (
                            <tr key={c.id}>
                              <td style={{ fontWeight: 600, color: 'var(--text-main)' }}>
                                {c.charge_name}
                              </td>
                              <td>
                                <span className={`chip ${c.frequency === 'PER_NIGHT' ? 'chip-info' : 'chip-purple'}`} style={{ fontSize: 10 }}>
                                  {c.frequency === 'PER_NIGHT' ? 'Per Malam (Night Audit)' : 'Per Stay (Check-In)'}
                                </span>
                              </td>
                              <td>
                                <span className="chip" style={{ fontSize: 10, fontWeight: 600 }}>
                                  {c.meal_session}
                                </span>
                              </td>
                              <td style={{ textAlign: 'right', fontWeight: 600 }}>
                                {formatRupiah(c.cost_adult)}
                              </td>
                              <td style={{ textAlign: 'right', fontWeight: 500, color: 'var(--text-sub)' }}>
                                {formatRupiah(c.cost_child)}
                              </td>
                              <td style={{ textAlign: 'right', fontWeight: 500, color: 'var(--text-sub)' }}>
                                {formatRupiah(c.cost_extra_adult)}
                              </td>
                              <td style={{ textAlign: 'right', fontWeight: 500, color: 'var(--text-sub)' }}>
                                {formatRupiah(c.cost_extra_child)}
                              </td>
                              <td style={{ textAlign: 'center' }}>
                                <span className={`chip ${c.print_coupon ? 'chip-success' : 'chip-warning'}`} style={{ fontSize: 10 }}>
                                  {c.print_coupon ? 'Cetak Otomatis' : 'Nonaktif'}
                                </span>
                              </td>
                              <td style={{ textAlign: 'center' }}>
                                <div style={{ display: 'inline-flex', gap: 4 }}>
                                  <button
                                    className="erp-btn-icon"
                                    title="Edit aturan biaya"
                                    onClick={() => handleOpenEditCharge(p.id, c)}
                                  >
                                    <Edit2 size={13} />
                                  </button>
                                  <button
                                    className="erp-btn-icon"
                                    title="Hapus aturan biaya"
                                    onClick={() => handleDeleteCharge(c.id)}
                                    style={{ color: '#ef4444' }}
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
                </div>
              ))}
            </div>
          </div>
        )}

        {/* TAB 3: COUPON DESIGNER & PROPERTY INSPECTOR */}
        {activeTab === 'COUPON_DESIGNER' && (
          <div style={{ display: 'flex', flexDirection: 'column', gap: 16 }}>
            <div className="erp-card" style={{ padding: '12px 16px', display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
              <div>
                <div style={{ fontSize: 14, fontWeight: 700, color: 'var(--text-main)' }}>
                  Dynamic Coupon Template Designer & Layout Inspector
                </div>
                <div style={{ fontSize: 11, color: 'var(--text-sub)', marginTop: 2 }}>
                  Kustomisasi tata letak voucher cetak fisik/digital, dimensi kertas, font, dan opsi <strong>Suppress Caption</strong> untuk kertas blanko voucher pre-printed.
                </div>
              </div>

              <div style={{ display: 'flex', gap: 8 }}>
                <button className="erp-btn" onClick={() => fetchTemplates()}>
                  <RefreshCw size={13} /> Reset Layout
                </button>
                <button className="erp-btn erp-btn-primary" onClick={handleSaveDesigner} disabled={savingTemplate}>
                  <Check size={14} /> {savingTemplate ? 'Menyimpan...' : 'Simpan Desain Voucher'}
                </button>
              </div>
            </div>

            <div style={{ display: 'grid', gridTemplateColumns: 'minmax(420px, 1fr) 360px', gap: 16 }}>
              {/* Left Column: Visual Canvas Preview */}
              <div className="erp-card" style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center', padding: 30, background: 'var(--surface-hover)' }}>
                <div style={{ fontSize: 12, fontWeight: 700, color: 'var(--text-sub)', marginBottom: 14 }}>
                  LIVE CANVAS PREVIEW ({designerWidth} x {designerHeight} px)
                </div>

                {/* The Voucher Canvas */}
                <div
                  style={{
                    width: designerWidth,
                    height: designerHeight,
                    background: bgColor,
                    border: `1px solid ${borderColor}`,
                    borderRadius: 8,
                    boxShadow: '0 8px 24px rgba(0,0,0,0.15)',
                    position: 'relative',
                    overflow: 'hidden',
                    color: '#0f172a'
                  }}
                >
                  {/* Watermark / Background Styling */}
                  <div style={{ position: 'absolute', right: -20, bottom: -20, opacity: 0.04, pointerEvents: 'none' }}>
                    <Utensils size={180} />
                  </div>

                  {layoutItems.map(item => {
                    if (!item.visible) return null;
                    return (
                      <div
                        key={item.id}
                        style={{
                          position: 'absolute',
                          left: item.x,
                          top: item.y,
                          fontSize: item.font_size,
                          fontWeight: item.font_weight,
                          color: item.color,
                          whiteSpace: 'nowrap'
                        }}
                      >
                        {!suppressCaption && item.field === 'valid_date' && <span style={{ fontSize: 9, textTransform: 'uppercase', marginRight: 4, color: '#94a3b8' }}>Valid:</span>}
                        {!suppressCaption && item.field === 'room_number' && <span style={{ fontSize: 10, marginRight: 4, color: '#64748b' }}>RM:</span>}

                        {item.field === 'property_name' && 'ROYAL HERITAGE HOTEL & RESORT'}
                        {item.field === 'package_name' && 'AMERICAN PLAN (FULL BOARD)'}
                        {item.field === 'coupon_no' && 'CPN-AP-0916-1001'}
                        {item.field === 'room_number' && '204'}
                        {item.field === 'guest_name' && 'Mr. Rendy Ariawindana'}
                        {item.field === 'meal_session' && 'BREAKFAST BUFFET'}
                        {item.field === 'valid_date' && '16 Sep 2026'}
                        {item.field === 'pax_summary' && '2 Adults, 1 Child'}
                        {item.field === 'signature' && '__________________ (Duty Sign)'}
                      </div>
                    );
                  })}
                </div>

                <div style={{ marginTop: 16, fontSize: 11, color: 'var(--text-sub)', textAlign: 'center' }}>
                  {suppressCaption ? (
                    <span style={{ color: '#3b82f6', fontWeight: 600 }}>* Mode Suppress Caption Aktif: Hanya nilai dinamis yang dicetak.</span>
                  ) : (
                    <span>* Mode Standar: Mencetak label caption lengkap beserta nilai transaksi.</span>
                  )}
                </div>
              </div>

              {/* Right Column: Property Inspector */}
              <div className="erp-card" style={{ padding: 18, display: 'flex', flexDirection: 'column', gap: 14 }}>
                <div style={{ fontSize: 13, fontWeight: 700, color: 'var(--text-main)', borderBottom: '1px solid var(--border)', paddingBottom: 8 }}>
                  Property Inspector & Parameter Cetak
                </div>

                <div className="erp-form-row">
                  <div className="erp-field" style={{ flex: 1 }}>
                    <label className="erp-label">Width (px)</label>
                    <input
                      type="number"
                      className="erp-input"
                      value={designerWidth}
                      onChange={e => setDesignerWidth(parseInt(e.target.value) || 380)}
                    />
                  </div>
                  <div className="erp-field" style={{ flex: 1 }}>
                    <label className="erp-label">Height (px)</label>
                    <input
                      type="number"
                      className="erp-input"
                      value={designerHeight}
                      onChange={e => setDesignerHeight(parseInt(e.target.value) || 200)}
                    />
                  </div>
                </div>

                <div className="erp-form-row">
                  <div className="erp-field" style={{ flex: 1 }}>
                    <label className="erp-label">Warna Background</label>
                    <input
                      type="text"
                      className="erp-input"
                      value={bgColor}
                      onChange={e => setBgColor(e.target.value)}
                    />
                  </div>
                  <div className="erp-field" style={{ flex: 1 }}>
                    <label className="erp-label">Warna Border</label>
                    <input
                      type="text"
                      className="erp-input"
                      value={borderColor}
                      onChange={e => setBorderColor(e.target.value)}
                    />
                  </div>
                </div>

                <div style={{ display: 'flex', alignItems: 'center', gap: 8, padding: '8px 0' }}>
                  <input
                    type="checkbox"
                    id="chk_suppress"
                    checked={suppressCaption}
                    onChange={e => setSuppressCaption(e.target.checked)}
                  />
                  <label htmlFor="chk_suppress" style={{ fontSize: 12, fontWeight: 600, cursor: 'pointer' }}>
                    Suppress Caption (Kertas Blanko Pre-printed)
                  </label>
                </div>

                <div style={{ fontSize: 12, fontWeight: 700, color: 'var(--text-sub)', marginTop: 8 }}>
                  Posisi Elemen Voucher (X, Y)
                </div>

                <div style={{ maxHeight: 240, overflowY: 'auto', display: 'flex', flexDirection: 'column', gap: 8 }}>
                  {layoutItems.map((item, idx) => (
                    <div
                      key={item.id}
                      style={{
                        display: 'flex',
                        alignItems: 'center',
                        justifyContent: 'space-between',
                        padding: '6px 10px',
                        background: 'var(--surface-hover)',
                        borderRadius: 6,
                        fontSize: 11
                      }}
                    >
                      <span style={{ fontWeight: 600, width: 110 }}>{item.label}</span>
                      <div style={{ display: 'flex', gap: 4, alignItems: 'center' }}>
                        <span style={{ color: 'var(--text-sub)' }}>X:</span>
                        <input
                          type="number"
                          style={{ width: 44, height: 24, fontSize: 11, padding: '0 4px', borderRadius: 4, border: '1px solid var(--border)' }}
                          value={item.x}
                          onChange={e => {
                            const updated = [...layoutItems];
                            updated[idx].x = parseInt(e.target.value) || 0;
                            setLayoutItems(updated);
                          }}
                        />
                        <span style={{ color: 'var(--text-sub)' }}>Y:</span>
                        <input
                          type="number"
                          style={{ width: 44, height: 24, fontSize: 11, padding: '0 4px', borderRadius: 4, border: '1px solid var(--border)' }}
                          value={item.y}
                          onChange={e => {
                            const updated = [...layoutItems];
                            updated[idx].y = parseInt(e.target.value) || 0;
                            setLayoutItems(updated);
                          }}
                        />
                        <input
                          type="checkbox"
                          checked={item.visible}
                          title="Tampilkan / Sembunyikan"
                          onChange={e => {
                            const updated = [...layoutItems];
                            updated[idx].visible = e.target.checked;
                            setLayoutItems(updated);
                          }}
                        />
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            </div>
          </div>
        )}

        {/* TAB 4: GUEST MEAL COUPONS & REDEMPTION */}
        {activeTab === 'GUEST_COUPONS' && (
          <div style={{ display: 'flex', flexDirection: 'column', gap: 14 }}>
            {/* Filter Bar */}
            <div className="erp-card" style={{ padding: '12px 16px', display: 'flex', gap: 12, alignItems: 'center', flexWrap: 'wrap' }}>
              <div style={{ flex: 1, position: 'relative', minWidth: 220 }}>
                <Search size={14} style={{ position: 'absolute', left: 12, top: '50%', transform: 'translateY(-50%)', color: 'var(--text-faint)' }} />
                <input
                  className="erp-input"
                  style={{ paddingLeft: 34, fontSize: 12 }}
                  placeholder="Cari kupon berdasarkan No Kupon, No Kamar, atau Nama Tamu..."
                  value={searchCoupon}
                  onChange={e => setSearchCoupon(e.target.value)}
                />
              </div>

              <input
                type="date"
                className="erp-input"
                style={{ width: 160, fontSize: 12 }}
                value={filterCouponDate}
                onChange={e => setFilterCouponDate(e.target.value)}
                title="Filter berdasarkan tanggal masa berlaku"
              />

              <select className="erp-select" style={{ width: 160, fontSize: 12 }} value={filterCouponStatus} onChange={e => setFilterCouponStatus(e.target.value)}>
                <option value="ALL">Semua Status Kupon</option>
                <option value="VALID">Siap Tebus (Valid)</option>
                <option value="REDEEMED">Sudah Ditebus (Redeemed)</option>
              </select>

              <button className="erp-btn erp-btn-primary" onClick={() => setShowIssueModal(true)}>
                <Ticket size={14} /> Terbitkan Kupon Tamu
              </button>
            </div>

            {/* Coupons Table */}
            <div className="erp-card">
              <div className="erp-card-header" style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                <div className="erp-card-label" style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
                  <Ticket size={14} />
                  <span>Daftar Kupon Makan Tamu ({filteredCoupons.length})</span>
                </div>
                <div style={{ fontSize: 11, color: 'var(--text-sub)' }}>
                  Pemeriksaan kupon saat tamu memasuki restoran atau F&B outlet
                </div>
              </div>

              <div style={{ overflowX: 'auto' }}>
                <table className="erp-table">
                  <thead>
                    <tr>
                      <th style={{ width: 150 }}>Nomor Kupon</th>
                      <th style={{ width: 80 }}>Kamar</th>
                      <th style={{ width: 180 }}>Nama Tamu</th>
                      <th style={{ width: 110 }}>Meal Plan</th>
                      <th style={{ width: 110 }}>Berlaku Pada</th>
                      <th style={{ width: 110 }}>Sesi Makan</th>
                      <th style={{ width: 110, textAlign: 'center' }}>Pax (Dewasa/Anak)</th>
                      <th style={{ width: 110, textAlign: 'center' }}>Status</th>
                      <th style={{ width: 110, textAlign: 'center' }}>Aksi Kasir</th>
                    </tr>
                  </thead>
                  <tbody>
                    {filteredCoupons.length === 0 ? (
                      <tr>
                        <td colSpan={9} style={{ textAlign: 'center', padding: 40, color: 'var(--text-faint)' }}>
                          Belum ada kupon makan yang terdaftar.
                        </td>
                      </tr>
                    ) : (
                      filteredCoupons.map(c => (
                        <tr key={c.id}>
                          <td>
                            <span style={{
                              fontFamily: 'monospace',
                              fontWeight: 800,
                              fontSize: 12,
                              color: 'var(--brand)',
                              background: 'rgba(99, 102, 241, 0.08)',
                              padding: '2px 6px',
                              borderRadius: 4
                            }}>
                              {c.coupon_no}
                            </span>
                          </td>
                          <td style={{ fontWeight: 700, color: 'var(--text-main)' }}>
                            {c.room_number}
                          </td>
                          <td style={{ fontWeight: 600 }}>
                            {c.guest_name}
                            <div style={{ fontSize: 10, color: 'var(--text-sub)' }}>{c.folio_id}</div>
                          </td>
                          <td>
                            <span className="chip chip-purple" style={{ fontSize: 10 }}>
                              {c.meal_plan_alias}
                            </span>
                          </td>
                          <td style={{ fontWeight: 600 }}>
                            {c.valid_for_date}
                          </td>
                          <td>
                            <span className="chip" style={{ fontSize: 10 }}>
                              {c.meal_session}
                            </span>
                          </td>
                          <td style={{ textAlign: 'center', fontWeight: 600 }}>
                            {c.pax_adult} Dws / {c.pax_child} Ank
                          </td>
                          <td style={{ textAlign: 'center' }}>
                            <span className={`chip ${c.is_redeemed ? 'chip-warning' : 'chip-success'}`}>
                              {c.is_redeemed ? 'Ditebus' : 'Siap Pakai'}
                            </span>
                          </td>
                          <td style={{ textAlign: 'center' }}>
                            {c.is_redeemed ? (
                              <span style={{ fontSize: 10, color: 'var(--text-sub)' }}>
                                {c.redeemed_by_staff || 'Telah Digunakan'}
                              </span>
                            ) : (
                              <button
                                className="erp-btn erp-btn-primary"
                                style={{ height: 26, fontSize: 11, padding: '0 8px' }}
                                onClick={() => {
                                  setSelectedCouponForRedeem(c);
                                  setShowRedeemModal(true);
                                }}
                              >
                                <CheckSquare size={12} /> Tebus
                              </button>
                            )}
                          </td>
                        </tr>
                      ))
                    )}
                  </tbody>
                </table>
              </div>

              <div className="erp-card-footer" style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                <span style={{ fontSize: 11, color: 'var(--text-faint)' }}>
                  Total {filteredCoupons.length} kupon ditampilkan
                </span>
                <span style={{ fontSize: 11, color: 'var(--brand)', fontWeight: 600 }}>
                  * Guardrail: Penukaran ganda otomatis ditolak oleh sistem
                </span>
              </div>
            </div>
          </div>
        )}

      </div>

      {/* 3. Sticky Footer (Flush Bottom, No Margin Bottom) */}
      <footer
        className="erp-footer"
        style={{
          position: 'sticky',
          bottom: 0,
          zIndex: 40,
          margin: 0,
          marginBottom: 0,
          padding: '8px 16px',
          borderTop: '1px solid var(--border)',
          background: 'var(--surface)',
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'space-between',
          fontSize: 12,
          color: 'var(--text-sub)',
          flexShrink: 0,
        }}
      >
        <div style={{ display: 'flex', alignItems: 'center', gap: 12, flexWrap: 'wrap' }}>
          <span>
            Total: <strong style={{ color: 'var(--text-main)', fontWeight: 700 }}>{plans.length}</strong> Paket
          </span>
          <span style={{ color: 'var(--border)' }}>·</span>
          <span>
            Aktif: <strong style={{ color: '#10b981', fontWeight: 700 }}>{plans.filter(p => p.is_active).length}</strong>
          </span>
          <span style={{ color: 'var(--border)' }}>·</span>
          <span>
            Biaya Demografis: <strong style={{ color: '#3b82f6', fontWeight: 700 }}>{plans.reduce((acc, p) => acc + p.charges_count, 0)}</strong> Rules
          </span>
          <span style={{ color: 'var(--border)' }}>·</span>
          <span>
            Kupon Terbit: <strong style={{ color: '#8b5cf6', fontWeight: 700 }}>{coupons.length}</strong> Lembar
          </span>
          <span style={{ color: 'var(--border)' }}>·</span>
          <span>
            Kupon Siap Pakai: <strong style={{ color: '#f59e0b', fontWeight: 700 }}>{coupons.filter(c => !c.is_redeemed).length}</strong>
          </span>
        </div>
        <div style={{ display: 'flex', alignItems: 'center', gap: 6, fontSize: 11, color: 'var(--text-sub)' }}>
          <Coffee size={13} color="var(--brand)" />
          <span>Meal Plan &amp; Dynamic Voucher Engine</span>
        </div>
      </footer>

      {/* MODAL 1: CREATE / EDIT MEAL PLAN */}
      {mounted && showPlanModal && typeof document !== 'undefined' && createPortal(
        <div
          className="erp-modal-overlay"
          style={{
            position: 'fixed',
            inset: 0,
            zIndex: 99999,
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            backgroundColor: 'rgba(15, 23, 42, 0.65)',
            backdropFilter: 'blur(4px)',
            WebkitBackdropFilter: 'blur(4px)',
            padding: 20,
          }}
          onClick={() => setShowPlanModal(false)}
        >
          <div
            className="erp-modal"
            style={{
              maxWidth: 540,
              width: '100%',
              zIndex: 100000,
              position: 'relative',
              borderRadius: 12,
              display: 'flex',
              flexDirection: 'column',
              maxHeight: '90vh',
              overflow: 'hidden',
              background: 'var(--surface)',
              boxShadow: '0 25px 50px -12px rgba(0, 0, 0, 0.35)',
            }}
            onClick={e => e.stopPropagation()}
          >
            <div className="erp-modal-header" style={{ padding: '16px 20px', borderBottom: '1px solid var(--border)', background: 'var(--surface)', display: 'flex', alignItems: 'center', justifyContent: 'space-between', flexShrink: 0 }}>
              <div className="erp-modal-title" style={{ fontWeight: 700, fontSize: 16 }}>
                {isEditingPlan ? `Edit Meal Plan: ${planFormData.name}` : '+ Tambah Meal Plan Baru'}
              </div>
              <button className="erp-btn" style={{ padding: '4px 8px', height: 28, width: 28, display: 'flex', alignItems: 'center', justifyContent: 'center' }} title="Tutup Modal" onClick={() => setShowPlanModal(false)}>
                <X size={15} />
              </button>
            </div>

            <form onSubmit={handleSavePlan} style={{ display: 'flex', flexDirection: 'column', flex: 1, minHeight: 0, overflow: 'hidden' }}>
              <div className="erp-modal-body" style={{ padding: '20px', overflowY: 'auto', flex: 1, display: 'flex', flexDirection: 'column', gap: 12 }}>
                <div className="erp-form-row" style={{ display: 'grid', gridTemplateColumns: '1fr 2fr', gap: 12 }}>
                  <div className="erp-field">
                    <label className="erp-label">Alias (Kode Singkat) *</label>
                    <input
                      className="erp-input"
                      placeholder="Contoh: AP, MAP, CP, EP"
                      value={planFormData.alias}
                      onChange={e => setPlanFormData({ ...planFormData, alias: e.target.value.toUpperCase() })}
                      required
                      style={{ textTransform: 'uppercase', fontFamily: 'monospace', fontWeight: 700 }}
                    />
                  </div>

                  <div className="erp-field">
                    <label className="erp-label">Nama Paket Konsumsi *</label>
                    <input
                      className="erp-input"
                      placeholder="Contoh: American Plan (Full Board)"
                      value={planFormData.name}
                      onChange={e => setPlanFormData({ ...planFormData, name: e.target.value })}
                      required
                    />
                  </div>
                </div>

                <div className="erp-field">
                  <label className="erp-label">Sort Key (Urutan Tampil)</label>
                  <input
                    type="number"
                    className="erp-input"
                    value={planFormData.sort_key}
                    onChange={e => setPlanFormData({ ...planFormData, sort_key: parseInt(e.target.value) || 0 })}
                  />
                </div>

                <div className="erp-field">
                  <label className="erp-label">Deskripsi & Cakupan Fasilitas</label>
                  <textarea
                    className="erp-textarea"
                    rows={3}
                    placeholder="Penjelasan inklusi konsumsi (Sarapan, Makan Siang, Makan Malam)..."
                    value={planFormData.description}
                    onChange={e => setPlanFormData({ ...planFormData, description: e.target.value })}
                  />
                </div>

                <div style={{ display: 'flex', flexDirection: 'column', gap: 8, marginTop: 4 }}>
                  <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                    <input
                      type="checkbox"
                      id="chk_post_sep"
                      checked={planFormData.post_charges_separately}
                      onChange={e => setPlanFormData({ ...planFormData, post_charges_separately: e.target.checked })}
                    />
                    <label htmlFor="chk_post_sep" style={{ fontSize: 12, fontWeight: 500, cursor: 'pointer' }}>
                      Post Package Charge Separately on Folio (Pisahkan baris tagihan makan di folio tamu)
                    </label>
                  </div>

                  <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                    <input
                      type="checkbox"
                      id="chk_active_plan"
                      checked={planFormData.is_active}
                      onChange={e => setPlanFormData({ ...planFormData, is_active: e.target.checked })}
                    />
                    <label htmlFor="chk_active_plan" style={{ fontSize: 12, fontWeight: 500, cursor: 'pointer' }}>
                      Status Aktif (Tampil pada formulir reservasi front desk)
                    </label>
                  </div>
                </div>
              </div>

              <div className="erp-modal-footer" style={{ display: 'flex', alignItems: 'center', justifyContent: 'flex-end', gap: 8, padding: '14px 20px', borderTop: '1px solid var(--border)', background: 'var(--surface)', flexShrink: 0 }}>
                <button type="button" className="erp-btn" onClick={() => setShowPlanModal(false)}>
                  Batal
                </button>
                <button type="submit" className="erp-btn erp-btn-primary" disabled={savingPlan}>
                  {savingPlan ? 'Menyimpan...' : isEditingPlan ? 'Perbarui Plan' : 'Simpan Plan Baru'}
                </button>
              </div>
            </form>
          </div>
        </div>,
        document.body
      )}

      {/* MODAL 2: ADD / EDIT CHARGE RULE */}
      {mounted && showChargeModal && typeof document !== 'undefined' && createPortal(
        <div
          className="erp-modal-overlay"
          style={{
            position: 'fixed',
            inset: 0,
            zIndex: 99999,
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            backgroundColor: 'rgba(15, 23, 42, 0.65)',
            backdropFilter: 'blur(4px)',
            WebkitBackdropFilter: 'blur(4px)',
            padding: 20,
          }}
          onClick={() => setShowChargeModal(false)}
        >
          <div
            className="erp-modal"
            style={{
              maxWidth: 580,
              width: '100%',
              zIndex: 100000,
              position: 'relative',
              borderRadius: 12,
              display: 'flex',
              flexDirection: 'column',
              maxHeight: '90vh',
              overflow: 'hidden',
              background: 'var(--surface)',
              boxShadow: '0 25px 50px -12px rgba(0, 0, 0, 0.35)',
            }}
            onClick={e => e.stopPropagation()}
          >
            <div className="erp-modal-header" style={{ padding: '16px 20px', borderBottom: '1px solid var(--border)', background: 'var(--surface)', display: 'flex', alignItems: 'center', justifyContent: 'space-between', flexShrink: 0 }}>
              <div className="erp-modal-title" style={{ fontWeight: 700, fontSize: 16 }}>
                {editingChargeId ? 'Edit Aturan Biaya Konsumsi' : '+ Tambah Aturan Biaya Konsumsi'}
              </div>
              <button className="erp-btn" style={{ padding: '4px 8px', height: 28, width: 28, display: 'flex', alignItems: 'center', justifyContent: 'center' }} title="Tutup Modal" onClick={() => setShowChargeModal(false)}>
                <X size={15} />
              </button>
            </div>

            <form onSubmit={handleSaveCharge} style={{ display: 'flex', flexDirection: 'column', flex: 1, minHeight: 0, overflow: 'hidden' }}>
              <div className="erp-modal-body" style={{ padding: '20px', overflowY: 'auto', flex: 1, display: 'flex', flexDirection: 'column', gap: 12 }}>
                <div className="erp-form-row" style={{ display: 'grid', gridTemplateColumns: '1.5fr 1fr', gap: 12 }}>
                  <div className="erp-field">
                    <label className="erp-label">Nama Layanan Konsumsi *</label>
                    <input
                      className="erp-input"
                      placeholder="Contoh: Breakfast Buffet, Lunch Set, Dinner"
                      value={chargeFormData.charge_name}
                      onChange={e => setChargeFormData({ ...chargeFormData, charge_name: e.target.value })}
                      required
                    />
                  </div>

                  <div className="erp-field">
                    <label className="erp-label">Sesi Makan</label>
                    <select
                      className="erp-select"
                      value={chargeFormData.meal_session}
                      onChange={e => setChargeFormData({ ...chargeFormData, meal_session: e.target.value })}
                    >
                      <option value="BREAKFAST">BREAKFAST</option>
                      <option value="LUNCH">LUNCH</option>
                      <option value="DINNER">DINNER</option>
                      <option value="SNACK">SNACK</option>
                      <option value="ALL">ALL SESSIONS</option>
                    </select>
                  </div>
                </div>

                <div className="erp-field">
                  <label className="erp-label">Frekuensi Pembebanan</label>
                  <select
                    className="erp-select"
                    value={chargeFormData.frequency}
                    onChange={e => setChargeFormData({ ...chargeFormData, frequency: e.target.value as any })}
                  >
                    <option value="PER_NIGHT">PER_NIGHT (Setiap Malam saat Night Audit)</option>
                    <option value="PER_STAY">PER_STAY (Satu kali saat Check-In)</option>
                  </select>
                </div>

                <div style={{ fontSize: 12, fontWeight: 700, color: 'var(--text-sub)', marginTop: 4 }}>
                  Tarif Konsumsi Demografis (Rp)
                </div>

                <div className="erp-form-row" style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 12 }}>
                  <div className="erp-field">
                    <label className="erp-label">Cost / Dewasa (Rp) *</label>
                    <input
                      type="number"
                      step={1}
                      className="erp-input"
                      value={chargeFormData.cost_adult}
                      onChange={e => setChargeFormData({ ...chargeFormData, cost_adult: parseFloat(e.target.value) || 0 })}
                      required
                    />
                  </div>
                  <div className="erp-field">
                    <label className="erp-label">Cost / Anak (Rp) *</label>
                    <input
                      type="number"
                      step={1}
                      className="erp-input"
                      value={chargeFormData.cost_child}
                      onChange={e => setChargeFormData({ ...chargeFormData, cost_child: parseFloat(e.target.value) || 0 })}
                      required
                    />
                  </div>
                </div>

                <div className="erp-form-row" style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 12 }}>
                  <div className="erp-field">
                    <label className="erp-label">Cost / Extra Dewasa (Rp)</label>
                    <input
                      type="number"
                      step={1}
                      className="erp-input"
                      value={chargeFormData.cost_extra_adult}
                      onChange={e => setChargeFormData({ ...chargeFormData, cost_extra_adult: parseFloat(e.target.value) || 0 })}
                    />
                  </div>
                  <div className="erp-field">
                    <label className="erp-label">Cost / Extra Anak (Rp)</label>
                    <input
                      type="number"
                      step={1}
                      className="erp-input"
                      value={chargeFormData.cost_extra_child}
                      onChange={e => setChargeFormData({ ...chargeFormData, cost_extra_child: parseFloat(e.target.value) || 0 })}
                    />
                  </div>
                </div>

                <div style={{ display: 'flex', alignItems: 'center', gap: 8, marginTop: 4 }}>
                  <input
                    type="checkbox"
                    id="chk_print_coupon"
                    checked={chargeFormData.print_coupon}
                    onChange={e => setChargeFormData({ ...chargeFormData, print_coupon: e.target.checked })}
                  />
                  <label htmlFor="chk_print_coupon" style={{ fontSize: 12, fontWeight: 600, cursor: 'pointer' }}>
                    Print Coupon (Cetak kupon/voucher makan fisik saat Check-In)
                  </label>
                </div>
              </div>

              <div className="erp-modal-footer" style={{ display: 'flex', alignItems: 'center', justifyContent: 'flex-end', gap: 8, padding: '14px 20px', borderTop: '1px solid var(--border)', background: 'var(--surface)', flexShrink: 0 }}>
                <button type="button" className="erp-btn" onClick={() => setShowChargeModal(false)}>
                  Batal
                </button>
                <button type="submit" className="erp-btn erp-btn-primary" disabled={savingCharge}>
                  {savingCharge ? 'Menyimpan...' : 'Simpan Aturan Biaya'}
                </button>
              </div>
            </form>
          </div>
        </div>,
        document.body
      )}

      {/* MODAL 3: ISSUE GUEST COUPONS MANUAL */}
      {mounted && showIssueModal && typeof document !== 'undefined' && createPortal(
        <div
          className="erp-modal-overlay"
          style={{
            position: 'fixed',
            inset: 0,
            zIndex: 99999,
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            backgroundColor: 'rgba(15, 23, 42, 0.65)',
            backdropFilter: 'blur(4px)',
            WebkitBackdropFilter: 'blur(4px)',
            padding: 20,
          }}
          onClick={() => setShowIssueModal(false)}
        >
          <div
            className="erp-modal"
            style={{
              maxWidth: 540,
              width: '100%',
              zIndex: 100000,
              position: 'relative',
              borderRadius: 12,
              display: 'flex',
              flexDirection: 'column',
              maxHeight: '90vh',
              overflow: 'hidden',
              background: 'var(--surface)',
              boxShadow: '0 25px 50px -12px rgba(0, 0, 0, 0.35)',
            }}
            onClick={e => e.stopPropagation()}
          >
            <div className="erp-modal-header" style={{ padding: '16px 20px', borderBottom: '1px solid var(--border)', background: 'var(--surface)', display: 'flex', alignItems: 'center', justifyContent: 'space-between', flexShrink: 0 }}>
              <div className="erp-modal-title" style={{ fontWeight: 700, fontSize: 16 }}>
                Terbitkan Kupon Makan Tamu
              </div>
              <button className="erp-btn" style={{ padding: '4px 8px', height: 28, width: 28, display: 'flex', alignItems: 'center', justifyContent: 'center' }} title="Tutup Modal" onClick={() => setShowIssueModal(false)}>
                <X size={15} />
              </button>
            </div>

            <form onSubmit={handleIssueCoupons} style={{ display: 'flex', flexDirection: 'column', flex: 1, minHeight: 0, overflow: 'hidden' }}>
              <div className="erp-modal-body" style={{ padding: '20px', overflowY: 'auto', flex: 1, display: 'flex', flexDirection: 'column', gap: 12 }}>
                <div className="erp-form-row" style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 12 }}>
                  <div className="erp-field">
                    <label className="erp-label">Nomor Kamar *</label>
                    <input
                      className="erp-input"
                      value={issueFormData.room_no}
                      onChange={e => setIssueFormData({ ...issueFormData, room_no: e.target.value })}
                      required
                    />
                  </div>
                  <div className="erp-field">
                    <label className="erp-label">Nomor Folio</label>
                    <input
                      className="erp-input"
                      value={issueFormData.folio_id}
                      onChange={e => setIssueFormData({ ...issueFormData, folio_id: e.target.value })}
                    />
                  </div>
                </div>

                <div className="erp-form-row" style={{ display: 'grid', gridTemplateColumns: '1.5fr 1fr', gap: 12 }}>
                  <div className="erp-field">
                    <label className="erp-label">Nama Tamu *</label>
                    <input
                      className="erp-input"
                      value={issueFormData.guest_name}
                      onChange={e => setIssueFormData({ ...issueFormData, guest_name: e.target.value })}
                      required
                    />
                  </div>
                  <div className="erp-field">
                    <label className="erp-label">Meal Plan *</label>
                    <select
                      className="erp-select"
                      value={issueFormData.plan_alias}
                      onChange={e => setIssueFormData({ ...issueFormData, plan_alias: e.target.value })}
                    >
                      {plans.map(p => (
                        <option key={p.id} value={p.alias}>
                          {p.alias} - {p.name}
                        </option>
                      ))}
                    </select>
                  </div>
                </div>

                <div className="erp-form-row" style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 12 }}>
                  <div className="erp-field">
                    <label className="erp-label">Arrival Date</label>
                    <input
                      type="date"
                      className="erp-input"
                      value={issueFormData.arrival_date}
                      onChange={e => setIssueFormData({ ...issueFormData, arrival_date: e.target.value })}
                    />
                  </div>
                  <div className="erp-field">
                    <label className="erp-label">Departure Date</label>
                    <input
                      type="date"
                      className="erp-input"
                      value={issueFormData.departure_date}
                      onChange={e => setIssueFormData({ ...issueFormData, departure_date: e.target.value })}
                    />
                  </div>
                </div>

                <div className="erp-form-row" style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 12 }}>
                  <div className="erp-field">
                    <label className="erp-label">Dewasa (Adults)</label>
                    <input
                      type="number"
                      className="erp-input"
                      value={issueFormData.adults}
                      onChange={e => setIssueFormData({ ...issueFormData, adults: parseInt(e.target.value) || 1 })}
                    />
                  </div>
                  <div className="erp-field">
                    <label className="erp-label">Anak (Children)</label>
                    <input
                      type="number"
                      className="erp-input"
                      value={issueFormData.children}
                      onChange={e => setIssueFormData({ ...issueFormData, children: parseInt(e.target.value) || 0 })}
                    />
                  </div>
                </div>
              </div>

              <div className="erp-modal-footer" style={{ display: 'flex', alignItems: 'center', justifyContent: 'flex-end', gap: 8, padding: '14px 20px', borderTop: '1px solid var(--border)', background: 'var(--surface)', flexShrink: 0 }}>
                <button type="button" className="erp-btn" onClick={() => setShowIssueModal(false)}>
                  Batal
                </button>
                <button type="submit" className="erp-btn erp-btn-primary" disabled={issuingCoupons}>
                  {issuingCoupons ? 'Menerbitkan...' : 'Terbitkan Kupon'}
                </button>
              </div>
            </form>
          </div>
        </div>,
        document.body
      )}

      {/* MODAL 4: REDEEM COUPON */}
      {mounted && showRedeemModal && selectedCouponForRedeem && typeof document !== 'undefined' && createPortal(
        <div
          className="erp-modal-overlay"
          style={{
            position: 'fixed',
            inset: 0,
            zIndex: 99999,
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            backgroundColor: 'rgba(15, 23, 42, 0.65)',
            backdropFilter: 'blur(4px)',
            WebkitBackdropFilter: 'blur(4px)',
            padding: 20,
          }}
          onClick={() => setShowRedeemModal(false)}
        >
          <div
            className="erp-modal"
            style={{
              maxWidth: 460,
              width: '100%',
              zIndex: 100000,
              position: 'relative',
              borderRadius: 12,
              display: 'flex',
              flexDirection: 'column',
              maxHeight: '90vh',
              overflow: 'hidden',
              background: 'var(--surface)',
              boxShadow: '0 25px 50px -12px rgba(0, 0, 0, 0.35)',
            }}
            onClick={e => e.stopPropagation()}
          >
            <div className="erp-modal-header" style={{ padding: '16px 20px', borderBottom: '1px solid var(--border)', background: 'var(--surface)', display: 'flex', alignItems: 'center', justifyContent: 'space-between', flexShrink: 0 }}>
              <div className="erp-modal-title" style={{ fontWeight: 700, fontSize: 16 }}>
                Konfirmasi Penukaran Kupon (Redemption)
              </div>
              <button className="erp-btn" style={{ padding: '4px 8px', height: 28, width: 28, display: 'flex', alignItems: 'center', justifyContent: 'center' }} title="Tutup Modal" onClick={() => setShowRedeemModal(false)}>
                <X size={15} />
              </button>
            </div>

            <form onSubmit={handleRedeemCoupon} style={{ display: 'flex', flexDirection: 'column', flex: 1, minHeight: 0, overflow: 'hidden' }}>
              <div className="erp-modal-body" style={{ padding: '20px', overflowY: 'auto', flex: 1, display: 'flex', flexDirection: 'column', gap: 12 }}>
                <div style={{ padding: '12px 16px', background: 'var(--surface-hover)', borderRadius: 6, border: '1px solid var(--border)' }}>
                  <div style={{ fontSize: 13, fontWeight: 800, color: 'var(--brand)', fontFamily: 'monospace' }}>
                    {selectedCouponForRedeem.coupon_no}
                  </div>
                  <div style={{ fontSize: 12, fontWeight: 700, color: 'var(--text-main)', marginTop: 4 }}>
                    Kamar {selectedCouponForRedeem.room_number} &middot; {selectedCouponForRedeem.guest_name}
                  </div>
                  <div style={{ fontSize: 11, color: 'var(--text-sub)', marginTop: 2 }}>
                    Berlaku: {selectedCouponForRedeem.valid_for_date} &middot; Sesi: {selectedCouponForRedeem.meal_session}
                  </div>
                  <div style={{ fontSize: 11, color: '#10b981', fontWeight: 600, marginTop: 4 }}>
                    Jumlah Tamu: {selectedCouponForRedeem.pax_adult} Dewasa, {selectedCouponForRedeem.pax_child} Anak
                  </div>
                </div>

                <div className="erp-field">
                  <label className="erp-label">Nama Petugas / Kasir Restoran *</label>
                  <input
                    className="erp-input"
                    value={redeemStaff}
                    onChange={e => setRedeemStaff(e.target.value)}
                    required
                  />
                </div>
              </div>

              <div className="erp-modal-footer" style={{ display: 'flex', alignItems: 'center', justifyContent: 'flex-end', gap: 8, padding: '14px 20px', borderTop: '1px solid var(--border)', background: 'var(--surface)', flexShrink: 0 }}>
                <button type="button" className="erp-btn" onClick={() => setShowRedeemModal(false)}>
                  Batal
                </button>
                <button type="submit" className="erp-btn erp-btn-primary" disabled={redeeming}>
                  {redeeming ? 'Memproses...' : 'Konfirmasi Tebus Kupon'}
                </button>
              </div>
            </form>
          </div>
        </div>,
        document.body
      )}
    </div>
  );
}

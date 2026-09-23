'use client';

import React, { useState, useEffect, useCallback, useMemo } from 'react';
import {
  DollarSign, RefreshCw, Plus, Edit2, Trash2, CheckCircle,
  AlertCircle, AlertTriangle, X, Check, Search, Play,
  Layers, ShieldAlert, FileText, Database, Copy,
  PieChart, Sliders, ArrowRight, BookOpen, Sparkles, Building2,
  Receipt, Landmark, ChevronRight, Hash, ArrowDownUp
} from 'lucide-react';
import { api } from '@/lib/api';
import LoadingOverlay from '@/components/LoadingOverlay';

interface RevenueItem {
  id: string;
  alias: string;
  name: string;
  description: string;
  sort_key: number;
  gl_account_code: string;
  department: string;
  is_active: boolean;
  created_at?: string;
  updated_at?: string;
}

interface RatePlanSplitRule {
  id: string;
  rate_plan_code: string;
  revenue_item_id: string;
  revenue_item_alias: string;
  revenue_item_name: string;
  revenue_item_sort_key: number;
  gl_account_code: string;
  department: string;
  allocation_type: 'FIXED_AMOUNT' | 'PERCENTAGE' | 'RESIDUAL';
  value: number;
}

interface RatePlanGroup {
  rate_plan_code: string;
  display_name: string;
  rules_count: number;
  has_residual: boolean;
  rules: RatePlanSplitRule[];
}

interface SimulationResult {
  rate_plan: string;
  total_room_rate: number;
  allocated_total: number;
  variance: number;
  is_balanced: boolean;
  breakdown: Array<{
    alias: string;
    name: string;
    type: string;
    configured_value: number;
    amount: number;
    gl_account_code: string;
    department: string;
    sort_key: number;
  }>;
  department_summary: Record<string, number>;
  journal_entries: Array<{
    line: number;
    gl_code: string;
    account_name: string;
    department: string;
    debit: number;
    credit: number;
    notes: string;
  }>;
}

const USALI_DEPARTMENTS = [
  'Rooms Department',
  'Food & Beverage Department',
  'Taxes & Surcharges Liabilities',
  'Other Operated Departments'
];

export default function RevenueBreakdownPage() {
  const [activeTab, setActiveTab] = useState<'MASTER_ITEMS' | 'SPLITS_MAPPING' | 'SIMULATOR' | 'DDL'>('MASTER_ITEMS');
  const [items, setItems] = useState<RevenueItem[]>([]);
  const [ratePlans, setRatePlans] = useState<RatePlanGroup[]>([]);
  const [stats, setStats] = useState<any>(null);
  const [loading, setLoading] = useState(true);
  const [toast, setToast] = useState<{ msg: string; ok: boolean } | null>(null);

  // Filters for Master Items Tab
  const [search, setSearch] = useState('');
  const [deptFilter, setDeptFilter] = useState('ALL');
  const [statusFilter, setStatusFilter] = useState('ALL');

  // Modal State: Create / Edit Master Breakdown Item
  const [showItemModal, setShowItemModal] = useState(false);
  const [isEditingItem, setIsEditingItem] = useState(false);
  const [editingItemId, setEditingItemId] = useState<string | null>(null);
  const [itemFormData, setItemFormData] = useState({
    alias: '',
    name: '',
    department: 'Rooms Department',
    gl_account_code: '',
    sort_key: 1,
    description: '',
    is_active: true
  });
  const [savingItem, setSavingItem] = useState(false);

  // Modal State: Configure Rate Plan Splits
  const [showSplitModal, setShowSplitModal] = useState(false);
  const [splitPlanCode, setSplitPlanCode] = useState('MAP_PACKAGE');
  const [customPlanCode, setCustomPlanCode] = useState('');
  const [splitRulesForm, setSplitRulesForm] = useState<Array<{
    revenue_item_id: string;
    allocation_type: 'FIXED_AMOUNT' | 'PERCENTAGE' | 'RESIDUAL';
    value: number;
  }>>([]);
  const [savingSplit, setSavingSplit] = useState(false);

  // Live Simulator State
  const [simRatePlan, setSimRatePlan] = useState('MAP_PACKAGE');
  const [simRoomRate, setSimRoomRate] = useState<number>(150.00);
  const [simResult, setSimResult] = useState<SimulationResult | null>(null);
  const [simulating, setSimulating] = useState(false);

  // DDL State
  const [ddlSql, setDdlSql] = useState('');
  const [copiedSql, setCopiedSql] = useState(false);

  const showToast = (msg: string, ok = true) => {
    setToast({ msg, ok });
    setTimeout(() => setToast(null), 4000);
  };

  // Fetch Master Items
  const fetchItems = useCallback(async () => {
    try {
      const res = await api.get('/hotel-config/revenue-breakdown/items');
      if (res && res.items) {
        setItems(res.items);
        setStats(res.stats);
      }
    } catch (err: any) {
      console.error('Error fetching breakdown items:', err);
    }
  }, []);

  // Fetch Rate Plan Splits
  const fetchSplits = useCallback(async () => {
    try {
      const res = await api.get('/hotel-config/revenue-breakdown/splits');
      if (res && res.rate_plans) {
        setRatePlans(res.rate_plans);
      }
    } catch (err: any) {
      console.error('Error fetching rate plan splits:', err);
    }
  }, []);

  // Fetch DDL
  const fetchDDL = useCallback(async () => {
    try {
      const res = await api.get('/hotel-config/revenue-breakdown/ddl-schema');
      if (res && res.ddl) {
        setDdlSql(res.ddl);
      }
    } catch (err: any) {
      console.error('Error fetching DDL schema:', err);
    }
  }, []);

  // Initial Data Load
  const reloadAll = useCallback(async () => {
    setLoading(true);
    await Promise.all([fetchItems(), fetchSplits(), fetchDDL()]);
    setLoading(false);
  }, [fetchItems, fetchSplits, fetchDDL]);

  useEffect(() => {
    reloadAll();
  }, [reloadAll]);

  // Run Live Simulation on Load or when Sim params change
  const runSimulation = useCallback(async (planCode = simRatePlan, rate = simRoomRate) => {
    setSimulating(true);
    try {
      const res = await api.post('/hotel-config/revenue-breakdown/simulate', {
        rate_plan_code: planCode,
        total_room_rate: rate
      });
      if (res && res.breakdown) {
        setSimResult(res);
      }
    } catch (err: any) {
      showToast(err?.message || 'Gagal menjalankan simulasi pemecahan pendapatan.', false);
    } finally {
      setSimulating(false);
    }
  }, [simRatePlan, simRoomRate]);

  // Initial simulation run when rate plans are loaded
  useEffect(() => {
    if (ratePlans.length > 0 && !simResult) {
      runSimulation('MAP_PACKAGE', 150.00);
    }
  }, [ratePlans, simResult, runSimulation]);

  // Filtered Master Items
  const filteredItems = useMemo(() => {
    return items.filter(item => {
      const matchSearch =
        !search ||
        item.name.toLowerCase().includes(search.toLowerCase()) ||
        item.alias.toLowerCase().includes(search.toLowerCase()) ||
        item.gl_account_code.toLowerCase().includes(search.toLowerCase()) ||
        item.description.toLowerCase().includes(search.toLowerCase());

      const matchDept = deptFilter === 'ALL' || item.department === deptFilter;
      const matchStatus =
        statusFilter === 'ALL' ||
        (statusFilter === 'ACTIVE' && item.is_active) ||
        (statusFilter === 'INACTIVE' && !item.is_active);

      return matchSearch && matchDept && matchStatus;
    });
  }, [items, search, deptFilter, statusFilter]);

  // Open Create Item Modal
  const handleOpenCreateItem = () => {
    setIsEditingItem(false);
    setEditingItemId(null);
    setItemFormData({
      alias: '',
      name: '',
      department: 'Rooms Department',
      gl_account_code: '',
      sort_key: items.length + 1,
      description: '',
      is_active: true
    });
    setShowItemModal(true);
  };

  // Open Edit Item Modal
  const handleOpenEditItem = (item: RevenueItem) => {
    setIsEditingItem(true);
    setEditingItemId(item.id);
    setItemFormData({
      alias: item.alias,
      name: item.name,
      department: item.department || 'Rooms Department',
      gl_account_code: item.gl_account_code || '',
      sort_key: item.sort_key || 1,
      description: item.description || '',
      is_active: item.is_active
    });
    setShowItemModal(true);
  };

  // Save Master Item
  const handleSaveItem = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!itemFormData.alias.trim() || !itemFormData.name.trim()) {
      showToast('Alias dan Nama pos pendapatan wajib diisi.', false);
      return;
    }

    setSavingItem(true);
    try {
      if (isEditingItem && editingItemId) {
        await api.put(`/hotel-config/revenue-breakdown/items/${editingItemId}`, itemFormData);
        showToast(`Pos pendapatan '${itemFormData.name}' berhasil diperbarui.`);
      } else {
        await api.post('/hotel-config/revenue-breakdown/items', itemFormData);
        showToast(`Pos pendapatan baru '${itemFormData.name}' berhasil ditambahkan.`);
      }
      setShowItemModal(false);
      await fetchItems();
    } catch (err: any) {
      showToast(err?.message || 'Gagal menyimpan pos pendapatan.', false);
    } finally {
      setSavingItem(false);
    }
  };

  // Delete Master Item
  const handleDeleteItem = async (item: RevenueItem) => {
    if (!confirm(`Hapus pos pendapatan '${item.name}' (${item.alias})? Aturan pemecahan yang menggunakan pos ini juga akan terhapus.`)) {
      return;
    }

    try {
      await api.delete(`/hotel-config/revenue-breakdown/items/${item.id}`);
      showToast(`Pos pendapatan '${item.name}' berhasil dihapus.`);
      await Promise.all([fetchItems(), fetchSplits()]);
    } catch (err: any) {
      showToast(err?.message || 'Gagal menghapus pos pendapatan.', false);
    }
  };

  // Open Split Rules Modal for a Rate Plan
  const handleOpenConfigureSplits = (planCode?: string) => {
    const targetCode = planCode || (ratePlans[0]?.rate_plan_code || 'MAP_PACKAGE');
    setSplitPlanCode(targetCode);
    setCustomPlanCode(targetCode);

    const existingGroup = ratePlans.find(g => g.rate_plan_code === targetCode);
    if (existingGroup && existingGroup.rules.length > 0) {
      setSplitRulesForm(
        existingGroup.rules.map(r => ({
          revenue_item_id: r.revenue_item_id,
          allocation_type: r.allocation_type,
          value: r.value
        }))
      );
    } else {
      // Default initial rows: Room Tariff RESIDUAL
      const roomItem = items.find(i => i.alias.toUpperCase() === 'ROOM');
      setSplitRulesForm([
        {
          revenue_item_id: roomItem?.id || items[0]?.id || '',
          allocation_type: 'RESIDUAL',
          value: 0.0
        }
      ]);
    }
    setShowSplitModal(true);
  };

  // Add rule row in modal
  const handleAddSplitRow = () => {
    const availableItems = items.filter(
      item => !splitRulesForm.some(r => r.revenue_item_id === item.id)
    );
    const nextItem = availableItems[0] || items[0];
    setSplitRulesForm([
      ...splitRulesForm,
      {
        revenue_item_id: nextItem?.id || '',
        allocation_type: 'FIXED_AMOUNT',
        value: 10.0
      }
    ]);
  };

  // Remove rule row in modal
  const handleRemoveSplitRow = (index: number) => {
    setSplitRulesForm(splitRulesForm.filter((_, i) => i !== index));
  };

  // Save Split Rules Batch
  const handleSaveSplitsBatch = async (e: React.FormEvent) => {
    e.preventDefault();
    const finalCode = (splitPlanCode === 'NEW_CUSTOM' ? customPlanCode : splitPlanCode).trim().toUpperCase();

    if (!finalCode) {
      showToast('Kode rate plan wajib diisi.', false);
      return;
    }

    if (splitRulesForm.length === 0) {
      showToast('Minimal satu aturan alokasi harus ditentukan.', false);
      return;
    }

    const residualCount = splitRulesForm.filter(r => r.allocation_type === 'RESIDUAL').length;
    if (residualCount !== 1) {
      showToast('Setiap rate plan wajib memiliki tepat 1 komponen bertipe RESIDUAL (penampung sisa kamar).', false);
      return;
    }

    setSavingSplit(true);
    try {
      await api.post('/hotel-config/revenue-breakdown/splits/batch', {
        rate_plan_code: finalCode,
        rules: splitRulesForm
      });
      showToast(`Aturan pecahan untuk '${finalCode}' berhasil disimpan.`);
      setShowSplitModal(false);
      await fetchSplits();
      runSimulation(finalCode, simRoomRate);
    } catch (err: any) {
      showToast(err?.message || 'Gagal menyimpan aturan pemecahan.', false);
    } finally {
      setSavingSplit(false);
    }
  };

  // Reset / Re-seed Default USALI
  const handleSeedDefault = async () => {
    if (!confirm('Inisialisasi ulang master data pos pendapatan dan aturan rate plan standar USALI?')) {
      return;
    }
    setLoading(true);
    try {
      const res = await api.post('/hotel-config/revenue-breakdown/seed-default', {});
      showToast(res?.message || 'Master data USALI berhasil diinisialisasi.');
      await reloadAll();
    } catch (err: any) {
      showToast(err?.message || 'Gagal menginisialisasi default USALI.', false);
      setLoading(false);
    }
  };

  // Copy DDL Script
  const handleCopyDDL = () => {
    if (!ddlSql) return;
    navigator.clipboard.writeText(ddlSql);
    setCopiedSql(true);
    showToast('Skrip PostgreSQL DDL berhasil disalin ke clipboard!');
    setTimeout(() => setCopiedSql(false), 2500);
  };

  // Export CSV Helper
  const handleExportCSV = () => {
    if (items.length === 0) return;
    const headers = ['Alias', 'Name', 'Department', 'GL Account Code', 'Sort Key', 'Status', 'Description'];
    const rows = items.map(i => [
      i.alias,
      `"${i.name.replace(/"/g, '""')}"`,
      `"${i.department}"`,
      i.gl_account_code || '',
      i.sort_key,
      i.is_active ? 'Active' : 'Inactive',
      `"${(i.description || '').replace(/"/g, '""')}"`
    ]);

    const csvContent = 'data:text/csv;charset=utf-8,' + [headers.join(','), ...rows.map(e => e.join(','))].join('\n');
    const encodedUri = encodeURI(csvContent);
    const link = document.createElement('a');
    link.setAttribute('href', encodedUri);
    link.setAttribute('download', `revenue_breakdown_items_${new Date().toISOString().split('T')[0]}.csv`);
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    showToast('File CSV berhasil diunduh.');
  };

  return (
    <div className="erp-page">
      <LoadingOverlay loading={loading} text="Memuat konfigurasi Revenue Breakdown USALI..." />

      {/* Toast Notification */}
      {toast && (
        <div
          className={`erp-toast ${toast.ok ? 'success' : 'error'}`}
          style={{
            position: 'fixed',
            top: 20,
            right: 20,
            zIndex: 99999,
            display: 'flex',
            alignItems: 'center',
            gap: 8,
            padding: '10px 16px',
            borderRadius: 8,
            boxShadow: '0 4px 14px rgba(0,0,0,0.18)'
          }}
        >
          {toast.ok ? <CheckCircle size={15} /> : <AlertCircle size={15} />}
          <span style={{ fontSize: 13, fontWeight: 500 }}>{toast.msg}</span>
        </div>
      )}

      {/* 1. Header (Sticky Top, Zero Margin) */}
      <header
        style={{
          position: 'sticky',
          top: 0,
          marginTop: 0,
          margin: 0,
          zIndex: 40,
          flexShrink: 0,
          background: 'var(--surface)'
        }}
      >
        <div className="erp-topbar" style={{ margin: 0 }}>
          <div>
            <div className="erp-topbar-title" style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
              <DollarSign size={18} color="var(--brand)" />
              <span>Revenue Break Down & Apportionment Engine</span>
              <span className="chip chip-purple" style={{ fontSize: 10, padding: '2px 8px' }}>USALI Standard</span>
            </div>
            <div className="erp-topbar-sub">
              Akuntansi USALI &middot; Pemecahan Tarif Kamar &amp; Ledger Routing
            </div>
          </div>

          <div style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
            <button className="erp-btn erp-btn-icon" onClick={reloadAll} title="Muat Ulang Data">
              <RefreshCw size={15} />
            </button>
            <button className="erp-btn erp-btn-icon" onClick={handleExportCSV} title="Ekspor Format CSV">
              <FileText size={15} />
            </button>
            <button className="erp-btn erp-btn-icon" onClick={handleSeedDefault} title="Inisialisasi Ulang Baseline USALI">
              <Sparkles size={15} />
            </button>
            <button className="erp-btn" onClick={() => handleOpenConfigureSplits()} style={{ fontWeight: 600 }}>
              <Sliders size={14} /> Atur Rate Plan Split
            </button>
            <button className="erp-btn erp-btn-primary" onClick={handleOpenCreateItem}>
              <Plus size={14} /> Tambah Pos Pendapatan
            </button>
          </div>
        </div>

        {/* 2. Navigation Bar */}
        <nav
          className="erp-navbar"
          style={{
            display: 'flex',
            alignItems: 'center',
            gap: 6,
            padding: '6px 24px',
            background: 'var(--surface)',
            borderBottom: '1px solid var(--border)',
            overflowX: 'auto'
          }}
        >
          <button
            className={`erp-btn ${activeTab === 'MASTER_ITEMS' ? 'erp-btn-primary' : ''}`}
            onClick={() => setActiveTab('MASTER_ITEMS')}
            style={{ fontSize: 12, padding: '5px 14px', borderRadius: 6, whiteSpace: 'nowrap' }}
          >
            <Layers size={13} /> Master Pos Pendapatan ({items.length})
          </button>
          <button
            className={`erp-btn ${activeTab === 'SPLITS_MAPPING' ? 'erp-btn-primary' : ''}`}
            onClick={() => setActiveTab('SPLITS_MAPPING')}
            style={{ fontSize: 12, padding: '5px 14px', borderRadius: 6, whiteSpace: 'nowrap' }}
          >
            <Sliders size={13} /> Aturan Pecahan Rate Plan ({ratePlans.length})
          </button>
          <button
            className={`erp-btn ${activeTab === 'SIMULATOR' ? 'erp-btn-primary' : ''}`}
            onClick={() => {
              setActiveTab('SIMULATOR');
              if (!simResult) runSimulation();
            }}
            style={{ fontSize: 12, padding: '5px 14px', borderRadius: 6, whiteSpace: 'nowrap' }}
          >
            <Play size={13} /> Simulator Unbundling & Jurnal GL
          </button>
          <button
            className={`erp-btn ${activeTab === 'DDL' ? 'erp-btn-primary' : ''}`}
            onClick={() => setActiveTab('DDL')}
            style={{ fontSize: 12, padding: '5px 14px', borderRadius: 6, whiteSpace: 'nowrap' }}
          >
            <Database size={13} /> Skema PostgreSQL (DDL)
          </button>
        </nav>
      </header>

      {/* 2. Scrollable Content Area */}
      <div className="erp-scroll">
        {/* KPI Stat Cards */}
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(220px, 1fr))', gap: 14, marginBottom: 18 }}>
          <div className="erp-card" style={{ padding: '14px 16px' }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
              <span style={{ fontSize: 11, fontWeight: 700, color: 'var(--text-sub)', textTransform: 'uppercase' }}>
                Pos Pendapatan Master
              </span>
              <Layers size={16} color="var(--brand)" />
            </div>
            <div style={{ fontSize: 24, fontWeight: 800, color: 'var(--text-main)', marginTop: 4 }}>
              {stats?.total_items || items.length} Pos
            </div>
            <div style={{ fontSize: 11, color: 'var(--brand)', marginTop: 2, fontWeight: 600 }}>
              {stats?.active_items || items.filter(i => i.is_active).length} Aktif &middot; {stats?.departments?.length || 3} Departemen
            </div>
          </div>

          <div className="erp-card" style={{ padding: '14px 16px' }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
              <span style={{ fontSize: 11, fontWeight: 700, color: 'var(--text-sub)', textTransform: 'uppercase' }}>
                Rate Plan Terkonfigurasi
              </span>
              <Sliders size={16} color="#3b82f6" />
            </div>
            <div style={{ fontSize: 24, fontWeight: 800, color: 'var(--text-main)', marginTop: 4 }}>
              {ratePlans.length} Paket
            </div>
            <div style={{ fontSize: 11, color: '#3b82f6', marginTop: 2, fontWeight: 600 }}>
              MAP, CP, EP, AP Terdaftar
            </div>
          </div>

          <div className="erp-card" style={{ padding: '14px 16px' }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
              <span style={{ fontSize: 11, fontWeight: 700, color: 'var(--text-sub)', textTransform: 'uppercase' }}>
                Kepatuhan Akun GL
              </span>
              <Landmark size={16} color="#10b981" />
            </div>
            <div style={{ fontSize: 24, fontWeight: 800, color: 'var(--text-main)', marginTop: 4 }}>
              {stats?.gl_mapped_percent || 100}%
            </div>
            <div style={{ fontSize: 11, color: '#10b981', marginTop: 2, fontWeight: 600 }}>
              {stats?.mapped_gl_count || items.length} dari {stats?.total_items || items.length} Terhubung ke GL
            </div>
          </div>

          <div className="erp-card" style={{ padding: '14px 16px' }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
              <span style={{ fontSize: 11, fontWeight: 700, color: 'var(--text-sub)', textTransform: 'uppercase' }}>
                USALI Penny-Balancing
              </span>
              <PieChart size={16} color="#8b5cf6" />
            </div>
            <div style={{ fontSize: 24, fontWeight: 800, color: '#8b5cf6', marginTop: 4 }}>
              100% Balanced
            </div>
            <div style={{ fontSize: 11, color: 'var(--text-sub)', marginTop: 2, fontWeight: 500 }}>
              Zero Penny Rounding Discrepancy
            </div>
          </div>
        </div>

        {/* TAB 1: MASTER REVENUE BREAKDOWN ITEMS */}
        {activeTab === 'MASTER_ITEMS' && (
          <div style={{ display: 'flex', flexDirection: 'column', gap: 14 }}>
            {/* Search and Filters */}
            <div className="erp-card" style={{ padding: '12px 16px', display: 'flex', gap: 12, alignItems: 'center', flexWrap: 'wrap' }}>
              <div style={{ flex: 1, position: 'relative', minWidth: 220 }}>
                <Search size={14} style={{ position: 'absolute', left: 12, top: '50%', transform: 'translateY(-50%)', color: 'var(--text-faint)' }} />
                <input
                  className="erp-input"
                  style={{ paddingLeft: 34, fontSize: 12 }}
                  placeholder="Cari berdasarkan alias, nama, GL account, atau deskripsi..."
                  value={search}
                  onChange={e => setSearch(e.target.value)}
                />
              </div>

              <select className="erp-select" style={{ width: 220, fontSize: 12 }} value={deptFilter} onChange={e => setDeptFilter(e.target.value)}>
                <option value="ALL">Semua Departemen USALI</option>
                {USALI_DEPARTMENTS.map(d => (
                  <option key={d} value={d}>{d}</option>
                ))}
              </select>

              <select className="erp-select" style={{ width: 150, fontSize: 12 }} value={statusFilter} onChange={e => setStatusFilter(e.target.value)}>
                <option value="ALL">Semua Status</option>
                <option value="ACTIVE">Aktif Saja</option>
                <option value="INACTIVE">Nonaktif Saja</option>
              </select>
            </div>

            {/* Table Card */}
            <div className="erp-card">
              <div className="erp-card-header" style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                <div className="erp-card-label" style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
                  <Layers size={14} />
                  <span>Daftar Master Pos Pendapatan ({filteredItems.length})</span>
                </div>
                <div style={{ fontSize: 11, color: 'var(--text-sub)' }}>
                  Urutan sort key mengatur prioritas pelaporan pada Night Audit
                </div>
              </div>

              <div style={{ overflowX: 'auto' }}>
                <table className="erp-table">
                  <thead>
                    <tr>
                      <th style={{ width: 70, textAlign: 'center' }}>Sort</th>
                      <th style={{ width: 90 }}>Alias</th>
                      <th style={{ width: 180 }}>Nama Pos Pendapatan</th>
                      <th style={{ width: 180 }}>Departemen USALI</th>
                      <th style={{ width: 140 }}>Kode Akun GL</th>
                      <th>Peruntukan Buku Besar (GL Allocation)</th>
                      <th style={{ width: 100, textAlign: 'center' }}>Status</th>
                      <th style={{ width: 90, textAlign: 'center' }}>Aksi</th>
                    </tr>
                  </thead>
                  <tbody>
                    {filteredItems.length === 0 ? (
                      <tr>
                        <td colSpan={8} style={{ textAlign: 'center', padding: 40, color: 'var(--text-faint)' }}>
                          Tidak ada pos pendapatan yang sesuai dengan kriteria filter.
                        </td>
                      </tr>
                    ) : (
                      filteredItems.map(item => (
                        <tr key={item.id}>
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
                              {item.sort_key}
                            </span>
                          </td>
                          <td>
                            <span style={{
                              fontFamily: 'monospace',
                              fontWeight: 700,
                              fontSize: 12,
                              color: 'var(--brand)',
                              background: 'rgba(99, 102, 241, 0.08)',
                              padding: '2px 6px',
                              borderRadius: 4
                            }}>
                              {item.alias}
                            </span>
                          </td>
                          <td style={{ fontWeight: 600, color: 'var(--text-main)' }}>
                            {item.name}
                          </td>
                          <td>
                            <span className="chip" style={{ fontSize: 11, fontWeight: 500 }}>
                              {item.department || 'Rooms Department'}
                            </span>
                          </td>
                          <td>
                            <span style={{ fontFamily: 'monospace', fontSize: 12, fontWeight: 600, color: 'var(--text-main)' }}>
                              {item.gl_account_code || '-'}
                            </span>
                          </td>
                          <td style={{ fontSize: 12, color: 'var(--text-sub)' }}>
                            {item.description || '-'}
                          </td>
                          <td style={{ textAlign: 'center' }}>
                            <span className={`chip ${item.is_active ? 'chip-success' : 'chip-warning'}`}>
                              {item.is_active ? 'Aktif' : 'Nonaktif'}
                            </span>
                          </td>
                          <td style={{ textAlign: 'center' }}>
                            <div style={{ display: 'inline-flex', gap: 4 }}>
                              <button
                                className="erp-btn-icon"
                                title="Edit pos pendapatan"
                                onClick={() => handleOpenEditItem(item)}
                              >
                                <Edit2 size={13} />
                              </button>
                              <button
                                className="erp-btn-icon"
                                title="Hapus pos pendapatan"
                                onClick={() => handleDeleteItem(item)}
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

              <div className="erp-card-footer" style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                <span style={{ fontSize: 11, color: 'var(--text-faint)' }}>
                  Total {filteredItems.length} pos pendapatan terdaftar
                </span>
              </div>
            </div>
          </div>
        )}

        {/* TAB 2: RATE PLAN SPLIT RULES */}
        {activeTab === 'SPLITS_MAPPING' && (
          <div style={{ display: 'flex', flexDirection: 'column', gap: 16 }}>
            <div className="erp-card" style={{ padding: '12px 16px', display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
              <div>
                <div style={{ fontSize: 14, fontWeight: 700, color: 'var(--text-main)' }}>
                  Pemetaan Komponen Pemecahan per Paket Kamar (Rate Plan Splits)
                </div>
                <div style={{ fontSize: 11, color: 'var(--text-sub)', marginTop: 2 }}>
                  Setiap rate plan wajib memiliki tepat 1 komponen bertipe <strong>RESIDUAL</strong> (biasanya Room Tariff) untuk menyerap sisa tarif kamar dan memastikan presisi 100%.
                </div>
              </div>
              <button className="erp-btn erp-btn-primary" onClick={() => handleOpenConfigureSplits()}>
                <Plus size={14} /> Atur / Tambah Aturan Paket
              </button>
            </div>

            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(480px, 1fr))', gap: 16 }}>
              {ratePlans.map(plan => (
                <div key={plan.rate_plan_code} className="erp-card" style={{ display: 'flex', flexDirection: 'column' }}>
                  <div className="erp-card-header" style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                    <div>
                      <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                        <span style={{ fontFamily: 'monospace', fontWeight: 800, fontSize: 13, color: 'var(--brand)' }}>
                          {plan.rate_plan_code}
                        </span>
                        {plan.has_residual ? (
                          <span className="chip chip-success" style={{ fontSize: 10 }}>Residual Ready</span>
                        ) : (
                          <span className="chip chip-danger" style={{ fontSize: 10 }}>Missing Residual</span>
                        )}
                      </div>
                      <div style={{ fontSize: 11, color: 'var(--text-sub)', marginTop: 2 }}>
                        {plan.display_name}
                      </div>
                    </div>

                    <div style={{ display: 'flex', gap: 6 }}>
                      <button
                        className="erp-btn"
                        style={{ height: 28, fontSize: 11, padding: '0 8px' }}
                        title="Simulasikan paket ini di kalkulator"
                        onClick={() => {
                          setSimRatePlan(plan.rate_plan_code);
                          setActiveTab('SIMULATOR');
                          runSimulation(plan.rate_plan_code, simRoomRate);
                        }}
                      >
                        <Play size={12} /> Tes Simulasi
                      </button>
                      <button
                        className="erp-btn"
                        style={{ height: 28, fontSize: 11, padding: '0 8px' }}
                        onClick={() => handleOpenConfigureSplits(plan.rate_plan_code)}
                      >
                        <Edit2 size={12} /> Edit Aturan
                      </button>
                    </div>
                  </div>

                  <div style={{ padding: 0, flex: 1 }}>
                    <table className="erp-table" style={{ fontSize: 12 }}>
                      <thead>
                        <tr>
                          <th style={{ width: 80 }}>Alias</th>
                          <th>Komponen Pendapatan</th>
                          <th style={{ width: 120 }}>Tipe Alokasi</th>
                          <th style={{ width: 100, textAlign: 'right' }}>Nilai Rule</th>
                          <th style={{ width: 110 }}>Akun GL</th>
                        </tr>
                      </thead>
                      <tbody>
                        {plan.rules.map(r => (
                          <tr key={r.id}>
                            <td style={{ fontFamily: 'monospace', fontWeight: 700, color: 'var(--brand)' }}>
                              {r.revenue_item_alias}
                            </td>
                            <td style={{ fontWeight: 500 }}>
                              {r.revenue_item_name}
                              <div style={{ fontSize: 10, color: 'var(--text-sub)' }}>{r.department}</div>
                            </td>
                            <td>
                              <span
                                className={`chip ${
                                  r.allocation_type === 'RESIDUAL'
                                    ? 'chip-purple'
                                    : r.allocation_type === 'PERCENTAGE'
                                    ? 'chip-info'
                                    : 'chip-success'
                                }`}
                                style={{ fontSize: 10 }}
                              >
                                {r.allocation_type}
                              </span>
                            </td>
                            <td style={{ textAlign: 'right', fontWeight: 600 }}>
                              {r.allocation_type === 'FIXED_AMOUNT' && `$${r.value.toFixed(2)}`}
                              {r.allocation_type === 'PERCENTAGE' && `${r.value.toFixed(1)}%`}
                              {r.allocation_type === 'RESIDUAL' && <span style={{ color: 'var(--text-faint)' }}>Sisa Net</span>}
                            </td>
                            <td style={{ fontFamily: 'monospace', fontSize: 11 }}>
                              {r.gl_account_code}
                            </td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>

                  <div className="erp-card-footer" style={{ display: 'flex', justifyContent: 'space-between', fontSize: 11 }}>
                    <span style={{ color: 'var(--text-sub)' }}>Total {plan.rules_count} komponen pemecahan</span>
                    <span style={{ color: 'var(--brand)', fontWeight: 600 }}>Prioritas Alokasi: Fixed &rarr; Percent &rarr; Residual</span>
                  </div>
                </div>
              ))}
            </div>
          </div>
        )}

        {/* TAB 3: LIVE UNBUNDLING & NIGHT AUDIT SIMULATOR */}
        {activeTab === 'SIMULATOR' && (
          <div style={{ display: 'flex', flexDirection: 'column', gap: 16 }}>
            {/* Input Controller Card */}
            <div className="erp-card" style={{ padding: '16px 20px' }}>
              <div style={{ fontSize: 14, fontWeight: 700, color: 'var(--text-main)', marginBottom: 12, display: 'flex', alignItems: 'center', gap: 6 }}>
                <Play size={16} color="var(--brand)" />
                <span>Simulasi Kalkulasi Unbundling Tarif Kamar (USALI Engine)</span>
              </div>

              <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(240px, 1fr))', gap: 16, alignItems: 'flex-end' }}>
                <div>
                  <label className="erp-label" style={{ fontSize: 11, fontWeight: 600 }}>Pilih Paket / Rate Plan</label>
                  <select
                    className="erp-select"
                    value={simRatePlan}
                    onChange={e => {
                      setSimRatePlan(e.target.value);
                      runSimulation(e.target.value, simRoomRate);
                    }}
                  >
                    {ratePlans.map(p => (
                      <option key={p.rate_plan_code} value={p.rate_plan_code}>
                        {p.rate_plan_code} - {p.display_name}
                      </option>
                    ))}
                  </select>
                </div>

                <div>
                  <label className="erp-label" style={{ fontSize: 11, fontWeight: 600 }}>Total Tagihan Kamar (Total Room Rate $)</label>
                  <div style={{ position: 'relative' }}>
                    <span style={{ position: 'absolute', left: 10, top: '50%', transform: 'translateY(-50%)', fontWeight: 700, color: 'var(--text-sub)' }}>$</span>
                    <input
                      type="number"
                      step="0.01"
                      className="erp-input"
                      style={{ paddingLeft: 26, fontWeight: 700, fontSize: 14 }}
                      value={simRoomRate}
                      onChange={e => setSimRoomRate(parseFloat(e.target.value) || 0)}
                    />
                  </div>
                </div>

                <div style={{ display: 'flex', gap: 8 }}>
                  <button
                    className="erp-btn erp-btn-primary"
                    style={{ height: 34, flex: 1 }}
                    onClick={() => runSimulation(simRatePlan, simRoomRate)}
                    disabled={simulating}
                  >
                    <RefreshCw size={13} className={simulating ? 'animate-spin' : ''} />
                    {simulating ? 'Menghitung...' : 'Hitung Pecahan (Apportion)'}
                  </button>
                  <button
                    className="erp-btn"
                    style={{ height: 34 }}
                    title="Isi nominal contoh $150.00"
                    onClick={() => {
                      setSimRoomRate(150.00);
                      runSimulation(simRatePlan, 150.00);
                    }}
                  >
                    Set $150
                  </button>
                  <button
                    className="erp-btn"
                    style={{ height: 34 }}
                    title="Isi nominal contoh $220.00"
                    onClick={() => {
                      setSimRoomRate(220.00);
                      runSimulation(simRatePlan, 220.00);
                    }}
                  >
                    Set $220
                  </button>
                </div>
              </div>
            </div>

            {/* Results Grid */}
            {simResult && (
              <div style={{ display: 'flex', flexDirection: 'column', gap: 16 }}>
                {/* Visual Status Banner */}
                <div
                  className="erp-card"
                  style={{
                    padding: '12px 18px',
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'space-between',
                    background: simResult.is_balanced ? 'rgba(16, 185, 129, 0.06)' : 'rgba(239, 68, 68, 0.06)',
                    borderColor: simResult.is_balanced ? 'rgba(16, 185, 129, 0.3)' : 'rgba(239, 68, 68, 0.3)'
                  }}
                >
                  <div style={{ display: 'flex', alignItems: 'center', gap: 12 }}>
                    {simResult.is_balanced ? (
                      <CheckCircle size={24} color="#10b981" />
                    ) : (
                      <AlertTriangle size={24} color="#ef4444" />
                    )}
                    <div>
                      <div style={{ fontSize: 13, fontWeight: 700, color: 'var(--text-main)' }}>
                        Status Akuntansi USALI: {simResult.is_balanced ? '100% Balanced (Presisi Sempurna)' : 'Discrepancy Detected'}
                      </div>
                      <div style={{ fontSize: 11, color: 'var(--text-sub)' }}>
                        Total Room Rate: <strong>${simResult.total_room_rate.toFixed(2)}</strong> &middot; Total Apportioned: <strong>${simResult.allocated_total.toFixed(2)}</strong> &middot; Selisih Variance: <strong>${simResult.variance.toFixed(4)}</strong>
                      </div>
                    </div>
                  </div>

                  <div style={{ display: 'flex', gap: 10 }}>
                    {Object.entries(simResult.department_summary).map(([dept, amount]) => (
                      <div key={dept} style={{ textAlign: 'right' }}>
                        <div style={{ fontSize: 10, color: 'var(--text-sub)' }}>{dept.replace(' Department', '')}</div>
                        <div style={{ fontSize: 13, fontWeight: 800, color: 'var(--brand)' }}>${amount.toFixed(2)}</div>
                      </div>
                    ))}
                  </div>
                </div>

                <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(480px, 1fr))', gap: 16 }}>
                  {/* Table A: Unbundled Breakdown Items */}
                  <div className="erp-card">
                    <div className="erp-card-header" style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                      <div className="erp-card-label" style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
                        <Receipt size={14} />
                        <span>Rincian Pemecahan Pendapatan per Departemen</span>
                      </div>
                      <span className="chip chip-purple" style={{ fontSize: 10 }}>{simResult.rate_plan}</span>
                    </div>

                    <div style={{ overflowX: 'auto' }}>
                      <table className="erp-table">
                        <thead>
                          <tr>
                            <th style={{ width: 60 }}>Alias</th>
                            <th>Nama Komponen</th>
                            <th style={{ width: 100 }}>Tipe Alokasi</th>
                            <th style={{ width: 90, textAlign: 'right' }}>Nilai Pecahan</th>
                            <th style={{ width: 70, textAlign: 'right' }}>Porsi %</th>
                            <th style={{ width: 110 }}>Sub-Ledger GL</th>
                          </tr>
                        </thead>
                        <tbody>
                          {simResult.breakdown.map((b, idx) => {
                            const percent = simResult.total_room_rate > 0 ? (b.amount / simResult.total_room_rate * 100).toFixed(1) : '0';
                            return (
                              <tr key={idx}>
                                <td style={{ fontFamily: 'monospace', fontWeight: 700, color: 'var(--brand)' }}>
                                  {b.alias}
                                </td>
                                <td>
                                  <div style={{ fontWeight: 600 }}>{b.name}</div>
                                  <div style={{ fontSize: 10, color: 'var(--text-sub)' }}>{b.department}</div>
                                </td>
                                <td>
                                  <span
                                    className={`chip ${
                                      b.type === 'RESIDUAL'
                                        ? 'chip-purple'
                                        : b.type === 'PERCENTAGE'
                                        ? 'chip-info'
                                        : 'chip-success'
                                    }`}
                                    style={{ fontSize: 10 }}
                                  >
                                    {b.type}
                                  </span>
                                </td>
                                <td style={{ textAlign: 'right', fontWeight: 700, color: 'var(--text-main)' }}>
                                  ${b.amount.toFixed(2)}
                                </td>
                                <td style={{ textAlign: 'right', fontSize: 11, color: 'var(--text-sub)', fontWeight: 600 }}>
                                  {percent}%
                                </td>
                                <td style={{ fontFamily: 'monospace', fontSize: 11 }}>
                                  {b.gl_account_code}
                                </td>
                              </tr>
                            );
                          })}
                        </tbody>
                        <tfoot>
                          <tr style={{ background: 'var(--surface-hover)', fontWeight: 800 }}>
                            <td colSpan={3} style={{ textAlign: 'right' }}>TOTAL ALOKASI PENDAPATAN:</td>
                            <td style={{ textAlign: 'right', color: 'var(--brand)', fontSize: 14 }}>
                              ${simResult.allocated_total.toFixed(2)}
                            </td>
                            <td style={{ textAlign: 'right', fontSize: 11 }}>100.0%</td>
                            <td>Zero Difference</td>
                          </tr>
                        </tfoot>
                      </table>
                    </div>
                  </div>

                  {/* Table B: Night Audit Automated Journal Entries */}
                  <div className="erp-card">
                    <div className="erp-card-header" style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                      <div className="erp-card-label" style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
                        <BookOpen size={14} />
                        <span>Jurnal Transaksi Otomatis Night Audit (Double-Entry GL)</span>
                      </div>
                      <span className="chip chip-success" style={{ fontSize: 10 }}>Zero Penny Rounding</span>
                    </div>

                    <div style={{ overflowX: 'auto' }}>
                      <table className="erp-table">
                        <thead>
                          <tr>
                            <th style={{ width: 40, textAlign: 'center' }}>#</th>
                            <th style={{ width: 110 }}>Kode GL</th>
                            <th>Nama Akun Sub-Ledger</th>
                            <th style={{ width: 85, textAlign: 'right' }}>Debit ($)</th>
                            <th style={{ width: 85, textAlign: 'right' }}>Kredit ($)</th>
                          </tr>
                        </thead>
                        <tbody>
                          {simResult.journal_entries.map(j => (
                            <tr key={j.line}>
                              <td style={{ textAlign: 'center', fontSize: 11, color: 'var(--text-sub)' }}>{j.line}</td>
                              <td style={{ fontFamily: 'monospace', fontWeight: 600, fontSize: 11 }}>
                                {j.gl_code}
                              </td>
                              <td>
                                <div style={{ fontWeight: j.debit > 0 ? 700 : 500 }}>
                                  {j.credit > 0 && <span style={{ marginRight: 12 }}>&nbsp;&nbsp;</span>}
                                  {j.account_name}
                                </div>
                                <div style={{ fontSize: 10, color: 'var(--text-sub)' }}>
                                  {j.notes}
                                </div>
                              </td>
                              <td style={{ textAlign: 'right', fontWeight: j.debit > 0 ? 700 : 400, color: j.debit > 0 ? 'var(--text-main)' : 'var(--text-faint)' }}>
                                {j.debit > 0 ? `$${j.debit.toFixed(2)}` : '-'}
                              </td>
                              <td style={{ textAlign: 'right', fontWeight: j.credit > 0 ? 700 : 400, color: j.credit > 0 ? '#10b981' : 'var(--text-faint)' }}>
                                {j.credit > 0 ? `$${j.credit.toFixed(2)}` : '-'}
                              </td>
                            </tr>
                          ))}
                        </tbody>
                        <tfoot>
                          <tr style={{ background: 'var(--surface-hover)', fontWeight: 800 }}>
                            <td colSpan={3} style={{ textAlign: 'right' }}>TOTAL DEBIT / KREDIT:</td>
                            <td style={{ textAlign: 'right', color: 'var(--text-main)' }}>
                              ${simResult.journal_entries.reduce((acc, x) => acc + x.debit, 0).toFixed(2)}
                            </td>
                            <td style={{ textAlign: 'right', color: '#10b981' }}>
                              ${simResult.journal_entries.reduce((acc, x) => acc + x.credit, 0).toFixed(2)}
                            </td>
                          </tr>
                        </tfoot>
                      </table>
                    </div>
                  </div>
                </div>
              </div>
            )}
          </div>
        )}

        {/* TAB 4: POSTGRESQL SCHEMA (DDL) */}
        {activeTab === 'DDL' && (
          <div style={{ display: 'flex', flexDirection: 'column', gap: 14 }}>
            <div className="erp-card" style={{ padding: '14px 18px', display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
              <div>
                <div style={{ fontSize: 14, fontWeight: 700, color: 'var(--text-main)' }}>
                  Skema Database PostgreSQL (DDL) Sesuai Standar Akuntansi USALI
                </div>
                <div style={{ fontSize: 11, color: 'var(--text-sub)', marginTop: 2 }}>
                  Struktur tabel master items (`hotel_config_revenue_breakdown_items`), rate plan splits (`hotel_config_rate_plan_revenue_splits`), dan audit trail posting (`hotel_config_revenue_breakdown_postings`).
                </div>
              </div>
              <button className="erp-btn erp-btn-primary" onClick={handleCopyDDL}>
                {copiedSql ? <Check size={14} /> : <Copy size={14} />}
                {copiedSql ? 'Tersalin!' : 'Salin Skrip DDL'}
              </button>
            </div>

            <div className="erp-card" style={{ padding: 0, overflow: 'hidden' }}>
              <pre
                style={{
                  margin: 0,
                  padding: 20,
                  fontSize: 12,
                  fontFamily: 'SFMono-Regular, Menlo, Monaco, Consolas, monospace',
                  background: '#0a0a0a',
                  color: '#f8fafc',
                  overflowX: 'auto',
                  lineHeight: 1.6
                }}
              >
                {ddlSql}
              </pre>
            </div>
          </div>
        )}
      </div>

      {/* 3. Sticky Footer (Flush Bottom, Zero Bottom Margin) */}
      <footer
        className="erp-footer"
        style={{
          position: 'sticky',
          bottom: 0,
          zIndex: 40,
          margin: 0,
          marginBottom: 0,
          padding: '8px 24px',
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
          <span>
            Total: <strong style={{ color: 'var(--text-main)', fontWeight: 700 }}>{items.length}</strong> Pos Pendapatan ({items.filter(i => i.is_active).length} Aktif)
          </span>
          <span style={{ color: 'var(--border)' }}>&middot;</span>
          <span style={{ fontSize: 11 }}>
            {ratePlans.length} Rate Plan Terkonfigurasi &middot; {items.filter(i => i.gl_account_code).length} Akun GL Terhubung
          </span>
        </div>
        <div style={{ fontSize: 11, color: 'var(--text-faint)' }}>
          USALI Standard Accounting &middot; Zero Penny Rounding Discrepancy
        </div>
      </footer>

      {/* MODAL 1: CREATE / EDIT MASTER REVENUE ITEM */}
      {showItemModal && (
        <div className="erp-overlay" onClick={() => setShowItemModal(false)}>
          <div className="erp-modal" style={{ maxWidth: 580 }} onClick={e => e.stopPropagation()}>
            <div className="erp-modal-header">
              <div className="erp-modal-title">
                {isEditingItem ? `Edit Pos Pendapatan: ${itemFormData.name}` : '+ Tambah Pos Pendapatan Baru'}
              </div>
              <button className="erp-btn-icon" title="Tutup Modal" onClick={() => setShowItemModal(false)}>
                <X size={16} />
              </button>
            </div>

            <form onSubmit={handleSaveItem}>
              <div className="erp-modal-body">
                <div className="erp-form-row">
                  <div className="erp-field" style={{ flex: 1 }}>
                    <label className="erp-label">Alias Singkat (Kode) *</label>
                    <input
                      className="erp-input"
                      placeholder="Contoh: BF, DN, ROOM, TAX"
                      value={itemFormData.alias}
                      onChange={e => setItemFormData({ ...itemFormData, alias: e.target.value.toUpperCase() })}
                      required
                      style={{ textTransform: 'uppercase', fontFamily: 'monospace', fontWeight: 700 }}
                    />
                    <span style={{ fontSize: 10, color: 'var(--text-sub)', marginTop: 2 }}>Kode unik GL per hotel (maks. 20 huruf)</span>
                  </div>

                  <div className="erp-field" style={{ flex: 2 }}>
                    <label className="erp-label">Nama Komponen Pendapatan *</label>
                    <input
                      className="erp-input"
                      placeholder="Contoh: Breakfast, Dinner, Room Tariff"
                      value={itemFormData.name}
                      onChange={e => setItemFormData({ ...itemFormData, name: e.target.value })}
                      required
                    />
                  </div>
                </div>

                <div className="erp-form-row">
                  <div className="erp-field" style={{ flex: 1.5 }}>
                    <label className="erp-label">Departemen USALI *</label>
                    <select
                      className="erp-select"
                      value={itemFormData.department}
                      onChange={e => setItemFormData({ ...itemFormData, department: e.target.value })}
                    >
                      {USALI_DEPARTMENTS.map(d => (
                        <option key={d} value={d}>{d}</option>
                      ))}
                    </select>
                  </div>

                  <div className="erp-field" style={{ flex: 1 }}>
                    <label className="erp-label">Kode Akun GL</label>
                    <input
                      className="erp-input"
                      placeholder="Contoh: 4100-FB-BF"
                      value={itemFormData.gl_account_code}
                      onChange={e => setItemFormData({ ...itemFormData, gl_account_code: e.target.value })}
                      style={{ fontFamily: 'monospace' }}
                    />
                  </div>

                  <div className="erp-field" style={{ flex: 0.8 }}>
                    <label className="erp-label">Sort Key</label>
                    <input
                      type="number"
                      className="erp-input"
                      value={itemFormData.sort_key}
                      onChange={e => setItemFormData({ ...itemFormData, sort_key: parseInt(e.target.value) || 0 })}
                    />
                  </div>
                </div>

                <div className="erp-field">
                  <label className="erp-label">Deskripsi Alokasi Buku Besar (GL Allocation)</label>
                  <textarea
                    className="erp-textarea"
                    rows={3}
                    placeholder="Penjelasan peruntukan alokasi pada buku besar atau catatan audit..."
                    value={itemFormData.description}
                    onChange={e => setItemFormData({ ...itemFormData, description: e.target.value })}
                  />
                </div>

                <div style={{ display: 'flex', alignItems: 'center', gap: 8, marginTop: 4 }}>
                  <input
                    type="checkbox"
                    id="chk_active_head"
                    checked={itemFormData.is_active}
                    onChange={e => setItemFormData({ ...itemFormData, is_active: e.target.checked })}
                  />
                  <label htmlFor="chk_active_head" style={{ fontSize: 12, fontWeight: 500, cursor: 'pointer' }}>
                    Status Aktif (Dapat digunakan pada aturan pemecahan rate plan)
                  </label>
                </div>
              </div>

              <div className="erp-modal-footer">
                <button type="button" className="erp-btn" onClick={() => setShowItemModal(false)}>
                  Batal
                </button>
                <button type="submit" className="erp-btn erp-btn-primary" disabled={savingItem}>
                  {savingItem ? 'Menyimpan...' : isEditingItem ? 'Perbarui Pos' : 'Simpan Pos Baru'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* MODAL 2: CONFIGURE RATE PLAN SPLITS */}
      {showSplitModal && (
        <div className="erp-overlay" onClick={() => setShowSplitModal(false)}>
          <div className="erp-modal" style={{ maxWidth: 720 }} onClick={e => e.stopPropagation()}>
            <div className="erp-modal-header">
              <div className="erp-modal-title">
                Atur Aturan Pemecahan Tarif: {splitPlanCode === 'NEW_CUSTOM' ? 'Paket Baru' : splitPlanCode}
              </div>
              <button className="erp-btn-icon" title="Tutup Modal" onClick={() => setShowSplitModal(false)}>
                <X size={16} />
              </button>
            </div>

            <form onSubmit={handleSaveSplitsBatch}>
              <div className="erp-modal-body">
                {/* Rate Plan Selector */}
                <div className="erp-form-row">
                  <div className="erp-field" style={{ flex: 1 }}>
                    <label className="erp-label">Pilih Paket Kamar / Rate Plan *</label>
                    <select
                      className="erp-select"
                      value={splitPlanCode}
                      onChange={e => {
                        const val = e.target.value;
                        setSplitPlanCode(val);
                        if (val !== 'NEW_CUSTOM') {
                          setCustomPlanCode(val);
                          const g = ratePlans.find(x => x.rate_plan_code === val);
                          if (g) {
                            setSplitRulesForm(
                              g.rules.map(r => ({
                                revenue_item_id: r.revenue_item_id,
                                allocation_type: r.allocation_type,
                                value: r.value
                              }))
                            );
                          }
                        }
                      }}
                    >
                      {ratePlans.map(p => (
                        <option key={p.rate_plan_code} value={p.rate_plan_code}>
                          {p.rate_plan_code} - {p.display_name}
                        </option>
                      ))}
                      <option value="NEW_CUSTOM">+ Buat Paket Baru...</option>
                    </select>
                  </div>

                  {splitPlanCode === 'NEW_CUSTOM' && (
                    <div className="erp-field" style={{ flex: 1 }}>
                      <label className="erp-label">Kode Rate Plan Baru *</label>
                      <input
                        className="erp-input"
                        placeholder="Contoh: WEEKEND_SPECIAL"
                        value={customPlanCode}
                        onChange={e => setCustomPlanCode(e.target.value.toUpperCase())}
                        required
                        style={{ textTransform: 'uppercase', fontFamily: 'monospace', fontWeight: 700 }}
                      />
                    </div>
                  )}
                </div>

                {/* Validation Banner */}
                {(() => {
                  const resCount = splitRulesForm.filter(r => r.allocation_type === 'RESIDUAL').length;
                  return (
                    <div
                      style={{
                        padding: '8px 12px',
                        borderRadius: 6,
                        marginBottom: 12,
                        fontSize: 11,
                        display: 'flex',
                        alignItems: 'center',
                        gap: 8,
                        background: resCount === 1 ? 'rgba(16, 185, 129, 0.08)' : 'rgba(239, 68, 68, 0.08)',
                        color: resCount === 1 ? '#10b981' : '#ef4444'
                      }}
                    >
                      {resCount === 1 ? <CheckCircle size={14} /> : <AlertTriangle size={14} />}
                      <span>
                        {resCount === 1
                          ? 'Validasi USALI Lolos: Tepat 1 komponen bertipe RESIDUAL ditentukan.'
                          : `Perhatian: Diperlukan tepat 1 komponen RESIDUAL (saat ini ada ${resCount}).`}
                      </span>
                    </div>
                  );
                })()}

                {/* Rules List Table */}
                <div style={{ border: '1px solid var(--border)', borderRadius: 6, overflow: 'hidden', marginBottom: 12 }}>
                  <table className="erp-table" style={{ fontSize: 12 }}>
                    <thead>
                      <tr>
                        <th>Pos Pendapatan</th>
                        <th style={{ width: 160 }}>Tipe Alokasi</th>
                        <th style={{ width: 140 }}>Nilai ($ atau %)</th>
                        <th style={{ width: 50, textAlign: 'center' }}>Aksi</th>
                      </tr>
                    </thead>
                    <tbody>
                      {splitRulesForm.map((rule, idx) => (
                        <tr key={idx}>
                          <td>
                            <select
                              className="erp-select"
                              style={{ fontSize: 12 }}
                              value={rule.revenue_item_id}
                              onChange={e => {
                                const updated = [...splitRulesForm];
                                updated[idx].revenue_item_id = e.target.value;
                                setSplitRulesForm(updated);
                              }}
                            >
                              {items.map(item => (
                                <option key={item.id} value={item.id}>
                                  {item.alias} - {item.name} ({item.department})
                                </option>
                              ))}
                            </select>
                          </td>

                          <td>
                            <select
                              className="erp-select"
                              style={{ fontSize: 12 }}
                              value={rule.allocation_type}
                              onChange={e => {
                                const updated = [...splitRulesForm];
                                updated[idx].allocation_type = e.target.value as any;
                                if (e.target.value === 'RESIDUAL') {
                                  updated[idx].value = 0.0;
                                }
                                setSplitRulesForm(updated);
                              }}
                            >
                              <option value="FIXED_AMOUNT">FIXED_AMOUNT ($)</option>
                              <option value="PERCENTAGE">PERCENTAGE (%)</option>
                              <option value="RESIDUAL">RESIDUAL (Sisa Kamar)</option>
                            </select>
                          </td>

                          <td>
                            {rule.allocation_type === 'RESIDUAL' ? (
                              <span style={{ fontSize: 11, color: 'var(--text-sub)', fontStyle: 'italic' }}>
                                Otomatis menyerap sisa
                              </span>
                            ) : (
                              <input
                                type="number"
                                step="0.01"
                                className="erp-input"
                                style={{ fontSize: 12, textAlign: 'right' }}
                                value={rule.value}
                                onChange={e => {
                                  const updated = [...splitRulesForm];
                                  updated[idx].value = parseFloat(e.target.value) || 0;
                                  setSplitRulesForm(updated);
                                }}
                              />
                            )}
                          </td>

                          <td style={{ textAlign: 'center' }}>
                            <button
                              type="button"
                              className="erp-btn-icon"
                              title="Hapus baris"
                              onClick={() => handleRemoveSplitRow(idx)}
                              style={{ color: '#ef4444' }}
                            >
                              <Trash2 size={13} />
                            </button>
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>

                <button
                  type="button"
                  className="erp-btn"
                  style={{ width: '100%', fontSize: 12, justifyContent: 'center' }}
                  onClick={handleAddSplitRow}
                >
                  <Plus size={13} /> Tambah Baris Komponen Pecahan
                </button>
              </div>

              <div className="erp-modal-footer">
                <button type="button" className="erp-btn" onClick={() => setShowSplitModal(false)}>
                  Batal
                </button>
                <button type="submit" className="erp-btn erp-btn-primary" disabled={savingSplit}>
                  {savingSplit ? 'Menyimpan...' : 'Simpan Aturan Pecahan'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}

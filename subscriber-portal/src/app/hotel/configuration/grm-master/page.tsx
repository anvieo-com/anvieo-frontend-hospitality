'use client';

import React, { useState, useEffect, useCallback, useMemo, useRef } from 'react';
import { createPortal } from 'react-dom';
import {
  HeartHandshake, Plus, Edit2, Trash2, RefreshCw, Search,
  CheckCircle, AlertCircle, X, Check, Save, ArrowUpDown, ArrowUp, ArrowDown,
  Sparkles, User, Calendar, Star, Gift, Moon, Sun, Flag, Coffee,
  Award, Shield, Bell, Compass, Layers, Minus, ChevronLeft, ChevronRight, Eye, Play
} from 'lucide-react';
import { api } from '@/lib/api';
import { usePerm } from '@/components/PermissionGate';
import LoadingOverlay from '@/components/LoadingOverlay';

// ── Types & Interfaces ──────────────────────────────────────────
export interface GRMMasterItem {
  id: string;
  tenant_id?: string;
  category: 'SALUTATION' | 'FESTIVAL' | 'PREFERENCE' | 'VIP_TIER' | 'INTEREST';
  alias: string;
  name: string;
  description?: string | null;
  sort_order: number;
  is_active: boolean;
  icon_key?: string | null;
  created_at?: string;
  updated_at?: string;
}

export interface GuestCRMSimulationResult {
  success: boolean;
  profile: {
    profile_id: string;
    salutation: string;
    first_name: string;
    last_name: string;
    formal_name: string;
    vip_tier: string;
    festivals_celebrated: Array<{ alias: string; name: string; description?: string }>;
    preferences: Array<{ alias: string; name: string; description?: string }>;
    interests: Array<{ alias: string; name: string; description?: string }>;
    birth_date?: string | null;
    anniversary_date?: string | null;
  };
  welcome_greeting: {
    formal_greeting: string;
    greeting_letter: string;
    vip_perks: string;
    room_setup_instructions: string[];
    festivals_count: number;
    interests_count: number;
  };
  festival_campaigns: Array<{
    festival_alias: string;
    festival_name: string;
    trigger_status: string;
    campaign_subject: string;
    offer_preview: string;
    target_guest: string;
  }>;
  simulated_at?: string;
}

const CATEGORIES_CONFIG = [
  { key: 'ALL', label: 'Semua Kategori', color: 'var(--brand)', icon: HeartHandshake },
  { key: 'SALUTATION', label: 'Salutation (Gelar / Sapaan)', color: '#2563eb', icon: User },
  { key: 'FESTIVAL', label: 'Festival (Hari Raya & Budaya)', color: '#d97706', icon: Gift },
  { key: 'PREFERENCE', label: 'Guest Preference (Kamar)', color: '#059669', icon: Layers },
  { key: 'VIP_TIER', label: 'VIP Tiers (Loyalitas)', color: '#7c3aed', icon: Award },
  { key: 'INTEREST', label: 'Special Interests (Hobi & Minat)', color: '#0891b2', icon: Compass },
];

// ── Stepper Component ────────────────────────────────────────────
const StepperInput = ({
  value,
  onChange,
  min = 1,
  max = 999,
  step = 1,
  disabled = false,
}: {
  value: number;
  onChange: (val: number) => void;
  min?: number;
  max?: number;
  step?: number;
  disabled?: boolean;
}) => {
  const v = Number(value) || min;
  return (
    <div className="erp-stepper" style={{ opacity: disabled ? 0.6 : 1, display: 'inline-flex', alignItems: 'center' }}>
      <button
        type="button"
        className="erp-stepper-btn erp-stepper-btn-dec"
        disabled={disabled || v <= min}
        onClick={() => onChange(Math.max(min, v - step))}
        title="Kurangi nilai"
      >
        <Minus size={13} strokeWidth={2.5} />
      </button>
      <input
        type="number"
        className="erp-stepper-input"
        value={isNaN(v) ? min : v}
        onChange={(e) => {
          const n = parseInt(e.target.value, 10);
          onChange(isNaN(n) ? min : Math.max(min, Math.min(max, n)));
        }}
        disabled={disabled}
      />
      <button
        type="button"
        className="erp-stepper-btn erp-stepper-btn-inc"
        disabled={disabled || v >= max}
        onClick={() => onChange(Math.min(max, v + step))}
        title="Tambah nilai"
      >
        <Plus size={13} strokeWidth={2.5} />
      </button>
    </div>
  );
};

export default function GRMMasterPage() {
  const { canCreate, canUpdate, canDelete } = usePerm('/hotel/configuration/grm-master');
  const [mounted, setMounted] = useState(false);

  useEffect(() => {
    setMounted(true);
  }, []);

  // ── States ───────────────────────────────────────────────────────
  const [masters, setMasters] = useState<GRMMasterItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState('');
  const [selectedCategory, setSelectedCategory] = useState<string>('ALL');
  const [includeInactive, setIncludeInactive] = useState(false);
  const tabsRef = useRef<HTMLDivElement>(null);

  const handleScrollTabs = (direction: 'left' | 'right') => {
    if (tabsRef.current) {
      const scrollAmount = 240;
      tabsRef.current.scrollBy({
        left: direction === 'left' ? -scrollAmount : scrollAmount,
        behavior: 'smooth',
      });
    }
  };

  // Pagination State (15 record per halaman)
  const PAGE_SIZE = 15;
  const [currentPage, setCurrentPage] = useState(1);

  // Modal Add / Edit State
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [formCategory, setFormCategory] = useState<'SALUTATION' | 'FESTIVAL' | 'PREFERENCE' | 'VIP_TIER' | 'INTEREST'>('FESTIVAL');
  const [formAlias, setFormAlias] = useState('');
  const [formName, setFormName] = useState('');
  const [formDescription, setFormDescription] = useState('');
  const [formSortOrder, setFormSortOrder] = useState<number>(1);
  const [formIsActive, setFormIsActive] = useState(true);
  const [submitting, setSubmitting] = useState(false);

  // Modal Reorder State
  const [isReorderModalOpen, setIsReorderModalOpen] = useState(false);
  const [reorderCategory, setReorderCategory] = useState<string>('FESTIVAL');
  const [reorderedItems, setReorderedItems] = useState<GRMMasterItem[]>([]);
  const [savingReorder, setSavingReorder] = useState(false);

  // Drawer CRM Profiling Simulator State
  const [isSimulatorOpen, setIsSimulatorOpen] = useState(false);
  const [simSalutation, setSimSalutation] = useState('MR');
  const [simFirstName, setSimFirstName] = useState('Rendy');
  const [simLastName, setSimLastName] = useState('Ariawindana');
  const [simVIPTier, setSimVIPTier] = useState('GLD');
  const [simFestivals, setSimFestivals] = useState<string[]>(['RN', 'NwYr']);
  const [simPreferences, setSimPreferences] = useState<string[]>(['NONSMC', 'HIGHFLR']);
  const [simInterests, setSimInterests] = useState<string[]>(['CULINARY', 'SPA']);
  const [simulating, setSimulating] = useState(false);
  const [simulationResult, setSimulationResult] = useState<GuestCRMSimulationResult | null>(null);

  // Toast
  const [toast, setToast] = useState<{ msg: string; ok: boolean } | null>(null);
  const notify = (msg: string, ok = true) => {
    setToast({ msg, ok });
    setTimeout(() => setToast(null), 3800);
  };

  // ── Fetch Master Data ──────────────────────────────────────────
  const fetchMasters = useCallback(async () => {
    setLoading(true);
    try {
      const url = `/hotel-config/grm?include_inactive=true`;
      const data = await api.get<GRMMasterItem[]>(url);
      setMasters(Array.isArray(data) ? data : []);
    } catch (err: any) {
      console.error('Failed to load GRM masters:', err);
      notify('Gagal memuat master GRM: ' + (err?.message || 'Koneksi error'), false);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    fetchMasters();
  }, [fetchMasters]);

  // ── Filtered Masters ───────────────────────────────────────────
  const filteredList = useMemo(() => {
    return masters.filter((m) => {
      // Category filter
      if (selectedCategory !== 'ALL' && m.category !== selectedCategory) {
        return false;
      }

      // Inactive filter
      if (!includeInactive && !m.is_active) {
        return false;
      }

      // Text search
      if (!search.trim()) return true;
      const q = search.toLowerCase();
      return (
        m.name.toLowerCase().includes(q) ||
        m.alias.toLowerCase().includes(q) ||
        (m.description && m.description.toLowerCase().includes(q))
      );
    });
  }, [masters, selectedCategory, includeInactive, search]);

  // Reset pagination saat filter atau pencarian berubah
  useEffect(() => {
    setCurrentPage(1);
  }, [selectedCategory, search, includeInactive]);

  const totalPages = Math.max(1, Math.ceil(filteredList.length / PAGE_SIZE));
  const paginatedList = useMemo(() => {
    const start = (currentPage - 1) * PAGE_SIZE;
    return filteredList.slice(start, start + PAGE_SIZE);
  }, [filteredList, currentPage]);

  // ── Stats Summary ──────────────────────────────────────────────
  const stats = useMemo(() => {
    const total = masters.length;
    const active = masters.filter((x) => x.is_active).length;
    const salutations = masters.filter((x) => x.category === 'SALUTATION').length;
    const festivals = masters.filter((x) => x.category === 'FESTIVAL').length;
    const preferences = masters.filter((x) => x.category === 'PREFERENCE').length;
    const vipTiers = masters.filter((x) => x.category === 'VIP_TIER').length;
    const interests = masters.filter((x) => x.category === 'INTEREST').length;
    return { total, active, salutations, festivals, preferences, vipTiers, interests };
  }, [masters]);

  // ── Modal Add / Edit Handlers ──────────────────────────────────
  const handleOpenAddModal = (presetCategory?: string) => {
    setEditingId(null);
    const cat = presetCategory && presetCategory !== 'ALL'
      ? (presetCategory as any)
      : (selectedCategory !== 'ALL' ? (selectedCategory as any) : 'FESTIVAL');
    setFormCategory(cat);
    setFormAlias('');
    setFormName('');
    setFormDescription('');

    // Calc next sort order
    const catItems = masters.filter((m) => m.category === cat);
    setFormSortOrder(catItems.length + 1);
    setFormIsActive(true);
    setIsModalOpen(true);
  };

  const handleOpenEditModal = (item: GRMMasterItem) => {
    setEditingId(item.id);
    setFormCategory(item.category);
    setFormAlias(item.alias);
    setFormName(item.name);
    setFormDescription(item.description || '');
    setFormSortOrder(item.sort_order || 1);
    setFormIsActive(Boolean(item.is_active));
    setIsModalOpen(true);
  };

  const handleSaveMaster = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!formAlias.trim()) {
      notify('Kode alias atribut wajib diisi (misal MR, CT, NONSMC)!', false);
      return;
    }
    if (!formName.trim()) {
      notify('Nama lengkap atribut wajib diisi!', false);
      return;
    }

    setSubmitting(true);
    try {
      const payload = {
        category: formCategory,
        alias: formAlias.trim().toUpperCase(),
        name: formName.trim(),
        description: formDescription.trim() || null,
        sort_order: formSortOrder,
        is_active: formIsActive,
      };

      if (editingId) {
        await api.put(`/hotel-config/grm/${editingId}`, payload);
        notify(`Atribut "${formName}" berhasil diperbarui.`);
      } else {
        await api.post('/hotel-config/grm', payload);
        notify(`Atribut "${formName}" berhasil ditambahkan ke kategori ${formCategory}.`);
      }

      setIsModalOpen(false);
      fetchMasters();
    } catch (err: any) {
      notify('Gagal menyimpan atribut: ' + (err?.message || 'Error server'), false);
    } finally {
      setSubmitting(false);
    }
  };

  const handleDeleteMaster = async (item: GRMMasterItem) => {
    if (!confirm(`Apakah Anda yakin ingin menghapus atribut GRM "${item.name}" (${item.alias})?`)) {
      return;
    }

    try {
      await api.delete(`/hotel-config/grm/${item.id}`);
      notify(`Atribut "${item.name}" berhasil dihapus.`);
      fetchMasters();
    } catch (err: any) {
      notify('Gagal menghapus atribut: ' + (err?.message || 'Error server'), false);
    }
  };

  // ── Reorder Handlers ───────────────────────────────────────────
  const handleOpenReorderModal = (categoryToReorder?: string) => {
    const targetCat = categoryToReorder || (selectedCategory !== 'ALL' ? selectedCategory : 'FESTIVAL');
    setReorderCategory(targetCat);
    const list = masters
      .filter((m) => m.category === targetCat)
      .sort((a, b) => (a.sort_order || 0) - (b.sort_order || 0));
    setReorderedItems(list);
    setIsReorderModalOpen(true);
  };

  const handleChangeReorderCategory = (newCat: string) => {
    setReorderCategory(newCat);
    const list = masters
      .filter((m) => m.category === newCat)
      .sort((a, b) => (a.sort_order || 0) - (b.sort_order || 0));
    setReorderedItems(list);
  };

  const handleMoveOrder = (index: number, direction: 'up' | 'down') => {
    const targetIndex = direction === 'up' ? index - 1 : index + 1;
    if (targetIndex < 0 || targetIndex >= reorderedItems.length) return;

    const copy = [...reorderedItems];
    const temp = copy[index];
    copy[index] = copy[targetIndex];
    copy[targetIndex] = temp;
    setReorderedItems(copy);
  };

  const handleSaveReorder = async () => {
    setSavingReorder(true);
    try {
      const orderedIds = reorderedItems.map((i) => i.id);
      await api.post('/hotel-config/grm/reorder', {
        category: reorderCategory,
        ordered_ids: orderedIds,
      });
      notify(`Urutan prioritas kategori ${reorderCategory} berhasil disimpan!`);
      setIsReorderModalOpen(false);
      fetchMasters();
    } catch (err: any) {
      notify('Gagal menyimpan urutan: ' + (err?.message || 'Error'), false);
    } finally {
      setSavingReorder(false);
    }
  };

  // ── Simulator Handlers ─────────────────────────────────────────
  const handleOpenSimulator = () => {
    setSimulationResult(null);
    setIsSimulatorOpen(true);
  };

  const handleQuickPreset = (presetType: 'vip_board' | 'family_festival' | 'wellness_honeymoon') => {
    if (presetType === 'vip_board') {
      setSimSalutation('PROF');
      setSimFirstName('William');
      setSimLastName('Vanderbilt');
      setSimVIPTier('VVIP');
      setSimFestivals(['NwYr', 'CT']);
      setSimPreferences(['HIGHFLR', 'QUIET', 'KINGBED']);
      setSimInterests(['GOLF', 'CULINARY']);
    } else if (presetType === 'family_festival') {
      setSimSalutation('MR');
      setSimFirstName('Ahmad');
      setSimLastName('Fauzi');
      setSimVIPTier('GLD');
      setSimFestivals(['RN', 'IndDy']);
      setSimPreferences(['ADJOIN', 'NONSMC']);
      setSimInterests(['SPA', 'FITNESS']);
    } else if (presetType === 'wellness_honeymoon') {
      setSimSalutation('MRS');
      setSimFirstName('Jessica');
      setSimLastName('Taylor');
      setSimVIPTier('SLV');
      setSimFestivals(['CT', 'NwYr']);
      setSimPreferences(['FEATHER', 'HIGHFLR', 'NONSMC']);
      setSimInterests(['SPA', 'DIVING', 'CULINARY']);
    }
  };

  const handleToggleMultiItem = (list: string[], setList: (val: string[]) => void, itemAlias: string) => {
    if (list.includes(itemAlias)) {
      setList(list.filter((x) => x !== itemAlias));
    } else {
      setList([...list, itemAlias]);
    }
  };

  const handleRunSimulation = async (e: React.FormEvent) => {
    e.preventDefault();
    setSimulating(true);
    setSimulationResult(null);

    try {
      const payload = {
        salutation_alias: simSalutation,
        first_name: simFirstName.trim(),
        last_name: simLastName.trim(),
        vip_tier_alias: simVIPTier,
        festival_aliases: simFestivals,
        preference_aliases: simPreferences,
        interest_aliases: simInterests,
      };

      const res = await api.post<GuestCRMSimulationResult>('/hotel-config/grm/simulate-guest-profile', payload);
      setSimulationResult(res);
      notify(`Profil CRM untuk ${res.profile.formal_name} berhasil disimulasikan!`);
    } catch (err: any) {
      notify('Gagal simulasi CRM: ' + (err?.message || 'Error server'), false);
    } finally {
      setSimulating(false);
    }
  };

  const getCategoryBadgeColor = (cat: string) => {
    switch (cat) {
      case 'SALUTATION':
        return { bg: 'rgba(37, 99, 236, 0.1)', color: '#2563eb', border: 'rgba(37, 99, 236, 0.3)' };
      case 'FESTIVAL':
        return { bg: 'rgba(217, 119, 6, 0.1)', color: '#d97706', border: 'rgba(217, 119, 6, 0.3)' };
      case 'PREFERENCE':
        return { bg: 'rgba(5, 150, 105, 0.1)', color: '#059669', border: 'rgba(5, 150, 105, 0.3)' };
      case 'VIP_TIER':
        return { bg: 'rgba(124, 58, 237, 0.1)', color: '#7c3aed', border: 'rgba(124, 58, 237, 0.3)' };
      case 'INTEREST':
        return { bg: 'rgba(8, 145, 178, 0.1)', color: '#0891b2', border: 'rgba(8, 145, 178, 0.3)' };
      default:
        return { bg: 'var(--surface-hover)', color: 'var(--text-main)', border: 'var(--border)' };
    }
  };

  return (
    <div className="erp-page">
      {/* 1. Loading & Toast Overlays */}
      <LoadingOverlay loading={loading} text="Memuat modul GRM Master & Guest Profiling Engine..." />
      {toast && (
        <div
          className={`erp-toast ${toast.ok ? 'success' : 'error'}`}
          style={{ position: 'fixed', top: 20, right: 20, zIndex: 99999 }}
        >
          {toast.ok ? <CheckCircle size={15} /> : <AlertCircle size={15} />}
          <span>{toast.msg}</span>
        </div>
      )}

      {/* 2. Pinned Top Bar (Sticky, No Margin Top) */}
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
            <HeartHandshake size={18} color="var(--brand)" />
            <span>GRM Master (Guest Relationship Module)</span>
          </div>
          <div className="erp-topbar-sub">
            Atribut Personalisasi Tamu &middot; Gelar Sapaan &middot; Hari Raya Budaya &middot; Preferensi Kamar &middot; Klasifikasi VIP
          </div>
        </div>

        <div style={{ display: 'flex', alignItems: 'center', gap: 8, flexWrap: 'wrap' }}>
          <button
            type="button"
            className="erp-btn-icon"
            onClick={fetchMasters}
            title="Muat Ulang Data (Refresh)"
            aria-label="Muat Ulang Data"
          >
            <RefreshCw size={15} />
          </button>
          <button
            type="button"
            className="erp-btn-icon"
            onClick={() => handleOpenReorderModal()}
            title="Atur Urutan Prioritas Dropdown"
            aria-label="Urutan Prioritas"
          >
            <ArrowUpDown size={15} />
          </button>
          <button
            type="button"
            className="erp-btn-icon"
            onClick={handleOpenSimulator}
            title="Buka Simulator Profil Tamu & CRM Greeting"
            aria-label="Simulator Profil Tamu & CRM"
            style={{ color: 'var(--brand)' }}
          >
            <Sparkles size={15} />
          </button>
          {canCreate && (
            <button className="erp-btn erp-btn-primary" onClick={() => handleOpenAddModal()}>
              <Plus size={14} /> Tambah Atribut Master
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
            gap: 14,
            marginBottom: 16,
          }}
        >
          {/* Card 1: Total Master Atribut */}
          <div className="erp-card" style={{ padding: '14px 18px', borderLeft: '4px solid var(--brand)' }}>
            <div style={{ fontSize: 11, fontWeight: 700, color: 'var(--text-sub)', textTransform: 'uppercase' }}>
              Total Atribut Terdaftar
            </div>
            <div style={{ fontSize: 24, fontWeight: 800, color: 'var(--text-main)', marginTop: 6 }}>
              {stats.total} Atribut
            </div>
            <div style={{ fontSize: 11, color: 'var(--brand)', marginTop: 4, fontWeight: 600 }}>
              {stats.active} Aktif &middot; {stats.total - stats.active} Nonaktif
            </div>
          </div>

          {/* Card 2: Salutations */}
          <div className="erp-card" style={{ padding: '14px 18px', borderLeft: '4px solid #2563eb' }}>
            <div style={{ fontSize: 11, fontWeight: 700, color: 'var(--text-sub)', textTransform: 'uppercase' }}>
              Gelar & Sapaan Resmi
            </div>
            <div style={{ fontSize: 24, fontWeight: 800, color: '#2563eb', marginTop: 6 }}>
              {stats.salutations} Gelar
            </div>
            <div style={{ fontSize: 11, color: 'var(--text-sub)', marginTop: 4 }}>
              Mr., Mrs., Ms., Dr., Prof., Drs.
            </div>
          </div>

          {/* Card 3: Festivals */}
          <div className="erp-card" style={{ padding: '14px 18px', borderLeft: '4px solid #d97706' }}>
            <div style={{ fontSize: 11, fontWeight: 700, color: 'var(--text-sub)', textTransform: 'uppercase' }}>
              Perayaan & Festival Budaya
            </div>
            <div style={{ fontSize: 24, fontWeight: 800, color: '#d97706', marginTop: 6 }}>
              {stats.festivals} Hari Raya
            </div>
            <div style={{ fontSize: 11, color: 'var(--text-sub)', marginTop: 4 }}>
              Pemicu kampanye ucapan & promo musiman
            </div>
          </div>

          {/* Card 4: Preferences & VIP Tiers */}
          <div className="erp-card" style={{ padding: '14px 18px', borderLeft: '4px solid #7c3aed' }}>
            <div style={{ fontSize: 11, fontWeight: 700, color: 'var(--text-sub)', textTransform: 'uppercase' }}>
              Preferensi & VIP Tiers
            </div>
            <div style={{ fontSize: 24, fontWeight: 800, color: '#7c3aed', marginTop: 6 }}>
              {stats.preferences + stats.vipTiers} Konfigurasi
            </div>
            <div style={{ fontSize: 11, color: 'var(--text-sub)', marginTop: 4 }}>
              {stats.preferences} Preferensi Kamar &middot; {stats.vipTiers} VIP Tiers
            </div>
          </div>
        </div>

        {/* B. Category Switcher Pills Toolbar (Single Row with Slider) */}
        <div
          className="erp-card"
          style={{
            padding: '10px 14px',
            marginBottom: 16,
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'space-between',
            gap: 12,
            flexWrap: 'nowrap',
          }}
        >
          {/* Category Tabs Horizontal Slider (1 Baris Saja) */}
          <div
            style={{
              display: 'flex',
              alignItems: 'center',
              gap: 4,
              flex: 1,
              minWidth: 0,
              position: 'relative',
            }}
          >
            <button
              type="button"
              className="erp-btn-icon"
              onClick={() => handleScrollTabs('left')}
              style={{
                width: 28,
                height: 28,
                flexShrink: 0,
                borderRadius: '50%',
                padding: 0,
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                border: '1px solid var(--border)',
                background: 'var(--surface)',
              }}
              title="Geser Tab ke Kiri"
              aria-label="Geser Tab ke Kiri"
            >
              <ChevronLeft size={15} />
            </button>

            <div
              ref={tabsRef}
              className="erp-tabs-slider"
              style={{
                display: 'flex',
                alignItems: 'center',
                gap: 6,
                overflowX: 'auto',
                scrollbarWidth: 'none',
                msOverflowStyle: 'none',
                whiteSpace: 'nowrap',
                flex: 1,
                minWidth: 0,
                scrollBehavior: 'smooth',
                padding: '2px 0',
              }}
            >
              {CATEGORIES_CONFIG.map((cat) => {
                const IconComp = cat.icon;
                const isSelected = selectedCategory === cat.key;
                const count = cat.key === 'ALL'
                  ? stats.total
                  : masters.filter((m) => m.category === cat.key).length;

                return (
                  <button
                    key={cat.key}
                    type="button"
                    onClick={() => setSelectedCategory(cat.key)}
                    style={{
                      display: 'inline-flex',
                      alignItems: 'center',
                      gap: 6,
                      padding: '6px 14px',
                      borderRadius: 20,
                      fontSize: 12,
                      fontWeight: 600,
                      cursor: 'pointer',
                      flexShrink: 0,
                      whiteSpace: 'nowrap',
                      background: isSelected ? cat.color : 'transparent',
                      color: isSelected ? '#ffffff' : 'var(--text-main)',
                      border: isSelected ? `1px solid ${cat.color}` : '1px solid var(--border)',
                      transition: 'all 0.15s ease',
                    }}
                  >
                    <IconComp size={13} />
                    <span>{cat.label}</span>
                    <span
                      style={{
                        fontSize: 10,
                        fontWeight: 700,
                        background: isSelected ? 'rgba(255,255,255,0.25)' : 'var(--surface-hover)',
                        color: isSelected ? '#ffffff' : 'var(--text-sub)',
                        padding: '1px 6px',
                        borderRadius: 10,
                      }}
                    >
                      {count}
                    </span>
                  </button>
                );
              })}
            </div>

            <button
              type="button"
              className="erp-btn-icon"
              onClick={() => handleScrollTabs('right')}
              style={{
                width: 28,
                height: 28,
                flexShrink: 0,
                borderRadius: '50%',
                padding: 0,
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                border: '1px solid var(--border)',
                background: 'var(--surface)',
              }}
              title="Geser Tab ke Kanan"
              aria-label="Geser Tab ke Kanan"
            >
              <ChevronRight size={15} />
            </button>
          </div>

          {/* Search Box & Inactive Toggle */}
          <div style={{ display: 'flex', alignItems: 'center', gap: 10, flexShrink: 0 }}>
            <label
              style={{
                display: 'flex',
                alignItems: 'center',
                gap: 6,
                fontSize: 12,
                cursor: 'pointer',
                color: 'var(--text-sub)',
                whiteSpace: 'nowrap',
              }}
            >
              <input
                type="checkbox"
                checked={includeInactive}
                onChange={(e) => setIncludeInactive(e.target.checked)}
                style={{ width: 14, height: 14, cursor: 'pointer' }}
              />
              <span>Tampilkan Nonaktif</span>
            </label>

            <div style={{ position: 'relative', width: 220 }}>
              <Search
                size={14}
                style={{ position: 'absolute', left: 10, top: '50%', transform: 'translateY(-50%)', color: 'var(--text-sub)' }}
              />
              <input
                type="text"
                className="erp-input"
                placeholder="Cari alias, nama atribut..."
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                style={{ paddingLeft: 30, width: '100%', height: 32, fontSize: 12 }}
              />
              {search && (
                <button
                  type="button"
                  onClick={() => setSearch('')}
                  style={{
                    position: 'absolute',
                    right: 8,
                    top: '50%',
                    transform: 'translateY(-50%)',
                    background: 'none',
                    border: 'none',
                    cursor: 'pointer',
                    color: 'var(--text-sub)',
                  }}
                >
                  <X size={12} />
                </button>
              )}
            </div>
          </div>
        </div>

        {/* C. Master Table */}
        <div className="erp-card" style={{ padding: 0, overflow: 'hidden' }}>
          <div style={{ overflowX: 'auto' }}>
            <table className="erp-table">
              <thead style={{ position: 'sticky', top: 0, zIndex: 10, background: 'var(--surface)' }}>
                <tr>
                  <th style={{ width: 80, textAlign: 'center' }}>Urutan</th>
                  <th style={{ width: 180 }}>Kategori Master</th>
                  <th style={{ width: 110 }}>Kode Alias</th>
                  <th style={{ minWidth: 220 }}>Nama Lengkap Atribut</th>
                  <th style={{ minWidth: 260 }}>Deskripsi / Peruntukan</th>
                  <th style={{ width: 100, textAlign: 'center' }}>Status</th>
                  <th style={{ width: 100, textAlign: 'center' }}>Aksi</th>
                </tr>
              </thead>
              <tbody>
                {filteredList.length === 0 ? (
                  <tr>
                    <td colSpan={7} style={{ textAlign: 'center', padding: '40px 16px', color: 'var(--text-sub)' }}>
                      <HeartHandshake size={32} style={{ opacity: 0.3, marginBottom: 8 }} />
                      <div style={{ fontSize: 14, fontWeight: 600 }}>Tidak ada master GRM yang cocok.</div>
                      <div style={{ fontSize: 12, marginTop: 4 }}>
                        {search ? 'Coba ubah kata kunci pencarian.' : 'Silakan tambahkan atribut master baru.'}
                      </div>
                    </td>
                  </tr>
                ) : (
                  paginatedList.map((item) => {
                    const badgeStyle = getCategoryBadgeColor(item.category);
                    return (
                      <tr key={item.id}>
                        {/* Sort Order */}
                        <td style={{ textAlign: 'center' }}>
                          <span
                            style={{
                              display: 'inline-block',
                              background: 'var(--surface-hover)',
                              border: '1px solid var(--border)',
                              color: 'var(--text-main)',
                              fontWeight: 700,
                              fontSize: 12,
                              padding: '2px 8px',
                              borderRadius: 6,
                            }}
                          >
                            #{item.sort_order}
                          </span>
                        </td>

                        {/* Category */}
                        <td>
                          <span
                            style={{
                              display: 'inline-block',
                              fontSize: 11,
                              fontWeight: 700,
                              padding: '3px 8px',
                              borderRadius: 12,
                              background: badgeStyle.bg,
                              color: badgeStyle.color,
                              border: `1px solid ${badgeStyle.border}`,
                            }}
                          >
                            {item.category}
                          </span>
                        </td>

                        {/* Alias */}
                        <td>
                          <span
                            style={{
                              fontFamily: 'monospace',
                              fontWeight: 800,
                              fontSize: 12,
                              padding: '3px 8px',
                              background: 'rgba(59, 130, 246, 0.1)',
                              color: '#2563eb',
                              borderRadius: 4,
                              border: '1px solid rgba(59, 130, 246, 0.25)',
                            }}
                          >
                            {item.alias}
                          </span>
                        </td>

                        {/* Name */}
                        <td>
                          <div style={{ fontWeight: 700, color: 'var(--text-main)', fontSize: 13 }}>
                            {item.name}
                          </div>
                        </td>

                        {/* Description */}
                        <td>
                          <div style={{ fontSize: 12, color: 'var(--text-sub)', lineHeight: 1.4 }}>
                            {item.description || '-'}
                          </div>
                        </td>

                        {/* Status */}
                        <td style={{ textAlign: 'center' }}>
                          <span
                            className={`chip ${item.is_active ? 'active' : ''}`}
                            style={{
                              fontSize: 11,
                              padding: '2px 8px',
                              background: item.is_active ? 'rgba(16, 185, 129, 0.15)' : 'rgba(239, 68, 68, 0.12)',
                              color: item.is_active ? '#059669' : '#dc2626',
                              border: 'none',
                            }}
                          >
                            {item.is_active ? 'Aktif' : 'Nonaktif'}
                          </span>
                        </td>

                        {/* Actions */}
                        <td style={{ textAlign: 'center' }}>
                          <div style={{ display: 'inline-flex', alignItems: 'center', justifyContent: 'center', gap: 4 }}>
                            <button
                              className="erp-btn"
                              style={{ width: 26, height: 26, padding: 0, display: 'inline-flex', alignItems: 'center', justifyContent: 'center' }}
                              onClick={() => {
                                handleOpenSimulator();
                                if (item.category === 'SALUTATION') setSimSalutation(item.alias);
                                if (item.category === 'VIP_TIER') setSimVIPTier(item.alias);
                                if (item.category === 'FESTIVAL' && !simFestivals.includes(item.alias)) {
                                  setSimFestivals([...simFestivals, item.alias]);
                                }
                                if (item.category === 'PREFERENCE' && !simPreferences.includes(item.alias)) {
                                  setSimPreferences([...simPreferences, item.alias]);
                                }
                              }}
                              title="Uji coba dalam simulasi profil CRM"
                            >
                              <Eye size={12} color="var(--brand)" />
                            </button>
                            {canUpdate && (
                              <button
                                className="erp-btn"
                                style={{ width: 26, height: 26, padding: 0, display: 'inline-flex', alignItems: 'center', justifyContent: 'center' }}
                                onClick={() => handleOpenEditModal(item)}
                                title="Edit Atribut"
                              >
                                <Edit2 size={12} />
                              </button>
                            )}
                            {canDelete && (
                              <button
                                className="erp-btn erp-btn-danger"
                                style={{ width: 26, height: 26, padding: 0, display: 'inline-flex', alignItems: 'center', justifyContent: 'center' }}
                                onClick={() => handleDeleteMaster(item)}
                                title="Hapus Atribut"
                              >
                                <Trash2 size={12} />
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
          </div>

          {/* Pagination Controls */}
          {filteredList.length > 0 && (
            <div
              style={{
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'space-between',
                padding: '10px 16px',
                borderTop: '1px solid var(--border)',
                background: 'var(--surface)',
                fontSize: 12,
                color: 'var(--text-sub)',
                flexWrap: 'wrap',
                gap: 10,
              }}
            >
              <div>
                Menampilkan <strong>{(currentPage - 1) * PAGE_SIZE + 1}</strong> &ndash;{' '}
                <strong>{Math.min(currentPage * PAGE_SIZE, filteredList.length)}</strong> dari{' '}
                <strong>{filteredList.length}</strong> data ({PAGE_SIZE} per halaman)
              </div>
              <div style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
                <button
                  type="button"
                  className="erp-btn"
                  disabled={currentPage <= 1}
                  onClick={() => setCurrentPage(1)}
                  style={{ padding: '3px 8px', fontSize: 11, height: 26 }}
                  title="Halaman Pertama"
                >
                  &laquo; Awal
                </button>
                <button
                  type="button"
                  className="erp-btn"
                  disabled={currentPage <= 1}
                  onClick={() => setCurrentPage((p) => Math.max(1, p - 1))}
                  style={{ padding: '3px 8px', fontSize: 11, height: 26 }}
                  title="Halaman Sebelumnya"
                >
                  <ChevronLeft size={13} /> Prev
                </button>
                <span style={{ padding: '0 6px', fontWeight: 700, color: 'var(--text-main)', fontSize: 11 }}>
                  Halaman {currentPage} / {totalPages}
                </span>
                <button
                  type="button"
                  className="erp-btn"
                  disabled={currentPage >= totalPages}
                  onClick={() => setCurrentPage((p) => Math.min(totalPages, p + 1))}
                  style={{ padding: '3px 8px', fontSize: 11, height: 26 }}
                  title="Halaman Berikutnya"
                >
                  Next <ChevronRight size={13} />
                </button>
                <button
                  type="button"
                  className="erp-btn"
                  disabled={currentPage >= totalPages}
                  onClick={() => setCurrentPage(totalPages)}
                  style={{ padding: '3px 8px', fontSize: 11, height: 26 }}
                  title="Halaman Terakhir"
                >
                  Akhir &raquo;
                </button>
              </div>
            </div>
          )}
        </div>
      </main>

      {/* ── Sticky Footer (Zero Bottom Margin Flush) ───────────── */}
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
            Total: <strong style={{ color: 'var(--text-main)', fontWeight: 700 }}>{stats.total}</strong> Atribut
          </span>
          <span style={{ color: 'var(--border)' }}>·</span>
          <span>
            Aktif: <strong style={{ color: '#10b981', fontWeight: 700 }}>{stats.active}</strong>
          </span>
          <span style={{ color: 'var(--border)' }}>·</span>
          <span>
            Salutations: <strong style={{ color: '#2563eb', fontWeight: 700 }}>{stats.salutations}</strong>
          </span>
          <span style={{ color: 'var(--border)' }}>·</span>
          <span>
            Festivals: <strong style={{ color: '#d97706', fontWeight: 700 }}>{stats.festivals}</strong>
          </span>
          <span style={{ color: 'var(--border)' }}>·</span>
          <span>
            Preferences: <strong style={{ color: '#059669', fontWeight: 700 }}>{stats.preferences}</strong>
          </span>
          <span style={{ color: 'var(--border)' }}>·</span>
          <span>
            VIP Tiers: <strong style={{ color: '#7c3aed', fontWeight: 700 }}>{stats.vipTiers}</strong>
          </span>
          <span style={{ color: 'var(--border)' }}>·</span>
          <span>
            Interests: <strong style={{ color: '#0891b2', fontWeight: 700 }}>{stats.interests}</strong>
          </span>
        </div>
        <div style={{ display: 'flex', alignItems: 'center', gap: 6, fontSize: 11, color: 'var(--text-sub)' }}>
          <HeartHandshake size={13} color="var(--brand)" />
          <span>GRM Master &amp; Guest Profiling Engine</span>
        </div>
      </footer>

      {/* ═══════════════════════════════════════════════════════════ */}
      {/* 4. MODAL: ADD / EDIT GRM MASTER ITEM                        */}
      {/* ═══════════════════════════════════════════════════════════ */}
      {mounted && isModalOpen && typeof document !== 'undefined' && createPortal(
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
          onClick={() => setIsModalOpen(false)}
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
                <HeartHandshake size={18} color="var(--brand)" />
                <span style={{ fontSize: 16, fontWeight: 700, color: 'var(--text-main)' }}>
                  {editingId ? 'Edit Atribut Master GRM' : 'Tambah Atribut Master GRM'}
                </span>
              </div>
              <button
                type="button"
                className="erp-btn"
                onClick={() => setIsModalOpen(false)}
                style={{ padding: '4px 8px', height: 28, width: 28, display: 'flex', alignItems: 'center', justifyContent: 'center' }}
              >
                <X size={15} />
              </button>
            </div>

            <form onSubmit={handleSaveMaster} style={{ display: 'flex', flexDirection: 'column', flex: 1, minHeight: 0, overflow: 'hidden' }}>
              <div className="erp-modal-body" style={{ padding: '20px', overflowY: 'auto', flex: 1, display: 'flex', flexDirection: 'column', gap: 12 }}>
                {/* Category Dropdown */}
                <div className="erp-field">
                  <label className="erp-label" style={{ fontSize: 12, fontWeight: 600 }}>
                    Kategori Atribut Master <span style={{ color: '#ef4444' }}>*</span>
                  </label>
                  <select
                    className="erp-select"
                    value={formCategory}
                    onChange={(e) => setFormCategory(e.target.value as any)}
                    style={{ fontWeight: 600 }}
                  >
                    <option value="SALUTATION">SALUTATION (Gelar & Sapaan Kehormatan)</option>
                    <option value="FESTIVAL">FESTIVAL (Hari Raya & Perayaan Budaya)</option>
                    <option value="PREFERENCE">PREFERENCE (Preferensi Kamar & Layanan)</option>
                    <option value="VIP_TIER">VIP_TIER (Klasifikasi Loyalitas / VIP)</option>
                    <option value="INTEREST">INTEREST (Minat Khusus & Hobi Tamu)</option>
                  </select>
                </div>

                {/* Row: Alias & Sort Order */}
                <div
                  className="erp-form-row"
                  style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 12 }}
                >
                  <div className="erp-field">
                    <label className="erp-label" style={{ fontSize: 12, fontWeight: 600 }}>
                      Kode Alias <span style={{ color: '#ef4444' }}>*</span>
                    </label>
                    <input
                      type="text"
                      className="erp-input"
                      placeholder="Contoh: CT, RN, MR, VVIP"
                      maxLength={20}
                      value={formAlias}
                      onChange={(e) => setFormAlias(e.target.value.toUpperCase())}
                      required
                      style={{ textTransform: 'uppercase', fontFamily: 'monospace', fontWeight: 700 }}
                    />
                    <span style={{ fontSize: 10, color: 'var(--text-sub)', marginTop: 2 }}>Kode unik per kategori</span>
                  </div>

                  <div className="erp-field">
                    <label className="erp-label" style={{ fontSize: 12, fontWeight: 600 }}>
                      Prioritas Urutan (Sort Order)
                    </label>
                    <div style={{ marginTop: 2 }}>
                      <StepperInput value={formSortOrder} onChange={setFormSortOrder} min={1} max={99} />
                    </div>
                    <span style={{ fontSize: 10, color: 'var(--text-sub)', marginTop: 2 }}>Nilai lebih kecil tampil lebih atas</span>
                  </div>
                </div>

                {/* Name */}
                <div className="erp-field">
                  <label className="erp-label" style={{ fontSize: 12, fontWeight: 600 }}>
                    Nama Lengkap Atribut <span style={{ color: '#ef4444' }}>*</span>
                  </label>
                  <input
                    type="text"
                    className="erp-input"
                    placeholder="Contoh: Christmas, Non-Smoking Room, Doctor"
                    value={formName}
                    onChange={(e) => setFormName(e.target.value)}
                    required
                  />
                </div>

                {/* Description */}
                <div className="erp-field">
                  <label className="erp-label" style={{ fontSize: 12, fontWeight: 600 }}>
                    Deskripsi & Peruntukan
                  </label>
                  <textarea
                    className="erp-input"
                    rows={2}
                    placeholder="Keterangan peruntukan atau penjelasan atribut..."
                    value={formDescription}
                    onChange={(e) => setFormDescription(e.target.value)}
                    style={{ resize: 'vertical', fontSize: 13 }}
                  />
                </div>

                {/* Status Toggle */}
                <div>
                  <label
                    style={{
                      display: 'flex',
                      alignItems: 'center',
                      gap: 8,
                      cursor: 'pointer',
                      fontSize: 13,
                      color: 'var(--text-main)',
                    }}
                  >
                    <input
                      type="checkbox"
                      checked={formIsActive}
                      onChange={(e) => setFormIsActive(e.target.checked)}
                      style={{ width: 16, height: 16, cursor: 'pointer' }}
                    />
                    <span style={{ fontWeight: 600 }}>Atribut Aktif (Tampil pada Pilihan Profil Tamu)</span>
                  </label>
                </div>
              </div>

              {/* Buttons */}
              <div
                className="erp-modal-footer"
                style={{
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'flex-end',
                  gap: 8,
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
                  <Save size={14} /> {submitting ? 'Menyimpan...' : 'Simpan Atribut'}
                </button>
              </div>
            </form>
          </div>
        </div>,
        document.body
      )}

      {/* ═══════════════════════════════════════════════════════════ */}
      {/* 5. MODAL: REORDER SORT ORDER PER CATEGORY                   */}
      {/* ═══════════════════════════════════════════════════════════ */}
      {mounted && isReorderModalOpen && typeof document !== 'undefined' && createPortal(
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
          onClick={() => setIsReorderModalOpen(false)}
        >
          <div
            className="erp-modal"
            style={{
              maxWidth: 520,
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
                <ArrowUpDown size={18} color="var(--brand)" />
                <span style={{ fontSize: 16, fontWeight: 700, color: 'var(--text-main)' }}>
                  Atur Urutan Prioritas Dropdown
                </span>
              </div>
              <button
                type="button"
                className="erp-btn"
                onClick={() => setIsReorderModalOpen(false)}
                style={{ padding: '4px 8px', height: 28, width: 28, display: 'flex', alignItems: 'center', justifyContent: 'center' }}
              >
                <X size={15} />
              </button>
            </div>

            <div
              className="erp-modal-body"
              style={{ padding: '20px', overflowY: 'auto', flex: 1, display: 'flex', flexDirection: 'column', gap: 12 }}
            >
              {/* Category Selector inside reorder modal */}
              <div className="erp-field">
                <label className="erp-label" style={{ fontSize: 11, fontWeight: 700 }}>
                  Pilih Kategori untuk Diurutkan:
                </label>
                <select
                  className="erp-select"
                  value={reorderCategory}
                  onChange={(e) => handleChangeReorderCategory(e.target.value)}
                  style={{ fontWeight: 600 }}
                >
                  <option value="SALUTATION">SALUTATION (Gelar & Sapaan)</option>
                  <option value="FESTIVAL">FESTIVAL (Hari Raya & Budaya)</option>
                  <option value="PREFERENCE">PREFERENCE (Preferensi Kamar)</option>
                  <option value="VIP_TIER">VIP_TIER (Klasifikasi Loyalitas)</option>
                  <option value="INTEREST">INTEREST (Minat Khusus)</option>
                </select>
              </div>

              <div style={{ display: 'flex', flexDirection: 'column', gap: 6, maxHeight: 340, overflowY: 'auto' }}>
                {reorderedItems.length === 0 ? (
                  <div style={{ textAlign: 'center', padding: 20, color: 'var(--text-sub)', fontSize: 12 }}>
                    Tidak ada atribut dalam kategori ini.
                  </div>
                ) : (
                  reorderedItems.map((item, idx) => (
                    <div
                      key={item.id}
                      style={{
                        display: 'flex',
                        alignItems: 'center',
                        justifyContent: 'space-between',
                        padding: '8px 12px',
                        borderRadius: 6,
                        background: 'var(--surface-hover)',
                        border: '1px solid var(--border)',
                      }}
                    >
                      <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
                        <span
                          style={{
                            width: 24,
                            height: 24,
                            borderRadius: '50%',
                            background: 'var(--surface)',
                            border: '1px solid var(--border)',
                            display: 'flex',
                            alignItems: 'center',
                            justifyContent: 'center',
                            fontSize: 11,
                            fontWeight: 700,
                            color: 'var(--text-main)',
                          }}
                        >
                          {idx + 1}
                        </span>
                        <div>
                          <span
                            style={{
                              fontFamily: 'monospace',
                              fontWeight: 700,
                              fontSize: 11,
                              color: '#2563eb',
                              marginRight: 6,
                            }}
                          >
                            [{item.alias}]
                          </span>
                          <span style={{ fontSize: 13, fontWeight: 600, color: 'var(--text-main)' }}>{item.name}</span>
                        </div>
                      </div>

                      <div style={{ display: 'flex', gap: 4 }}>
                        <button
                          type="button"
                          className="erp-btn"
                          disabled={idx === 0}
                          onClick={() => handleMoveOrder(idx, 'up')}
                          style={{ padding: '4px 6px' }}
                          title="Geser ke atas"
                        >
                          <ArrowUp size={12} />
                        </button>
                        <button
                          type="button"
                          className="erp-btn"
                          disabled={idx === reorderedItems.length - 1}
                          onClick={() => handleMoveOrder(idx, 'down')}
                          style={{ padding: '4px 6px' }}
                          title="Geser ke bawah"
                        >
                          <ArrowDown size={12} />
                        </button>
                      </div>
                    </div>
                  ))
                )}
              </div>
            </div>

            <div
              className="erp-modal-footer"
              style={{
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'flex-end',
                gap: 8,
                padding: '14px 20px',
                borderTop: '1px solid var(--border)',
                background: 'var(--surface)',
                flexShrink: 0,
              }}
            >
              <button type="button" className="erp-btn" onClick={() => setIsReorderModalOpen(false)}>
                Batal
              </button>
              <button
                type="button"
                className="erp-btn erp-btn-primary"
                onClick={handleSaveReorder}
                disabled={savingReorder || reorderedItems.length === 0}
              >
                <Save size={14} /> {savingReorder ? 'Menyimpan...' : 'Simpan Urutan'}
              </button>
            </div>
          </div>
        </div>,
        document.body
      )}

      {/* ═══════════════════════════════════════════════════════════ */}
      {/* 6. DRAWER: GUEST PROFILING & CRM GREETING SIMULATOR         */}
      {/* ═══════════════════════════════════════════════════════════ */}
      {mounted && isSimulatorOpen && typeof document !== 'undefined' && createPortal(
        <div
          className="erp-drawer-overlay"
          style={{
            position: 'fixed',
            inset: 0,
            zIndex: 99999,
            display: 'flex',
            justifyContent: 'flex-end',
            backgroundColor: 'rgba(15, 23, 42, 0.65)',
            backdropFilter: 'blur(4px)',
            WebkitBackdropFilter: 'blur(4px)',
          }}
          onClick={() => setIsSimulatorOpen(false)}
        >
          <div
            className="erp-drawer"
            style={{
              width: 580,
              maxWidth: '95%',
              height: '100%',
              zIndex: 100000,
              position: 'relative',
              display: 'flex',
              flexDirection: 'column',
              background: 'var(--surface)',
              boxShadow: '-10px 0 25px rgba(0, 0, 0, 0.25)',
              overflow: 'hidden',
            }}
            onClick={(e) => e.stopPropagation()}
          >
            {/* Header */}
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
                <Sparkles size={20} color="var(--brand)" />
                <div>
                  <div style={{ fontSize: 16, fontWeight: 700, color: 'var(--text-main)' }}>
                    Simulator Profil Tamu & CRM Greeting
                  </div>
                  <div style={{ fontSize: 11, color: 'var(--text-sub)' }}>
                    Pengayaan Data Profil & Otomatisasi Sapaan Front Desk
                  </div>
                </div>
              </div>
              <button
                type="button"
                className="erp-btn"
                onClick={() => setIsSimulatorOpen(false)}
                style={{ padding: '4px 8px', height: 28, width: 28, display: 'flex', alignItems: 'center', justifyContent: 'center' }}
              >
                <X size={16} />
              </button>
            </div>

            <div className="erp-drawer-body" style={{ padding: '20px', overflowY: 'auto', flex: 1 }}>
              {/* Quick Preset Buttons */}
              <div
                style={{
                  padding: 10,
                  background: 'var(--surface-hover)',
                  borderRadius: 8,
                  border: '1px solid var(--border)',
                }}
              >
                <div style={{ fontSize: 11, fontWeight: 700, color: 'var(--text-sub)', marginBottom: 6 }}>
                  Pilih Skenario Cepat Profil Tamu:
                </div>
                <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(140px, 1fr))', gap: 6 }}>
                  <button
                    type="button"
                    className="erp-btn"
                    style={{ fontSize: 11, padding: '5px 8px' }}
                    onClick={() => handleQuickPreset('vip_board')}
                  >
                    👔 Executive VVIP Board
                  </button>
                  <button
                    type="button"
                    className="erp-btn"
                    style={{ fontSize: 11, padding: '5px 8px' }}
                    onClick={() => handleQuickPreset('family_festival')}
                  >
                    👨‍👩‍👧 Keluarga Hari Raya
                  </button>
                  <button
                    type="button"
                    className="erp-btn"
                    style={{ fontSize: 11, padding: '5px 8px' }}
                    onClick={() => handleQuickPreset('wellness_honeymoon')}
                  >
                    ✨ Pasangan Wellness
                  </button>
                </div>
              </div>

              {/* Simulation Form */}
              <form onSubmit={handleRunSimulation} style={{ marginTop: 14 }}>
                {/* Row: Salutation, First Name, Last Name */}
                <div style={{ display: 'grid', gridTemplateColumns: '1fr 2fr 2fr', gap: 8 }}>
                  <div className="erp-field">
                    <label className="erp-label" style={{ fontSize: 11, fontWeight: 700 }}>
                      Sapaan
                    </label>
                    <select
                      className="erp-select"
                      value={simSalutation}
                      onChange={(e) => setSimSalutation(e.target.value)}
                      style={{ fontSize: 12, fontWeight: 700 }}
                    >
                      {masters
                        .filter((m) => m.category === 'SALUTATION' && m.is_active)
                        .map((m) => (
                          <option key={m.id} value={m.alias}>
                            {m.name}
                          </option>
                        ))}
                    </select>
                  </div>

                  <div className="erp-field">
                    <label className="erp-label" style={{ fontSize: 11, fontWeight: 700 }}>
                      Nama Depan <span style={{ color: '#ef4444' }}>*</span>
                    </label>
                    <input
                      type="text"
                      className="erp-input"
                      value={simFirstName}
                      onChange={(e) => setSimFirstName(e.target.value)}
                      required
                      style={{ fontSize: 12 }}
                    />
                  </div>

                  <div className="erp-field">
                    <label className="erp-label" style={{ fontSize: 11, fontWeight: 700 }}>
                      Nama Belakang
                    </label>
                    <input
                      type="text"
                      className="erp-input"
                      value={simLastName}
                      onChange={(e) => setSimLastName(e.target.value)}
                      style={{ fontSize: 12 }}
                    />
                  </div>
                </div>

                {/* VIP Tier Selector */}
                <div className="erp-field" style={{ marginTop: 10 }}>
                  <label className="erp-label" style={{ fontSize: 11, fontWeight: 700 }}>
                    Klasifikasi Tingkat VIP (Loyalty Tier)
                  </label>
                  <select
                    className="erp-select"
                    value={simVIPTier}
                    onChange={(e) => setSimVIPTier(e.target.value)}
                    style={{ fontSize: 12, fontWeight: 700 }}
                  >
                    {masters
                      .filter((m) => m.category === 'VIP_TIER' && m.is_active)
                      .map((m) => (
                        <option key={m.id} value={m.alias}>
                          [{m.alias}] {m.name}
                        </option>
                      ))}
                  </select>
                </div>

                {/* Multi-Select: Festivals Celebrated */}
                <div style={{ marginTop: 12 }}>
                  <div style={{ fontSize: 11, fontWeight: 700, color: 'var(--text-main)', marginBottom: 4 }}>
                    Perayaan / Hari Raya Tamu (Festival Dispatcher):
                  </div>
                  <div style={{ display: 'flex', flexWrap: 'wrap', gap: 6 }}>
                    {masters
                      .filter((m) => m.category === 'FESTIVAL' && m.is_active)
                      .map((m) => {
                        const isChecked = simFestivals.includes(m.alias);
                        return (
                          <button
                            key={m.id}
                            type="button"
                            onClick={() => handleToggleMultiItem(simFestivals, setSimFestivals, m.alias)}
                            style={{
                              fontSize: 11,
                              padding: '4px 10px',
                              borderRadius: 16,
                              cursor: 'pointer',
                              border: isChecked ? '1px solid #d97706' : '1px solid var(--border)',
                              background: isChecked ? 'rgba(217, 119, 6, 0.15)' : 'var(--surface-hover)',
                              color: isChecked ? '#d97706' : 'var(--text-main)',
                              fontWeight: isChecked ? 700 : 500,
                            }}
                          >
                            {isChecked ? '✓ ' : ''}{m.name}
                          </button>
                        );
                      })}
                  </div>
                </div>

                {/* Multi-Select: Room Preferences */}
                <div style={{ marginTop: 12 }}>
                  <div style={{ fontSize: 11, fontWeight: 700, color: 'var(--text-main)', marginBottom: 4 }}>
                    Preferensi Kamar & Layanan Khusus:
                  </div>
                  <div style={{ display: 'flex', flexWrap: 'wrap', gap: 6 }}>
                    {masters
                      .filter((m) => m.category === 'PREFERENCE' && m.is_active)
                      .map((m) => {
                        const isChecked = simPreferences.includes(m.alias);
                        return (
                          <button
                            key={m.id}
                            type="button"
                            onClick={() => handleToggleMultiItem(simPreferences, setSimPreferences, m.alias)}
                            style={{
                              fontSize: 11,
                              padding: '4px 10px',
                              borderRadius: 16,
                              cursor: 'pointer',
                              border: isChecked ? '1px solid #059669' : '1px solid var(--border)',
                              background: isChecked ? 'rgba(5, 150, 105, 0.15)' : 'var(--surface-hover)',
                              color: isChecked ? '#059669' : 'var(--text-main)',
                              fontWeight: isChecked ? 700 : 500,
                            }}
                          >
                            {isChecked ? '✓ ' : ''}{m.name}
                          </button>
                        );
                      })}
                  </div>
                </div>

                {/* Multi-Select: Interests */}
                <div style={{ marginTop: 12 }}>
                  <div style={{ fontSize: 11, fontWeight: 700, color: 'var(--text-main)', marginBottom: 4 }}>
                    Minat Khusus / Hobi:
                  </div>
                  <div style={{ display: 'flex', flexWrap: 'wrap', gap: 6 }}>
                    {masters
                      .filter((m) => m.category === 'INTEREST' && m.is_active)
                      .map((m) => {
                        const isChecked = simInterests.includes(m.alias);
                        return (
                          <button
                            key={m.id}
                            type="button"
                            onClick={() => handleToggleMultiItem(simInterests, setSimInterests, m.alias)}
                            style={{
                              fontSize: 11,
                              padding: '4px 10px',
                              borderRadius: 16,
                              cursor: 'pointer',
                              border: isChecked ? '1px solid #0891b2' : '1px solid var(--border)',
                              background: isChecked ? 'rgba(8, 145, 178, 0.15)' : 'var(--surface-hover)',
                              color: isChecked ? '#0891b2' : 'var(--text-main)',
                              fontWeight: isChecked ? 700 : 500,
                            }}
                          >
                            {isChecked ? '✓ ' : ''}{m.name}
                          </button>
                        );
                      })}
                  </div>
                </div>

                {/* Submit Button */}
                <button
                  type="submit"
                  className="erp-btn erp-btn-primary"
                  style={{ width: '100%', marginTop: 16, height: 38, justifyContent: 'center' }}
                  disabled={simulating}
                >
                  <Sparkles size={16} /> {simulating ? 'Memproses Profil CRM...' : 'Simulasikan Profil Tamu & Kartu CRM'}
                </button>
              </form>

              {/* Simulation Results Output */}
              {simulationResult && (
                <div style={{ marginTop: 18, borderTop: '1px solid var(--border)', paddingTop: 14 }}>
                  <div style={{ fontSize: 12, fontWeight: 700, color: 'var(--text-sub)', textTransform: 'uppercase' }}>
                    Hasil Pengayaan Profil & Sapaan CRM
                  </div>

                  {/* Card 1: Formal Profile & Title */}
                  <div
                    style={{
                      marginTop: 8,
                      padding: 12,
                      borderRadius: 8,
                      border: '1px solid rgba(37, 99, 236, 0.3)',
                      background: 'rgba(37, 99, 236, 0.06)',
                    }}
                  >
                    <div style={{ fontSize: 11, fontWeight: 700, color: '#2563eb' }}>
                      FORMAT SAPAAN RESMI CHECK-IN:
                    </div>
                    <div style={{ fontSize: 18, fontWeight: 800, color: 'var(--text-main)', marginTop: 4 }}>
                      {simulationResult.profile.formal_name}
                    </div>
                    <div style={{ display: 'flex', gap: 6, marginTop: 6, flexWrap: 'wrap' }}>
                      <span
                        style={{
                          padding: '2px 8px',
                          borderRadius: 12,
                          fontSize: 11,
                          fontWeight: 700,
                          background: '#7c3aed',
                          color: '#fff',
                        }}
                      >
                        {simulationResult.profile.vip_tier}
                      </span>
                      <span style={{ fontSize: 11, color: 'var(--text-sub)', display: 'flex', alignItems: 'center' }}>
                        ID Profil: {simulationResult.profile.profile_id}
                      </span>
                    </div>
                  </div>

                  {/* Card 2: Welcome Letter & Room Instructions */}
                  <div
                    style={{
                      marginTop: 10,
                      padding: 12,
                      borderRadius: 8,
                      border: '1px solid var(--border)',
                      background: 'var(--surface-hover)',
                    }}
                  >
                    <div style={{ fontSize: 11, fontWeight: 700, color: 'var(--text-main)', marginBottom: 4 }}>
                      Surat Sambutan & Catatan Housekeeping:
                    </div>
                    <div style={{ fontSize: 12, color: 'var(--text-main)', fontStyle: 'italic', lineHeight: 1.5 }}>
                      &ldquo;{simulationResult.welcome_greeting.greeting_letter}&rdquo;
                    </div>

                    <div style={{ marginTop: 8, paddingTop: 8, borderTop: '1px dashed var(--border)' }}>
                      <div style={{ fontSize: 11, fontWeight: 700, color: '#059669' }}>
                        Fasilitas VIP & Catatan Kamar:
                      </div>
                      <div style={{ fontSize: 11, color: 'var(--text-sub)', marginTop: 2 }}>
                        {simulationResult.welcome_greeting.vip_perks}
                      </div>
                      {simulationResult.welcome_greeting.room_setup_instructions.length > 0 && (
                        <ul style={{ margin: '6px 0 0 16px', padding: 0, fontSize: 11, color: 'var(--text-sub)' }}>
                          {simulationResult.welcome_greeting.room_setup_instructions.map((inst, idx) => (
                            <li key={idx} style={{ marginBottom: 2 }}>{inst}</li>
                          ))}
                        </ul>
                      )}
                    </div>
                  </div>

                  {/* Card 3: Festival Campaign Triggers */}
                  {simulationResult.festival_campaigns.length > 0 && (
                    <div
                      style={{
                        marginTop: 10,
                        padding: 12,
                        borderRadius: 8,
                        border: '1px solid rgba(217, 119, 6, 0.3)',
                        background: 'rgba(217, 119, 6, 0.06)',
                      }}
                    >
                      <div style={{ fontSize: 11, fontWeight: 700, color: '#d97706' }}>
                        Pemicu Kampanye Hari Raya Otomatis (Marketing Dispatcher):
                      </div>
                      <div style={{ display: 'flex', flexDirection: 'column', gap: 6, marginTop: 6 }}>
                        {simulationResult.festival_campaigns.map((camp, idx) => (
                          <div
                            key={idx}
                            style={{
                              padding: 8,
                              borderRadius: 6,
                              background: 'var(--surface)',
                              border: '1px solid var(--border)',
                            }}
                          >
                            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                              <span style={{ fontSize: 12, fontWeight: 700, color: 'var(--text-main)' }}>
                                🎉 {camp.festival_name}
                              </span>
                              <span
                                style={{
                                  fontSize: 10,
                                  fontWeight: 700,
                                  padding: '1px 6px',
                                  borderRadius: 4,
                                  background: '#10b981',
                                  color: '#fff',
                                }}
                              >
                                SIAP KIRIM
                              </span>
                            </div>
                            <div style={{ fontSize: 11, color: 'var(--text-sub)', marginTop: 2 }}>
                              <strong>Subjek:</strong> {camp.campaign_subject}
                            </div>
                            <div style={{ fontSize: 11, color: '#d97706', marginTop: 1 }}>
                              <strong>Penawaran:</strong> {camp.offer_preview}
                            </div>
                          </div>
                        ))}
                      </div>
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

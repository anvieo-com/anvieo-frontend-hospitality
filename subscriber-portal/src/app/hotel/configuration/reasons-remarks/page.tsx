'use client';

import React, { useState, useEffect, useCallback, useMemo } from 'react';
import { createPortal } from 'react-dom';
import {
  FileText, Plus, Edit2, Trash2, CheckCircle,
  AlertCircle, X, Search, Layers, Sparkles, RefreshCw,
  ArrowUpDown, ArrowDown, ArrowUp, AlertTriangle, Check,
  Tag, Filter, ShieldCheck, HelpCircle
} from 'lucide-react';
import { api, apiErrorMessage } from '@/lib/api';
import LoadingOverlay from '@/components/LoadingOverlay';

// ── Interfaces ──────────────────────────────────────────────────
interface ReasonRemarkItem {
  id: string;
  alias: string;
  name: string;
  category: string;
  is_active: boolean;
  sort_order: number;
  created_at?: string;
  updated_at?: string;
}

interface StatsData {
  total_count: number;
  active_count: number;
  inactive_count: number;
  categories: { category: string; count: number }[];
}

const PRESET_CATEGORIES = [
  { value: 'Payment', label: 'Payment (Pembayaran / Void Kasir)', color: '#10b981', badgeBg: 'rgba(16, 185, 129, 0.12)' },
  { value: 'Reservation', label: 'Reservation (Pemesanan / Batal Tamu)', color: '#3b82f6', badgeBg: 'rgba(59, 130, 246, 0.12)' },
  { value: 'Transaction', label: 'Transaction (Folio / Posting Kamar)', color: '#8b5cf6', badgeBg: 'rgba(139, 92, 246, 0.12)' },
  { value: 'Booking', label: 'Booking (Reservasi / OTA Channel)', color: '#f59e0b', badgeBg: 'rgba(245, 158, 11, 0.12)' },
  { value: 'OtherCharges', label: 'OtherCharges (Biaya Tambahan)', color: '#06b6d4', badgeBg: 'rgba(6, 182, 212, 0.12)' },
  { value: 'Banquet Transactions', label: 'Banquet Transactions (MICE / Acara)', color: '#ec4899', badgeBg: 'rgba(236, 72, 153, 0.12)' },
];

export default function ReasonsRemarksPage() {
  const [mounted, setMounted] = useState(false);

  useEffect(() => {
    setMounted(true);
  }, []);

  // Data States
  const [items, setItems] = useState<ReasonRemarkItem[]>([]);
  const [stats, setStats] = useState<StatsData | null>(null);
  const [loading, setLoading] = useState(true);
  const [toast, setToast] = useState<{ msg: string; ok: boolean } | null>(null);

  // Search & Filter States
  const [categoryFilter, setCategoryFilter] = useState('ALL');
  const [statusFilter, setStatusFilter] = useState('ALL');
  const [searchQuery, setSearchQuery] = useState('');
  const [sortField, setSortField] = useState<'category' | 'alias' | 'name' | 'sort_order' | 'is_active'>('category');
  const [sortAsc, setSortAsc] = useState(true);

  // Modal State: Add / Edit
  const [showModal, setShowModal] = useState(false);
  const [editingItem, setEditingItem] = useState<ReasonRemarkItem | null>(null);
  const [form, setForm] = useState({
    alias: '',
    name: '',
    category: 'Payment',
    sort_order: 0,
    is_active: true
  });
  const [formError, setFormError] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);

  // Modal State: Delete
  const [deleteTarget, setDeleteTarget] = useState<ReasonRemarkItem | null>(null);
  const [deleting, setDeleting] = useState(false);

  // Modal State: Seed Confirm
  const [showSeedModal, setShowSeedModal] = useState(false);
  const [seeding, setSeeding] = useState(false);

  const notify = (msg: string, ok = true) => {
    setToast({ msg, ok });
    setTimeout(() => setToast(null), 4000);
  };

  // ── Fetch Function ─────────────────────────────────────────────
  const fetchReasons = useCallback(async () => {
    try {
      setLoading(true);
      const res = await api.get('/hotel-config/reasons-remarks');
      if (res && res.items) {
        setItems(res.items);
        if (res.stats) setStats(res.stats);
      } else if (Array.isArray(res)) {
        setItems(res);
      }
    } catch (err: any) {
      console.error('Fetch Reasons/Remarks error:', err);
      notify(apiErrorMessage(err, 'Gagal memuat master reasons / remarks.'), false);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    fetchReasons();
  }, [fetchReasons]);

  // ── Seeder Handler ─────────────────────────────────────────────
  const handleSeedBaseline = async () => {
    setSeeding(true);
    try {
      const res = await api.post('/hotel-config/reasons-remarks/seed', {});
      notify(apiErrorMessage(res, 'Baseline seeder Reasons/Remarks berhasil dimuat!'));
      setShowSeedModal(false);
      await fetchReasons();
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
      alias: '',
      name: '',
      category: categoryFilter !== 'ALL' ? categoryFilter : 'Payment',
      sort_order: 0,
      is_active: true
    });
    setShowModal(true);
  };

  const handleOpenEdit = (item: ReasonRemarkItem) => {
    setEditingItem(item);
    setFormError(null);
    setForm({
      alias: item.alias,
      name: item.name,
      category: item.category,
      sort_order: item.sort_order,
      is_active: item.is_active
    });
    setShowModal(true);
  };

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    setFormError(null);

    const aliasClean = form.alias.trim().toUpperCase();
    const nameClean = form.name.trim();
    const catClean = form.category.trim();

    if (!aliasClean || !nameClean || !catClean) {
      setFormError('Alias, Kategori, dan Keterangan Alasan (Reason / Remark) wajib diisi.');
      return;
    }

    // Client-side composite unique check
    const isDuplicate = items.some(it =>
      it.category.toLowerCase() === catClean.toLowerCase() &&
      it.alias.toUpperCase() === aliasClean &&
      (!editingItem || it.id !== editingItem.id)
    );

    if (isDuplicate) {
      setFormError(`Alasan dengan alias '${aliasClean}' pada kategori '${catClean}' sudah terdaftar.`);
      return;
    }

    setSaving(true);
    try {
      const payload = {
        alias: aliasClean,
        name: nameClean,
        category: catClean,
        sort_order: Number(form.sort_order) || 0,
        is_active: form.is_active
      };

      if (editingItem) {
        await api.put(`/hotel-config/reasons-remarks/${editingItem.id}`, payload);
        notify(`Alasan '${payload.alias}' (${payload.category}) berhasil diperbarui.`);
      } else {
        await api.post('/hotel-config/reasons-remarks', payload);
        notify(`Alasan baru '${payload.alias}' (${payload.category}) berhasil ditambahkan.`);
      }

      setShowModal(false);
      await fetchReasons();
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
      await api.delete(`/hotel-config/reasons-remarks/${deleteTarget.id}`);
      notify(`Alasan '${deleteTarget.alias}' berhasil dihapus.`);
      setDeleteTarget(null);
      await fetchReasons();
    } catch (err: any) {
      notify(apiErrorMessage(err, 'Gagal menghapus alasan.'), false);
    } finally {
      setDeleting(false);
    }
  };

  // ── Quick Toggle Status ────────────────────────────────────────
  const handleToggleStatus = async (item: ReasonRemarkItem) => {
    try {
      await api.post(`/hotel-config/reasons-remarks/${item.id}/toggle`, {});
      notify(`Alasan '${item.alias}' berhasil ${!item.is_active ? 'diaktifkan' : 'dinonaktifkan'}.`);
      setItems(prev => prev.map(x => x.id === item.id ? { ...x, is_active: !x.is_active } : x));
    } catch (err: any) {
      notify(apiErrorMessage(err, 'Gagal mengubah status alasan.'), false);
    }
  };

  // ── Sorting Toggle ─────────────────────────────────────────────
  const handleSort = (field: typeof sortField) => {
    if (sortField === field) {
      setSortAsc(!sortAsc);
    } else {
      setSortField(field);
      setSortAsc(true);
    }
  };

  // ── Filtered & Sorted Items ────────────────────────────────────
  const filteredAndSortedItems = useMemo(() => {
    let list = [...items];

    // Filter: Category
    if (categoryFilter !== 'ALL') {
      list = list.filter(it => it.category.toUpperCase() === categoryFilter.toUpperCase());
    }

    // Filter: Status
    if (statusFilter !== 'ALL') {
      const activeBool = statusFilter === 'ACTIVE';
      list = list.filter(it => it.is_active === activeBool);
    }

    // Search Query (by alias or name)
    if (searchQuery.trim()) {
      const q = searchQuery.toLowerCase().trim();
      list = list.filter(it =>
        it.alias.toLowerCase().includes(q) ||
        it.name.toLowerCase().includes(q) ||
        it.category.toLowerCase().includes(q)
      );
    }

    // Sort
    list.sort((a, b) => {
      let comparison = 0;
      if (sortField === 'category') {
        comparison = a.category.localeCompare(b.category);
        if (comparison === 0) comparison = a.sort_order - b.sort_order;
      } else if (sortField === 'alias') {
        comparison = a.alias.localeCompare(b.alias);
      } else if (sortField === 'name') {
        comparison = a.name.localeCompare(b.name);
      } else if (sortField === 'sort_order') {
        comparison = a.sort_order - b.sort_order;
      } else if (sortField === 'is_active') {
        comparison = Number(a.is_active) - Number(b.is_active);
      }
      return sortAsc ? comparison : -comparison;
    });

    return list;
  }, [items, categoryFilter, statusFilter, searchQuery, sortField, sortAsc]);

  // Unique categories list with counts
  const availableCategories = useMemo(() => {
    if (stats?.categories && stats.categories.length > 0) {
      return stats.categories;
    }
    const map = new Map<string, number>();
    items.forEach(it => {
      map.set(it.category, (map.get(it.category) || 0) + 1);
    });
    return Array.from(map.entries()).map(([category, count]) => ({ category, count }));
  }, [items, stats]);

  // Helper for category badge styling
  const getCategoryMeta = (cat: string) => {
    const found = PRESET_CATEGORIES.find(p => p.value.toLowerCase() === cat.toLowerCase());
    return found || {
      value: cat,
      label: cat,
      color: 'var(--brand)',
      badgeBg: 'rgba(14, 165, 233, 0.12)'
    };
  };

  return (
    <div className="erp-page" style={{ height: '100%', display: 'flex', flexDirection: 'column', overflow: 'hidden' }}>
      {/* 1. Loading Overlay */}
      <LoadingOverlay loading={loading} text="Memuat master reasons & remarks..." />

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
            <FileText size={19} color="var(--brand)" />
            <span style={{ fontSize: 16, fontWeight: 700, color: 'var(--text-main)' }}>
              Master Reasons / Remarks Configuration
            </span>
          </div>
          <div className="erp-topbar-sub" style={{ fontSize: 11, color: 'var(--text-sub)', marginTop: 2 }}>
            Miscellaneous &middot; Non-Rental Objects &middot; Master Alasan Standar Pembatalan (Void) &amp; Penyesuaian Transaksi (Payment, Reservation, Folio)
          </div>
        </div>

        <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
          {/* Inisialisasi Standar - ICON ONLY */}
          <button
            type="button"
            className="erp-btn-icon"
            onClick={() => setShowSeedModal(true)}
            title="Inisialisasi Standar Baseline Reasons / Remarks"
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

          {/* Muat Ulang Data - ICON ONLY */}
          <button
            type="button"
            className="erp-btn-icon"
            onClick={fetchReasons}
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

          {/* Tambah Reason / Remark */}
          <button
            className="erp-btn erp-btn-primary"
            onClick={handleOpenAdd}
            style={{ display: 'flex', alignItems: 'center', gap: 6, fontSize: 12, fontWeight: 600, height: 34, padding: '0 14px' }}
          >
            <Plus size={14} />
            <span>Tambah Reason / Remark</span>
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
        {/* Compact Summary Strip */}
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
            <FileText size={14} color="var(--brand)" />
            <span style={{ color: 'var(--text-sub)' }}>Total Master Alasan:</span>
            <span style={{ fontWeight: 700, color: 'var(--text-main)' }}>
              {stats ? stats.total_count : items.length} Alasan
            </span>
            <span style={{ fontSize: 11, color: 'var(--brand)', fontWeight: 600 }}>
              ({stats ? stats.active_count : items.filter(x => x.is_active).length} Aktif &middot; {stats ? stats.inactive_count : items.filter(x => !x.is_active).length} Non-Aktif)
            </span>
          </div>

          <div style={{ width: 1, height: 16, background: 'var(--border)' }} />

          <div style={{ display: 'flex', alignItems: 'center', gap: 6, whiteSpace: 'nowrap' }}>
            <Tag size={14} color="#10b981" />
            <span style={{ color: 'var(--text-sub)' }}>Kategori Transaksi:</span>
            <span style={{ fontWeight: 700, color: '#10b981' }}>
              {availableCategories.length} Kategori
            </span>
          </div>

          <div style={{ width: 1, height: 16, background: 'var(--border)' }} />

          <div style={{ display: 'flex', alignItems: 'center', gap: 6, whiteSpace: 'nowrap' }}>
            <ShieldCheck size={14} color="#8b5cf6" />
            <span style={{ color: 'var(--text-sub)' }}>Fungsi:</span>
            <span style={{ fontWeight: 600, color: 'var(--text-main)' }}>
              Standarisasi Void, Koreksi Folio &amp; Audit Trail
            </span>
          </div>
        </div>

        {/* Category Filter Pills */}
        <div style={{ display: 'flex', gap: 6, marginBottom: 10, flexShrink: 0, overflowX: 'auto', paddingBottom: 2 }}>
          <button
            onClick={() => setCategoryFilter('ALL')}
            style={{
              height: 28,
              padding: '0 12px',
              fontSize: 11.5,
              fontWeight: 600,
              borderRadius: 6,
              cursor: 'pointer',
              border: categoryFilter === 'ALL' ? '1px solid var(--brand)' : '1px solid var(--border)',
              background: categoryFilter === 'ALL' ? 'var(--brand)' : 'var(--surface)',
              color: categoryFilter === 'ALL' ? '#ffffff' : 'var(--text-main)',
              display: 'flex',
              alignItems: 'center',
              gap: 6,
              transition: 'all 0.15s ease',
              whiteSpace: 'nowrap'
            }}
          >
            <span>Semua Kategori</span>
            <span
              style={{
                fontSize: 10,
                padding: '1px 6px',
                borderRadius: 10,
                background: categoryFilter === 'ALL' ? 'rgba(255,255,255,0.25)' : 'var(--border)',
                color: categoryFilter === 'ALL' ? '#ffffff' : 'var(--text-sub)'
              }}
            >
              {items.length}
            </span>
          </button>

          {PRESET_CATEGORIES.map(cat => {
            const isSelected = categoryFilter === cat.value;
            const count = items.filter(x => x.category.toLowerCase() === cat.value.toLowerCase()).length;
            return (
              <button
                key={cat.value}
                onClick={() => setCategoryFilter(cat.value)}
                style={{
                  height: 28,
                  padding: '0 12px',
                  fontSize: 11.5,
                  fontWeight: 600,
                  borderRadius: 6,
                  cursor: 'pointer',
                  border: isSelected ? `1px solid ${cat.color}` : '1px solid var(--border)',
                  background: isSelected ? cat.color : 'var(--surface)',
                  color: isSelected ? '#ffffff' : 'var(--text-main)',
                  display: 'flex',
                  alignItems: 'center',
                  gap: 6,
                  transition: 'all 0.15s ease',
                  whiteSpace: 'nowrap'
                }}
              >
                <span>{cat.value}</span>
                <span
                  style={{
                    fontSize: 10,
                    padding: '1px 6px',
                    borderRadius: 10,
                    background: isSelected ? 'rgba(255,255,255,0.25)' : 'var(--border)',
                    color: isSelected ? '#ffffff' : 'var(--text-sub)'
                  }}
                >
                  {count}
                </span>
              </button>
            );
          })}
        </div>

        {/* Master Table Container (Full Height, Flush) */}
        <div style={{ display: 'flex', flexDirection: 'column', flex: 1, minHeight: 0, gap: 10 }}>
          {/* Search Criteria Bar */}
          <div className="erp-card" style={{ padding: '8px 14px', display: 'flex', gap: 10, alignItems: 'center', flexWrap: 'wrap', flexShrink: 0 }}>
            <div style={{ flex: 1, position: 'relative', minWidth: 220 }}>
              <Search size={13} style={{ position: 'absolute', left: 10, top: '50%', transform: 'translateY(-50%)', color: 'var(--text-faint)' }} />
              <input
                className="erp-input"
                style={{ paddingLeft: 30, fontSize: 11.5, height: 32 }}
                placeholder="Cari alias, alasan void, atau kategori..."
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

            {/* Category Dropdown Filter */}
            <select
              className="erp-select"
              style={{ width: 190, height: 32, fontSize: 11.5 }}
              value={categoryFilter}
              onChange={e => setCategoryFilter(e.target.value)}
            >
              <option value="ALL">Semua Kategori (All)</option>
              {PRESET_CATEGORIES.map(c => (
                <option key={c.value} value={c.value}>{c.value}</option>
              ))}
            </select>

            {/* Status Filter */}
            <select
              className="erp-select"
              style={{ width: 130, height: 32, fontSize: 11.5 }}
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
                  Daftar Master Reasons / Remarks ({filteredAndSortedItems.length} dari {items.length} data)
                </span>
                <span style={{ fontSize: 11, color: 'var(--text-sub)', fontWeight: 400 }}>
                  &middot; Diurutkan per Kategori &rarr; Urutan &rarr; Alias
                </span>
              </div>
            </div>

            {/* Scrollable Table Body */}
            <div style={{ flex: 1, minHeight: 0, overflow: 'auto' }}>
              <table className="erp-table" style={{ width: '100%' }}>
                <thead style={{ position: 'sticky', top: 0, zIndex: 10 }}>
                  <tr>
                    <th
                      style={{ width: 130, cursor: 'pointer', userSelect: 'none', whiteSpace: 'nowrap' }}
                      onClick={() => handleSort('alias')}
                    >
                      <div style={{ display: 'flex', alignItems: 'center', gap: 6, whiteSpace: 'nowrap' }}>
                        <span>Alias</span>
                        {sortField === 'alias' ? (
                          sortAsc ? <ArrowUp size={12} color="var(--brand)" /> : <ArrowDown size={12} color="var(--brand)" />
                        ) : (
                          <ArrowUpDown size={11} color="var(--text-faint)" />
                        )}
                      </div>
                    </th>

                    <th
                      style={{ cursor: 'pointer', userSelect: 'none', whiteSpace: 'nowrap' }}
                      onClick={() => handleSort('name')}
                    >
                      <div style={{ display: 'flex', alignItems: 'center', gap: 6, whiteSpace: 'nowrap' }}>
                        <span>Name / Reason Text (Keterangan Lengkap Alasan)</span>
                        {sortField === 'name' ? (
                          sortAsc ? <ArrowUp size={12} color="var(--brand)" /> : <ArrowDown size={12} color="var(--brand)" />
                        ) : (
                          <ArrowUpDown size={11} color="var(--text-faint)" />
                        )}
                      </div>
                    </th>

                    <th
                      style={{ width: 180, cursor: 'pointer', userSelect: 'none', whiteSpace: 'nowrap' }}
                      onClick={() => handleSort('category')}
                    >
                      <div style={{ display: 'flex', alignItems: 'center', gap: 6, whiteSpace: 'nowrap' }}>
                        <span>Category</span>
                        {sortField === 'category' ? (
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
                          <FileText size={32} strokeWidth={1.5} color="var(--text-faint)" />
                          <div style={{ fontSize: 13, fontWeight: 600, color: 'var(--text-main)' }}>
                            Tidak ada alasan / remark yang sesuai
                          </div>
                          <div style={{ fontSize: 11.5, color: 'var(--text-sub)' }}>
                            {searchQuery || categoryFilter !== 'ALL' || statusFilter !== 'ALL'
                              ? 'Coba sesuaikan kata kunci pencarian atau reset filter kategori di atas.'
                              : 'Klik tombol "Inisialisasi Standar" untuk memuat alasan baseline bawaan sistem.'}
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
                      const catMeta = getCategoryMeta(item.category);
                      return (
                        <tr key={item.id} style={{ opacity: item.is_active ? 1 : 0.6 }}>
                          {/* Alias */}
                          <td style={{ whiteSpace: 'nowrap' }}>
                            <span
                              style={{
                                display: 'inline-block',
                                fontFamily: 'monospace',
                                fontWeight: 800,
                                fontSize: 12.5,
                                color: 'var(--brand)',
                                background: 'var(--border)',
                                padding: '2px 8px',
                                borderRadius: 4,
                                letterSpacing: 0.5
                              }}
                            >
                              {item.alias}
                            </span>
                          </td>

                          {/* Name / Reason Text */}
                          <td style={{ whiteSpace: 'nowrap' }}>
                            <span style={{ fontWeight: 600, fontSize: 12.5, color: 'var(--text-main)' }}>
                              {item.name}
                            </span>
                          </td>

                          {/* Category */}
                          <td style={{ whiteSpace: 'nowrap' }}>
                            <span
                              style={{
                                display: 'inline-flex',
                                alignItems: 'center',
                                gap: 5,
                                fontSize: 11,
                                padding: '2px 8px',
                                borderRadius: 6,
                                fontWeight: 600,
                                color: catMeta.color,
                                background: catMeta.badgeBg,
                                border: `1px solid ${catMeta.color}33`,
                                whiteSpace: 'nowrap'
                              }}
                            >
                              <Tag size={11} />
                              <span>{item.category}</span>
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
                                title="Edit Alasan"
                                onClick={() => handleOpenEdit(item)}
                                style={{ width: 28, height: 28 }}
                              >
                                <Edit2 size={13} />
                              </button>
                              <button
                                className="erp-btn-icon"
                                title="Hapus Alasan"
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
                Menampilkan <b>{filteredAndSortedItems.length}</b> dari total <b>{items.length}</b> alasan audit terdaftar.
              </div>
              <div style={{ display: 'flex', alignItems: 'center', gap: 14 }}>
                <span>
                  Aktif: <b style={{ color: '#10b981' }}>{items.filter(x => x.is_active).length}</b>
                </span>
                <span>
                  Kategori Dipilih: <b>{categoryFilter === 'ALL' ? 'Semua Kategori' : categoryFilter}</b>
                </span>
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* 5. Modal: Add / Edit Reason / Remark */}
      {mounted && showModal && createPortal(
        <div className="erp-overlay" onClick={() => !saving && setShowModal(false)}>
          <div
            className="erp-modal"
            style={{ maxWidth: 540, width: '92%' }}
            onClick={e => e.stopPropagation()}
          >
            <div className="erp-modal-header" style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', padding: '14px 18px', borderBottom: '1px solid var(--border)' }}>
              <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                <FileText size={17} color="var(--brand)" />
                <div className="erp-modal-title" style={{ fontSize: 15, fontWeight: 700, color: 'var(--text-main)' }}>
                  {editingItem ? 'Edit Master Reason / Remark' : 'Tambah Master Reason / Remark'}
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

                {/* Row 1: Alias & Category */}
                <div style={{ display: 'grid', gridTemplateColumns: '150px 1fr', gap: 12 }}>
                  <div className="erp-field">
                    <label className="erp-label" style={{ fontSize: 11.5, fontWeight: 700, display: 'block', marginBottom: 5 }}>
                      Alias (Kode Singkat) *
                    </label>
                    <input
                      className="erp-input"
                      style={{
                        width: '100%',
                        fontSize: 12.5,
                        fontWeight: 800,
                        fontFamily: 'monospace',
                        textTransform: 'uppercase'
                      }}
                      placeholder="WRONG, MID, MISP"
                      value={form.alias}
                      onChange={e => setForm({ ...form, alias: e.target.value.toUpperCase() })}
                      required
                    />
                    <div style={{ fontSize: 10, color: 'var(--text-sub)', marginTop: 3 }}>
                      Singkatan identifikasi
                    </div>
                  </div>

                  <div className="erp-field">
                    <label className="erp-label" style={{ fontSize: 11.5, fontWeight: 700, display: 'block', marginBottom: 5 }}>
                      Category (Modul Transaksi) *
                    </label>
                    <select
                      className="erp-select"
                      style={{ width: '100%', fontSize: 12 }}
                      value={form.category}
                      onChange={e => setForm({ ...form, category: e.target.value })}
                      required
                    >
                      {PRESET_CATEGORIES.map(p => (
                        <option key={p.value} value={p.value}>
                          {p.label}
                        </option>
                      ))}
                    </select>
                    <div style={{ fontSize: 10, color: 'var(--text-sub)', marginTop: 3 }}>
                      Modul di mana alasan ini berlaku
                    </div>
                  </div>
                </div>

                {/* Row 2: Reason / Remark Description (TEXTAREA) */}
                <div className="erp-field">
                  <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 5 }}>
                    <label className="erp-label" style={{ fontSize: 11.5, fontWeight: 700, color: 'var(--text-main)' }}>
                      Reason / Remark (Keterangan Lengkap Alasan) *
                    </label>
                    <span style={{ fontSize: 11, color: 'var(--text-sub)' }}>
                      Wajib dipilih staf saat void
                    </span>
                  </div>
                  <textarea
                    className="erp-input"
                    rows={3}
                    style={{
                      width: '100%',
                      minHeight: 70,
                      padding: '8px 10px',
                      fontSize: 12.5,
                      lineHeight: 1.4,
                      resize: 'vertical'
                    }}
                    placeholder="Contoh: By Mistake done this payment, Data Error, Mispost, Client Not Travelling..."
                    value={form.name}
                    onChange={e => setForm({ ...form, name: e.target.value })}
                    required
                  />
                  <div style={{ fontSize: 10.5, color: 'var(--text-sub)', marginTop: 3 }}>
                    Teks deskripsi lengkap yang akan tercatat di log audit saat pembatalan atau koreksi transaksi.
                  </div>
                </div>

                {/* Row 3: Urutan Hitung & Status */}
                <div style={{ display: 'grid', gridTemplateColumns: '120px 1fr', gap: 12, alignItems: 'center' }}>
                  <div className="erp-field">
                    <label className="erp-label" style={{ fontSize: 11.5, fontWeight: 600, display: 'block', marginBottom: 5 }}>
                      Urutan Tampil
                    </label>
                    <input
                      type="number"
                      className="erp-input"
                      style={{ width: '100%', fontSize: 12 }}
                      value={form.sort_order}
                      onChange={e => setForm({ ...form, sort_order: parseInt(e.target.value) || 0 })}
                    />
                  </div>

                  <div style={{ display: 'flex', alignItems: 'center', gap: 10, paddingTop: 18 }}>
                    <input
                      type="checkbox"
                      id="is_active_toggle"
                      checked={form.is_active}
                      onChange={e => setForm({ ...form, is_active: e.target.checked })}
                      style={{ width: 16, height: 16, cursor: 'pointer', accentColor: 'var(--brand)' }}
                    />
                    <label htmlFor="is_active_toggle" style={{ fontSize: 12, fontWeight: 600, cursor: 'pointer', color: 'var(--text-main)' }}>
                      Aktif (Tersedia untuk dipilih staf)
                    </label>
                  </div>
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
                      <span>{editingItem ? 'Simpan Perubahan' : 'Tambah Alasan'}</span>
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
                  Hapus Master Reason / Remark?
                </div>
              </div>
            </div>
            <div className="erp-modal-body" style={{ padding: '18px', fontSize: 12.5, color: 'var(--text-main)', lineHeight: 1.5 }}>
              Apakah Anda yakin ingin menghapus alasan{' '}
              <b>[{deleteTarget.alias}] {deleteTarget.name}</b> (Kategori: <i>{deleteTarget.category}</i>)?
              <div style={{ fontSize: 11, color: 'var(--text-sub)', marginTop: 8 }}>
                Jika alasan tidak digunakan lagi, disarankan untuk mengubah statusnya menjadi <b>Non-Aktif</b> agar histori log void tetap terjaga.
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
                  Inisialisasi Standar Reasons / Remarks
                </div>
              </div>
            </div>
            <div className="erp-modal-body" style={{ padding: '18px', fontSize: 12.5, color: 'var(--text-main)', lineHeight: 1.5 }}>
              Sistem akan memuat daftar alasan audit bawaan (Payment, Reservation, Transaction, Booking, OtherCharges, Banquet):
              <ul style={{ paddingLeft: 18, marginTop: 8, marginBottom: 8, fontSize: 11.5, color: 'var(--text-sub)' }}>
                <li><b>Payment:</b> WRONG (By Mistake), MID (Data Error), CHGBK, DUPPAY</li>
                <li><b>Reservation:</b> CANCE (Trip Cancelled), NOSHOW, WTHDRW</li>
                <li><b>Transaction:</b> MISP (Mispost), WRGROOM, DISC</li>
                <li><b>Booking:</b> BOOK (Double Booking), TESTBK</li>
                <li><b>OtherCharges:</b> CHGERR (Rate Error), SRVISS (Complaint)</li>
                <li><b>Banquet:</b> BNQCHG (Hall Adjustment), CATHAV</li>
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

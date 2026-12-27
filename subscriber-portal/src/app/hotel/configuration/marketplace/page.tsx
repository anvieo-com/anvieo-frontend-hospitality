'use client';

import React, { useState, useEffect, useCallback, useMemo } from 'react';
import { createPortal } from 'react-dom';
import {
  Globe, Search, RefreshCw, Plus, Edit2, Trash2, CheckCircle,
  AlertCircle, AlertTriangle, Check, Save, RotateCcw, X,
  Layers, ExternalLink, Sparkles, Building2, ChevronLeft,
  ChevronRight, Tag, ShieldCheck, Briefcase, Compass, Store,
  ArrowUpDown, Filter, Eye
} from 'lucide-react';
import { api, apiErrorMessage } from '@/lib/api';
import LoadingOverlay from '@/components/LoadingOverlay';

// ── Interfaces ──────────────────────────────────────────────────
export interface MarketCodeTypeItem {
  id: string;
  alias: string;
  name: string;
  description: string;
  is_active: boolean;
  usage_count: number;
  created_at?: string;
  updated_at?: string;
}

const PAGE_SIZE = 12;

export default function MarketplaceConfigurationPage() {
  const [mounted, setMounted] = useState(false);
  const [activeTab, setActiveTab] = useState<'MASTER' | 'CONNECTED_SOURCES'>('MASTER');

  // Data States
  const [items, setItems] = useState<MarketCodeTypeItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [toast, setToast] = useState<{ msg: string; ok: boolean } | null>(null);

  // Search, Filter & Sort States
  const [nameFilter, setNameFilter] = useState('');
  const [statusFilter, setStatusFilter] = useState('ALL');
  const [sortField, setSortField] = useState<'alias' | 'name'>('alias');
  const [sortAsc, setSortAsc] = useState(true);
  const [currentPage, setCurrentPage] = useState(1);

  // Tab 2 (Business Sources) Search & Pagination States
  const [sourceSearchQuery, setSourceSearchQuery] = useState('');
  const [sourcePage, setSourcePage] = useState(1);
  const SOURCE_PAGE_SIZE = 15;

  // Selection & Form Modal State (Top-Center Modal)
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [isFormModalOpen, setIsFormModalOpen] = useState(false);
  const [form, setForm] = useState({
    alias: '',
    name: '',
    description: '',
    is_active: true
  });
  const [isSubmitting, setIsSubmitting] = useState(false);

  // Delete Modal State
  const [deleteTarget, setDeleteTarget] = useState<MarketCodeTypeItem | null>(null);
  const [isDeleting, setIsDeleting] = useState(false);

  useEffect(() => {
    setMounted(true);
  }, []);

  const notify = (msg: string, ok = true) => {
    setToast({ msg, ok });
    setTimeout(() => setToast(null), 3800);
  };

  // ── Fetch Master Data ───────────────────────────────────────────
  const fetchData = useCallback(async () => {
    setLoading(true);
    try {
      const params = new URLSearchParams();
      if (nameFilter.trim()) params.set('name', nameFilter.trim());
      if (statusFilter === 'ACTIVE') params.set('is_active', 'true');
      if (statusFilter === 'INACTIVE') params.set('is_active', 'false');
      params.set('limit', '100');

      const res = await api.get(`/market-code-types?${params}`);
      if (res && res.data) {
        setItems(res.data);
      } else if (Array.isArray(res)) {
        setItems(res);
      } else {
        try {
          const res2 = await api.get(`/hotel-config/market-code-types?${params}`);
          setItems(res2.data || res2 || []);
        } catch {}
      }
    } catch (e: any) {
      notify(apiErrorMessage(e, 'Gagal memuat daftar Market Code Types'), false);
    } finally {
      setLoading(false);
    }
  }, [nameFilter, statusFilter]);

  useEffect(() => {
    fetchData();
  }, [fetchData]);

  // ── Modal & Form Handlers ───────────────────────────────────────
  const handleOpenAdd = () => {
    setSelectedId(null);
    setForm({
      alias: '',
      name: '',
      description: '',
      is_active: true
    });
    setIsFormModalOpen(true);
  };

  const handleOpenEdit = (item: MarketCodeTypeItem) => {
    setSelectedId(item.id);
    setForm({
      alias: item.alias,
      name: item.name,
      description: item.description || '',
      is_active: item.is_active
    });
    setIsFormModalOpen(true);
  };

  const handleCloseFormModal = () => {
    if (isSubmitting) return;
    setIsFormModalOpen(false);
  };

  const resetForm = () => {
    setSelectedId(null);
    setForm({
      alias: '',
      name: '',
      description: '',
      is_active: true
    });
  };

  // ── Handle Save / Submit (Create) ────────────────────────────────
  const handleSave = async (e?: React.FormEvent) => {
    if (e) e.preventDefault();
    if (!form.alias.trim()) {
      notify('Alias / Kode Tipe wajib diisi', false);
      return;
    }
    if (!form.name.trim()) {
      notify('Name / Deskripsi Pasar wajib diisi', false);
      return;
    }

    setIsSubmitting(true);
    try {
      const payload = {
        alias: form.alias.trim(),
        name: form.name.trim(),
        description: form.description.trim() || undefined,
        is_active: form.is_active
      };

      await api.post('/market-code-types', payload);
      notify(`Market Code Type '[${form.alias}] ${form.name}' berhasil disimpan.`);
      setIsFormModalOpen(false);
      resetForm();
      fetchData();
    } catch (e: any) {
      notify(apiErrorMessage(e, 'Gagal menyimpan Market Code Type'), false);
    } finally {
      setIsSubmitting(false);
    }
  };

  // ── Handle Update ────────────────────────────────────────────────
  const handleUpdate = async (e?: React.FormEvent) => {
    if (e) e.preventDefault();
    if (!selectedId) return;

    if (!form.alias.trim()) {
      notify('Alias / Kode Tipe wajib diisi', false);
      return;
    }
    if (!form.name.trim()) {
      notify('Name / Deskripsi Pasar wajib diisi', false);
      return;
    }

    setIsSubmitting(true);
    try {
      const payload = {
        alias: form.alias.trim(),
        name: form.name.trim(),
        description: form.description.trim(),
        is_active: form.is_active
      };

      await api.put(`/market-code-types/${selectedId}`, payload);
      notify(`Market Code Type '[${form.alias}] ${form.name}' berhasil diperbarui.`);
      setIsFormModalOpen(false);
      resetForm();
      fetchData();
    } catch (e: any) {
      notify(apiErrorMessage(e, 'Gagal memperbarui Market Code Type'), false);
    } finally {
      setIsSubmitting(false);
    }
  };

  // ── Handle Delete ────────────────────────────────────────────────
  const confirmDelete = async () => {
    if (!deleteTarget) return;
    setIsDeleting(true);
    try {
      await api.delete(`/market-code-types/${deleteTarget.id}`);
      notify(`Market Code Type '${deleteTarget.name}' berhasil dihapus.`);
      if (selectedId === deleteTarget.id) {
        resetForm();
      }
      setDeleteTarget(null);
      fetchData();
    } catch (e: any) {
      notify(apiErrorMessage(e, 'Gagal menghapus data. Periksa integritas data.'), false);
    } finally {
      setIsDeleting(false);
    }
  };

  // ── Handle Seed Baseline ─────────────────────────────────────────
  const handleSeedBaseline = async () => {
    setLoading(true);
    try {
      await api.post('/market-code-types/seed', {});
      notify('Berhasil menginisialisasi default baseline Market Code Types.');
      fetchData();
    } catch (e: any) {
      notify(apiErrorMessage(e, 'Gagal menginisialisasi baseline'), false);
    } finally {
      setLoading(false);
    }
  };

  // ── Filtered & Sorted Items ──────────────────────────────────────
  const processedItems = useMemo(() => {
    let result = [...items];

    if (nameFilter.trim()) {
      const q = nameFilter.toLowerCase();
      result = result.filter(i =>
        i.name.toLowerCase().includes(q) ||
        i.alias.toLowerCase().includes(q) ||
        (i.description && i.description.toLowerCase().includes(q))
      );
    }

    if (statusFilter === 'ACTIVE') {
      result = result.filter(i => i.is_active);
    } else if (statusFilter === 'INACTIVE') {
      result = result.filter(i => !i.is_active);
    }

    result.sort((a, b) => {
      let valA = a[sortField].toLowerCase();
      let valB = b[sortField].toLowerCase();
      if (valA < valB) return sortAsc ? -1 : 1;
      if (valA > valB) return sortAsc ? 1 : -1;
      return 0;
    });

    return result;
  }, [items, nameFilter, statusFilter, sortField, sortAsc]);

  // Pagination
  const totalPages = Math.max(1, Math.ceil(processedItems.length / PAGE_SIZE));
  const paginatedItems = useMemo(() => {
    const start = (currentPage - 1) * PAGE_SIZE;
    return processedItems.slice(start, start + PAGE_SIZE);
  }, [processedItems, currentPage]);

  // ── Tab 2: Connected Sources (Filtering & Pagination) ─────────────
  const filteredSources = useMemo(() => {
    let result = [...items];
    if (sourceSearchQuery.trim()) {
      const q = sourceSearchQuery.toLowerCase();
      result = result.filter(i =>
        i.name.toLowerCase().includes(q) ||
        i.alias.toLowerCase().includes(q) ||
        (i.description && i.description.toLowerCase().includes(q))
      );
    }
    return result;
  }, [items, sourceSearchQuery]);

  const totalSourcePages = Math.max(1, Math.ceil(filteredSources.length / SOURCE_PAGE_SIZE));

  const paginatedSources = useMemo(() => {
    if (filteredSources.length > SOURCE_PAGE_SIZE) {
      const start = (sourcePage - 1) * SOURCE_PAGE_SIZE;
      return filteredSources.slice(start, start + SOURCE_PAGE_SIZE);
    }
    return filteredSources;
  }, [filteredSources, sourcePage]);

  const toggleSort = (field: 'alias' | 'name') => {
    if (sortField === field) {
      setSortAsc(!sortAsc);
    } else {
      setSortField(field);
      setSortAsc(true);
    }
  };

  return (
    <div className="erp-page">
      <LoadingOverlay loading={loading} text="Memuat Business Source / Market Code Types..." />

      {/* Toast Notification */}
      {toast && (
        <div
          className={`erp-toast ${toast.ok ? 'success' : 'error'}`}
          style={{ position: 'fixed', top: 20, right: 20, zIndex: 99999 }}
        >
          {toast.ok ? <CheckCircle size={15} /> : <AlertCircle size={15} />}
          <span>{toast.msg}</span>
        </div>
      )}

      {/* ══════════════════════════════════════════════════════════════
          STICKY HEADER (marginTop: 0, ICON-ONLY BUTTONS)
         ══════════════════════════════════════════════════════════════ */}
      <div
        className="erp-topbar"
        style={{
          marginTop: 0,
          position: 'sticky',
          top: 0,
          zIndex: 40,
          background: 'var(--bg-card, #ffffff)',
          borderBottom: '1px solid var(--border, #e2e8f0)',
          padding: '12px 24px',
          display: 'flex',
          justifyContent: 'space-between',
          alignItems: 'center',
          boxShadow: '0 1px 3px rgba(0,0,0,0.03)'
        }}
      >
        <div>
          <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
            <div
              style={{
                width: 34,
                height: 34,
                borderRadius: 8,
                background: 'linear-gradient(135deg, #2563eb, #0ea5e9)',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                color: '#ffffff',
                boxShadow: '0 2px 6px rgba(37,99,235,0.3)'
              }}
            >
              <Globe size={18} />
            </div>
            <div>
              <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                <h1 style={{ fontSize: 17, fontWeight: 700, margin: 0, color: 'var(--text, #0f172a)', letterSpacing: '-0.01em' }}>
                  Business Source/Company/Market Codes Types
                </h1>
                <span
                  style={{
                    fontSize: 10,
                    fontWeight: 700,
                    padding: '2px 8px',
                    borderRadius: 12,
                    background: '#eff6ff',
                    color: '#2563eb',
                    border: '1px solid #bfdbfe'
                  }}
                >
                  Marketplace / Market Segments
                </span>
              </div>
              <div style={{ fontSize: 12, color: 'var(--text-faint, #64748b)', marginTop: 2 }}>
                Defines all Business Source Types.
              </div>
            </div>
          </div>
        </div>

        {/* Action Header Buttons */}
        <div style={{ display: 'flex', gap: 8, alignItems: 'center' }}>


          {/* 2. Reset Baseline - ICON ONLY */}
          <button
            type="button"
            className="erp-btn-icon"
            onClick={handleSeedBaseline}
            title="Reset Default Baseline Market Codes"
            style={{
              width: 34,
              height: 34,
              borderRadius: 6,
              border: '1px solid var(--border, #e2e8f0)',
              color: '#f59e0b',
              background: 'var(--bg-card, #ffffff)',
              display: 'inline-flex',
              alignItems: 'center',
              justifyContent: 'center',
              cursor: 'pointer'
            }}
          >
            <Sparkles size={16} />
          </button>

          {/* 3. Muat Ulang Data - ICON ONLY */}
          <button
            type="button"
            className="erp-btn-icon"
            onClick={fetchData}
            title="Muat Ulang Data"
            style={{
              width: 34,
              height: 34,
              borderRadius: 6,
              border: '1px solid var(--border, #e2e8f0)',
              color: 'var(--text-main, #0f172a)',
              background: 'var(--bg-card, #ffffff)',
              display: 'inline-flex',
              alignItems: 'center',
              justifyContent: 'center',
              cursor: 'pointer'
            }}
          >
            <RefreshCw size={14} className={loading ? 'erp-spin' : ''} />
          </button>

          <div style={{ width: 1, height: 22, background: 'var(--border, #e2e8f0)', margin: '0 4px' }} />

          {/* Navigation Shortcuts */}
          <a
            href="/hotel/configuration/business-sources"
            className="erp-btn"
            style={{ textDecoration: 'none', display: 'flex', alignItems: 'center', gap: 6, fontSize: 12, height: 34, padding: '0 10px' }}
            title="Buka Saluran Business Sources"
          >
            <Store size={13} color="#10b981" />
            <span>Business Sources</span>
            <ExternalLink size={11} style={{ opacity: 0.6 }} />
          </a>

          <a
            href="/hotel/configuration/remerge-pay-rec"
            className="erp-btn"
            style={{ textDecoration: 'none', display: 'flex', alignItems: 'center', gap: 6, fontSize: 12, height: 34, padding: '0 10px' }}
            title="Buka City Ledger & Direct Billing"
          >
            <Building2 size={13} color="#6366f1" />
            <span>City Ledger</span>
            <ExternalLink size={11} style={{ opacity: 0.6 }} />
          </a>
        </div>
      </div>

      {/* ══════════════════════════════════════════════════════════════
          STICKY NAVBAR (Tabs)
         ══════════════════════════════════════════════════════════════ */}
      <nav
        className="erp-navbar"
        style={{
          position: 'sticky',
          top: 61,
          zIndex: 35,
          background: 'var(--bg, #f8fafc)',
          borderBottom: '1px solid var(--border, #e2e8f0)',
          padding: '0 24px',
          display: 'flex',
          gap: 16
        }}
      >
        <button
          onClick={() => setActiveTab('MASTER')}
          style={{
            padding: '12px 14px',
            fontSize: 13,
            fontWeight: activeTab === 'MASTER' ? 700 : 500,
            border: 'none',
            background: 'none',
            color: activeTab === 'MASTER' ? '#2563eb' : 'var(--text-faint, #64748b)',
            borderBottom: activeTab === 'MASTER' ? '2px solid #2563eb' : '2px solid transparent',
            cursor: 'pointer',
            display: 'flex',
            alignItems: 'center',
            gap: 7,
            transition: 'all 0.15s ease'
          }}
        >
          <Layers size={14} />
          <span>Market Codes Types & Entry View</span>
          <span
            style={{
              padding: '1px 6px',
              borderRadius: 10,
              fontSize: 10,
              fontWeight: 700,
              background: activeTab === 'MASTER' ? '#dbeafe' : 'rgba(100,116,139,0.1)',
              color: activeTab === 'MASTER' ? '#1e40af' : 'var(--text-faint, #64748b)'
            }}
          >
            {items.length}
          </span>
        </button>

        <button
          onClick={() => setActiveTab('CONNECTED_SOURCES')}
          style={{
            padding: '12px 14px',
            fontSize: 13,
            fontWeight: activeTab === 'CONNECTED_SOURCES' ? 700 : 500,
            border: 'none',
            background: 'none',
            color: activeTab === 'CONNECTED_SOURCES' ? '#2563eb' : 'var(--text-faint, #64748b)',
            borderBottom: activeTab === 'CONNECTED_SOURCES' ? '2px solid #2563eb' : '2px solid transparent',
            cursor: 'pointer',
            display: 'flex',
            alignItems: 'center',
            gap: 7,
            transition: 'all 0.15s ease'
          }}
        >
          <Compass size={14} />
          <span>Integrasi Saluran Bisnis (Business Sources)</span>
        </button>
      </nav>

      {/* ══════════════════════════════════════════════════════════════
          SCROLLABLE BODY CONTENT (Flex 1, full scrollable to bottom)
         ══════════════════════════════════════════════════════════════ */}
      <div className="erp-scroll" style={{ flex: 1, minHeight: 0, overflowY: 'auto', padding: '20px 24px 60px' }}>

        {/* ── TAB 1: MASTER LIST VIEW (FULL WIDTH) ── */}
        {activeTab === 'MASTER' && (
          <div className="erp-card" style={{ padding: 0, overflow: 'hidden', boxShadow: '0 1px 3px rgba(0,0,0,0.05)', width: '100%' }}>
            {/* Panel Header & Search Criteria & Tambah Button */}
            <div style={{ padding: '16px 20px', borderBottom: '1px solid var(--border, #e2e8f0)', background: '#fafafa' }}>
              <div style={{ fontSize: 14, fontWeight: 700, marginBottom: 12, color: 'var(--text, #0f172a)', display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                  <Layers size={17} color="#2563eb" />
                  <span>Daftar Market Codes Types</span>
                  <span style={{ fontSize: 11, fontWeight: 700, padding: '2px 8px', borderRadius: 10, background: '#eff6ff', color: '#2563eb' }}>
                    {processedItems.length} tipe
                  </span>
                </div>
                <div style={{ fontSize: 11.5, color: 'var(--text-faint, #64748b)' }}>
                  Klik baris atau tombol edit untuk mengubah data di formulir modal.
                </div>
              </div>

              <div style={{ display: 'flex', gap: 10, alignItems: 'center', flexWrap: 'wrap' }}>
                <div style={{ flex: 1, minWidth: 260, position: 'relative' }}>
                  <Search
                    size={14}
                    style={{ position: 'absolute', left: 12, top: '50%', transform: 'translateY(-50%)', color: 'var(--text-faint, #94a3b8)' }}
                  />
                  <input
                    className="erp-input"
                    style={{ paddingLeft: 34, fontSize: 12.5, height: 36 }}
                    placeholder="Cari berdasarkan Name atau Alias..."
                    value={nameFilter}
                    onChange={e => {
                      setNameFilter(e.target.value);
                      setCurrentPage(1);
                    }}
                  />
                </div>

                <select
                  className="erp-select"
                  style={{ width: 150, fontSize: 12.5, height: 36 }}
                  value={statusFilter}
                  onChange={e => {
                    setStatusFilter(e.target.value);
                    setCurrentPage(1);
                  }}
                >
                  <option value="ALL">Semua Status</option>
                  <option value="ACTIVE">Status Aktif</option>
                  <option value="INACTIVE">Non-Aktif</option>
                </select>

                <button
                  type="button"
                  className="erp-btn erp-btn-primary"
                  onClick={handleOpenAdd}
                  style={{
                    height: 36,
                    padding: '0 16px',
                    fontSize: 12.5,
                    fontWeight: 600,
                    display: 'inline-flex',
                    alignItems: 'center',
                    gap: 6,
                    whiteSpace: 'nowrap'
                  }}
                >
                  <Plus size={15} />
                  <span>Tambah Tipe Baru</span>
                </button>
              </div>
            </div>

            {/* Data Grid Table */}
            <div style={{ overflowX: 'auto' }}>
              <table className="erp-table" style={{ width: '100%', margin: 0, fontSize: 12.5 }}>
                <thead>
                  <tr style={{ background: '#f8fafc', borderBottom: '1px solid var(--border, #e2e8f0)' }}>
                    <th style={{ width: 45, textAlign: 'center', padding: '12px 14px' }}>#</th>
                    <th
                      onClick={() => toggleSort('alias')}
                      style={{ cursor: 'pointer', padding: '12px 14px', width: 120, userSelect: 'none' }}
                      title="Klik untuk mengurutkan Alias"
                    >
                      <div style={{ display: 'flex', alignItems: 'center', gap: 5 }}>
                        <span>Alias</span>
                        <ArrowUpDown size={12} color={sortField === 'alias' ? '#2563eb' : '#94a3b8'} />
                      </div>
                    </th>
                    <th
                      onClick={() => toggleSort('name')}
                      style={{ cursor: 'pointer', padding: '12px 14px', width: 260, userSelect: 'none' }}
                      title="Klik untuk mengurutkan Nama"
                    >
                      <div style={{ display: 'flex', alignItems: 'center', gap: 5 }}>
                        <span>Nama Segmen Pasar</span>
                        <ArrowUpDown size={12} color={sortField === 'name' ? '#2563eb' : '#94a3b8'} />
                      </div>
                    </th>
                    <th style={{ padding: '12px 14px' }}>Deskripsi & Karakteristik Pasar</th>
                    <th style={{ padding: '12px 14px', textAlign: 'center', width: 160 }}>Saluran Terhubung</th>
                    <th style={{ padding: '12px 14px', textAlign: 'center', width: 110 }}>Status</th>
                    <th style={{ padding: '12px 14px', textAlign: 'center', width: 100 }}>Aksi</th>
                  </tr>
                </thead>
                <tbody>
                  {paginatedItems.length === 0 ? (
                    <tr>
                      <td colSpan={7} style={{ textAlign: 'center', padding: '56px 20px', color: 'var(--text-faint, #94a3b8)' }}>
                        <Globe size={40} style={{ opacity: 0.18, marginBottom: 10 }} />
                        <p style={{ margin: 0, fontWeight: 600, fontSize: 13.5, color: 'var(--text, #0f172a)' }}>
                          Tidak ada data Market Code Type yang sesuai.
                        </p>
                        <p style={{ margin: '4px 0 16px 0', fontSize: 12, color: 'var(--text-faint, #64748b)' }}>
                          Mulai dengan menambahkan tipe segmen pasar baru atau reset data baseline default.
                        </p>
                        <div style={{ display: 'flex', gap: 10, justifyContent: 'center' }}>
                          <button
                            type="button"
                            className="erp-btn erp-btn-primary"
                            onClick={handleOpenAdd}
                            style={{ fontSize: 12, padding: '6px 14px', display: 'inline-flex', alignItems: 'center', gap: 6 }}
                          >
                            <Plus size={14} />
                            <span>Tambah Tipe Baru</span>
                          </button>
                          <button
                            type="button"
                            className="erp-btn"
                            onClick={handleSeedBaseline}
                            style={{ fontSize: 12, padding: '6px 14px', display: 'inline-flex', alignItems: 'center', gap: 6 }}
                          >
                            <Sparkles size={13} color="#f59e0b" />
                            <span>Reset Baseline (9 Standar)</span>
                          </button>
                        </div>
                      </td>
                    </tr>
                  ) : (
                    paginatedItems.map((item, idx) => (
                      <tr
                        key={item.id}
                        onClick={() => handleOpenEdit(item)}
                        style={{
                          cursor: 'pointer',
                          transition: 'background 0.12s ease'
                        }}
                      >
                        <td style={{ textAlign: 'center', padding: '12px 14px', color: '#94a3b8', fontSize: 11.5 }}>
                          {(currentPage - 1) * PAGE_SIZE + idx + 1}
                        </td>

                        <td style={{ padding: '12px 14px' }}>
                          <span
                            style={{
                              fontFamily: 'monospace',
                              fontWeight: 700,
                              fontSize: 11.5,
                              padding: '3px 8px',
                              borderRadius: 4,
                              background: '#eff6ff',
                              color: '#1e40af',
                              border: '1px solid #bfdbfe',
                              letterSpacing: '0.04em'
                            }}
                          >
                            {item.alias}
                          </span>
                        </td>

                        <td style={{ padding: '12px 14px', fontWeight: 600, color: 'var(--text, #0f172a)' }}>
                          <div>{item.name}</div>
                        </td>

                        <td style={{ padding: '12px 14px', color: 'var(--text-faint, #64748b)', fontSize: 12 }}>
                          {item.description || <span style={{ fontStyle: 'italic', opacity: 0.6 }}>Tidak ada catatan deskripsi.</span>}
                        </td>

                        <td style={{ padding: '12px 14px', textAlign: 'center' }}>
                          {item.usage_count > 0 ? (
                            <span
                              style={{
                                padding: '3px 9px',
                                borderRadius: 12,
                                fontSize: 11,
                                fontWeight: 600,
                                background: '#ecfdf5',
                                color: '#047857',
                                border: '1px solid #a7f3d0',
                                display: 'inline-flex',
                                alignItems: 'center',
                                gap: 4
                              }}
                            >
                              <Store size={11} /> {item.usage_count} Saluran
                            </span>
                          ) : (
                            <span style={{ fontSize: 11, color: '#94a3b8' }}>- Belum terhubung -</span>
                          )}
                        </td>

                        <td style={{ padding: '12px 14px', textAlign: 'center' }}>
                          <span
                            style={{
                              padding: '2px 8px',
                              borderRadius: 10,
                              fontSize: 10.5,
                              fontWeight: 700,
                              background: item.is_active ? '#dcfce7' : '#fee2e2',
                              color: item.is_active ? '#16a34a' : '#dc2626'
                            }}
                          >
                            {item.is_active ? 'Aktif' : 'Non-Aktif'}
                          </span>
                        </td>

                        <td style={{ padding: '12px 14px', textAlign: 'center' }} onClick={e => e.stopPropagation()}>
                          <div style={{ display: 'flex', gap: 6, justifyContent: 'center' }}>
                            <button
                              type="button"
                              className="erp-btn-icon"
                              onClick={() => handleOpenEdit(item)}
                              title="Edit Tipe Pasar"
                              style={{ padding: '5px 7px', color: '#2563eb', border: '1px solid #e2e8f0' }}
                            >
                              <Edit2 size={13} />
                            </button>
                            <button
                              type="button"
                              className="erp-btn-icon"
                              onClick={() => setDeleteTarget(item)}
                              title="Hapus Tipe Pasar"
                              style={{ padding: '5px 7px', color: '#ef4444', border: '1px solid #e2e8f0' }}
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

            {/* Pagination Bar */}
            <div
              style={{
                padding: '12px 20px',
                borderTop: '1px solid var(--border, #e2e8f0)',
                background: '#fcfcfd',
                display: 'flex',
                justifyContent: 'space-between',
                alignItems: 'center'
              }}
            >
              <span style={{ fontSize: 11.5, color: 'var(--text-faint, #64748b)' }}>
                Menampilkan halaman <strong>{currentPage}</strong> dari <strong>{totalPages}</strong> (Total <strong>{processedItems.length}</strong> data)
              </span>
              <div style={{ display: 'flex', gap: 4 }}>
                <button
                  className="erp-btn-icon"
                  disabled={currentPage <= 1}
                  onClick={() => setCurrentPage(p => Math.max(1, p - 1))}
                  title="Halaman Sebelumnya"
                  style={{ width: 30, height: 30 }}
                >
                  <ChevronLeft size={14} />
                </button>
                <button
                  className="erp-btn-icon"
                  disabled={currentPage >= totalPages}
                  onClick={() => setCurrentPage(p => Math.min(totalPages, p + 1))}
                  title="Halaman Berikutnya"
                  style={{ width: 30, height: 30 }}
                >
                  <ChevronRight size={14} />
                </button>
              </div>
            </div>
          </div>
        )}

        {/* ── TAB 2: CONNECTED SOURCES ── */}
        {activeTab === 'CONNECTED_SOURCES' && (
          <div
            className="erp-card"
            style={{
              padding: 0,
              overflow: 'hidden',
              display: 'flex',
              flexDirection: 'column',
              boxShadow: '0 1px 3px rgba(0,0,0,0.05)',
              position: 'relative'
            }}
          >
            {/* Header Tab 2 */}
            <div
              style={{
                padding: '16px 20px',
                borderBottom: '1px solid var(--border, #e2e8f0)',
                background: '#fafafa',
                display: 'flex',
                justifyContent: 'space-between',
                alignItems: 'center',
                flexWrap: 'wrap',
                gap: 12
              }}
            >
              <div>
                <h3 style={{ fontSize: 15, fontWeight: 700, margin: 0, display: 'flex', alignItems: 'center', gap: 8, color: 'var(--text, #0f172a)' }}>
                  <Compass size={17} color="#2563eb" />
                  <span>Integrasi Saluran Bisnis (Connected Business Sources)</span>
                  <span style={{ fontSize: 11, fontWeight: 700, padding: '2px 8px', borderRadius: 10, background: '#eff6ff', color: '#2563eb' }}>
                    {filteredSources.length} saluran
                  </span>
                </h3>
                <p style={{ fontSize: 12, color: 'var(--text-faint, #64748b)', margin: '4px 0 0 0' }}>
                  Pemetaan saluran distribusi OTA, Walk-in, dan Corporate ke segmen pasar yang didefinisikan pada modul ini.
                </p>
              </div>

              <div style={{ display: 'flex', alignItems: 'center', gap: 10, flexWrap: 'wrap' }}>
                {/* Search Bar untuk Saluran Bisnis */}
                <div style={{ position: 'relative', width: 230 }}>
                  <Search
                    size={13}
                    style={{ position: 'absolute', left: 10, top: '50%', transform: 'translateY(-50%)', color: 'var(--text-faint, #94a3b8)' }}
                  />
                  <input
                    type="text"
                    className="erp-input"
                    placeholder="Cari saluran bisnis..."
                    value={sourceSearchQuery}
                    onChange={e => {
                      setSourceSearchQuery(e.target.value);
                      setSourcePage(1);
                    }}
                    style={{ height: 32, paddingLeft: 30, fontSize: 12 }}
                  />
                  {sourceSearchQuery && (
                    <button
                      type="button"
                      onClick={() => {
                        setSourceSearchQuery('');
                        setSourcePage(1);
                      }}
                      style={{ position: 'absolute', right: 8, top: '50%', transform: 'translateY(-50%)', background: 'none', border: 'none', cursor: 'pointer', padding: 0 }}
                      title="Hapus pencarian"
                    >
                      <X size={12} color="#94a3b8" />
                    </button>
                  )}
                </div>

                <a
                  href="/hotel/configuration/business-sources"
                  className="erp-btn erp-btn-primary"
                  style={{ textDecoration: 'none', fontSize: 12, height: 32, display: 'inline-flex', alignItems: 'center', gap: 6 }}
                >
                  <Plus size={13} />
                  <span>Buka Master Business Sources</span>
                </a>
              </div>
            </div>

            {/* Grid Saluran Bisnis */}
            <div style={{ padding: 20 }}>
              {paginatedSources.length === 0 ? (
                <div style={{ textAlign: 'center', padding: '40px 20px', color: 'var(--text-faint, #64748b)' }}>
                  <Store size={36} style={{ margin: '0 auto 10px', opacity: 0.35, display: 'block' }} />
                  <div style={{ fontWeight: 600, fontSize: 13, marginBottom: 4, color: 'var(--text, #0f172a)' }}>
                    Tidak ada saluran bisnis yang ditemukan
                  </div>
                  <div style={{ fontSize: 12 }}>
                    Coba ubah kata kunci pencarian atau reset filter.
                  </div>
                </div>
              ) : (
                <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(280px, 1fr))', gap: 14 }}>
                  {paginatedSources.map(t => (
                    <div
                      key={t.id}
                      style={{
                        border: '1px solid var(--border, #e2e8f0)',
                        borderRadius: 'var(--radius, 6px)',
                        padding: 14,
                        background: '#fcfcfd',
                        display: 'flex',
                        flexDirection: 'column',
                        justifyContent: 'space-between',
                        transition: 'all 0.2s ease',
                        boxShadow: '0 1px 2px rgba(0,0,0,0.03)'
                      }}
                    >
                      <div>
                        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 6 }}>
                          <span style={{ fontFamily: 'monospace', fontWeight: 700, fontSize: 11, background: '#dbeafe', color: '#1e40af', padding: '2px 8px', borderRadius: 4 }}>
                            [{t.alias}]
                          </span>
                          <span style={{ fontSize: 11, fontWeight: 600, color: t.is_active ? '#16a34a' : '#94a3b8' }}>
                            {t.is_active ? '● Aktif' : '○ Non-Aktif'}
                          </span>
                        </div>
                        <div style={{ fontSize: 13, fontWeight: 700, color: 'var(--text, #0f172a)' }}>{t.name}</div>
                        <div style={{ fontSize: 11, color: 'var(--text-faint, #64748b)', marginTop: 4, minHeight: 32, lineHeight: 1.4 }}>
                          {t.description || 'Tidak ada catatan deskripsi pasar.'}
                        </div>
                      </div>

                      <div style={{ marginTop: 12, paddingTop: 8, borderTop: '1px solid var(--border, #e2e8f0)', display: 'flex', justifyContent: 'space-between', alignItems: 'center', fontSize: 11 }}>
                        <span style={{ color: 'var(--text-faint, #64748b)' }}>Saluran terhubung:</span>
                        <span style={{ fontWeight: 700, color: '#2563eb', display: 'inline-flex', alignItems: 'center', gap: 4 }}>
                          <Store size={12} />
                          {t.usage_count} Channel
                        </span>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>

            {/* ── FOOTER NAV STICKY BOTTOM (HANYA MUNCUL JIKA RECORD LEBIH DARI 15) ── */}
            {filteredSources.length > 15 && (
              <div
                style={{
                  position: 'sticky',
                  bottom: 0,
                  zIndex: 25,
                  background: 'var(--bg-card, #ffffff)',
                  borderTop: '1px solid var(--border, #e2e8f0)',
                  padding: '10px 20px',
                  display: 'flex',
                  justifyContent: 'space-between',
                  alignItems: 'center',
                  boxShadow: '0 -4px 12px rgba(0, 0, 0, 0.06)',
                  flexWrap: 'wrap',
                  gap: 10
                }}
              >
                <div style={{ fontSize: 11.5, color: 'var(--text-faint, #64748b)', display: 'flex', alignItems: 'center', gap: 8 }}>
                  <span>
                    Menampilkan <strong>{(sourcePage - 1) * SOURCE_PAGE_SIZE + 1} - {Math.min(sourcePage * SOURCE_PAGE_SIZE, filteredSources.length)}</strong> dari <strong>{filteredSources.length}</strong> record saluran
                  </span>
                  <span
                    style={{
                      fontSize: 10.5,
                      padding: '2px 8px',
                      borderRadius: 10,
                      background: '#eff6ff',
                      color: '#2563eb',
                      fontWeight: 700
                    }}
                  >
                    Halaman {sourcePage} dari {totalSourcePages}
                  </span>
                </div>

                <div style={{ display: 'flex', alignItems: 'center', gap: 4 }}>
                  <button
                    type="button"
                    className="erp-btn"
                    disabled={sourcePage <= 1}
                    onClick={() => setSourcePage(p => Math.max(1, p - 1))}
                    title="Halaman Sebelumnya"
                    style={{
                      height: 30,
                      padding: '0 10px',
                      fontSize: 11.5,
                      display: 'inline-flex',
                      alignItems: 'center',
                      gap: 4,
                      cursor: sourcePage <= 1 ? 'not-allowed' : 'pointer',
                      opacity: sourcePage <= 1 ? 0.5 : 1
                    }}
                  >
                    <ChevronLeft size={13} />
                    <span>Sebelumnya</span>
                  </button>

                  <div style={{ display: 'flex', gap: 3 }}>
                    {Array.from({ length: totalSourcePages }, (_, i) => i + 1).map(num => (
                      <button
                        key={num}
                        type="button"
                        onClick={() => setSourcePage(num)}
                        style={{
                          minWidth: 28,
                          height: 28,
                          padding: '0 6px',
                          borderRadius: 5,
                          border: num === sourcePage ? '1px solid #2563eb' : '1px solid var(--border, #e2e8f0)',
                          background: num === sourcePage ? '#2563eb' : 'var(--bg-card, #ffffff)',
                          color: num === sourcePage ? '#ffffff' : 'var(--text, #0f172a)',
                          fontWeight: num === sourcePage ? 700 : 500,
                          fontSize: 11.5,
                          cursor: 'pointer',
                          display: 'flex',
                          alignItems: 'center',
                          justifyContent: 'center',
                          transition: 'all 0.15s ease'
                        }}
                      >
                        {num}
                      </button>
                    ))}
                  </div>

                  <button
                    type="button"
                    className="erp-btn"
                    disabled={sourcePage >= totalSourcePages}
                    onClick={() => setSourcePage(p => Math.min(totalSourcePages, p + 1))}
                    title="Halaman Berikutnya"
                    style={{
                      height: 30,
                      padding: '0 10px',
                      fontSize: 11.5,
                      display: 'inline-flex',
                      alignItems: 'center',
                      gap: 4,
                      cursor: sourcePage >= totalSourcePages ? 'not-allowed' : 'pointer',
                      opacity: sourcePage >= totalSourcePages ? 0.5 : 1
                    }}
                  >
                    <span>Berikutnya</span>
                    <ChevronRight size={13} />
                  </button>
                </div>
              </div>
            )}
          </div>
        )}

      </div>

      {/* ══════════════════════════════════════════════════════════════
          STICKY FOOTER (marginBottom: 0)
         ══════════════════════════════════════════════════════════════ */}
      <footer
        style={{
          flexShrink: 0,
          zIndex: 30,
          background: 'var(--bg-card, #ffffff)',
          borderTop: '1px solid var(--border, #e2e8f0)',
          padding: '10px 24px',
          display: 'flex',
          justifyContent: 'space-between',
          alignItems: 'center',
          fontSize: 12,
          color: 'var(--text-faint, #64748b)'
        }}
      >
        <div style={{ display: 'flex', alignItems: 'center', gap: 16 }}>
          <span>
            Total Tipe: <strong>{items.length}</strong>
          </span>
          <span>
            Aktif: <strong style={{ color: '#16a34a' }}>{items.filter(x => x.is_active).length}</strong>
          </span>
          <span>
            Non-Aktif: <strong style={{ color: '#dc2626' }}>{items.filter(x => !x.is_active).length}</strong>
          </span>
          <span>
            Database Schema: <code style={{ color: '#2563eb' }}>PostgreSQL (Isolate)</code>
          </span>
        </div>

        <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
          <ShieldCheck size={14} color="#16a34a" />
          <span>Multi-Tenant PMS Engine · Hotel Configuration Marketplace</span>
        </div>
      </footer>

      {/* ══════════════════════════════════════════════════════════════
          FORM MODAL (CREATE / EDIT) - TOP CENTER MODAL
         ══════════════════════════════════════════════════════════════ */}
      {mounted && isFormModalOpen && createPortal(
        <div
          style={{
            position: 'fixed',
            top: 0,
            left: 0,
            width: '100vw',
            height: '100vh',
            background: 'rgba(15, 23, 42, 0.65)',
            backdropFilter: 'blur(4px)',
            display: 'flex',
            alignItems: 'flex-start',
            justifyContent: 'center',
            padding: '50px 16px 24px',
            overflowY: 'auto',
            zIndex: 99999
          }}
          onClick={e => {
            if (e.target === e.currentTarget && !isSubmitting) handleCloseFormModal();
          }}
        >
          <div
            className="erp-modal"
            style={{
              maxWidth: 560,
              width: '100%',
              borderRadius: 12,
              background: 'var(--bg-card, #ffffff)',
              boxShadow: '0 25px 50px -12px rgba(0, 0, 0, 0.25)',
              border: '1px solid var(--border, #e2e8f0)',
              overflow: 'hidden'
            }}
            onClick={e => e.stopPropagation()}
          >
            {/* Modal Header */}
            <div
              style={{
                padding: '16px 20px',
                borderBottom: '1px solid var(--border, #e2e8f0)',
                display: 'flex',
                justifyContent: 'space-between',
                alignItems: 'center',
                background: 'var(--surface, #fafafa)'
              }}
            >
              <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
                <div
                  style={{
                    width: 34,
                    height: 34,
                    borderRadius: 8,
                    background: selectedId ? '#eff6ff' : '#ecfdf5',
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'center',
                    color: selectedId ? '#2563eb' : '#10b981'
                  }}
                >
                  <Layers size={18} />
                </div>
                <div>
                  <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                    <h3 style={{ fontSize: 16, fontWeight: 700, margin: 0, color: 'var(--text, #0f172a)' }}>
                      {selectedId ? 'Edit Market Code Type' : 'Tambah Market Code Type Baru'}
                    </h3>
                    <span
                      style={{
                        fontSize: 10,
                        fontWeight: 700,
                        padding: '1px 6px',
                        borderRadius: 10,
                        background: selectedId ? '#dbeafe' : '#dcfce7',
                        color: selectedId ? '#1e40af' : '#166534'
                      }}
                    >
                      {selectedId ? 'Edit Mode' : 'Baru'}
                    </span>
                  </div>
                  <p style={{ fontSize: 11.5, color: 'var(--text-faint, #64748b)', margin: '2px 0 0 0' }}>
                    {selectedId ? `Mengubah data kategori: [${form.alias}] ${form.name}` : 'Definisikan kategori segmen pasar untuk pengelompokan reservasi dan analitik hotel'}
                  </p>
                </div>
              </div>

              <button
                type="button"
                className="erp-btn-icon"
                onClick={handleCloseFormModal}
                disabled={isSubmitting}
                style={{ width: 30, height: 30 }}
                title="Tutup Modal (Esc)"
              >
                <X size={16} />
              </button>
            </div>

            {/* Modal Form Body */}
            <form onSubmit={selectedId ? handleUpdate : handleSave}>
              <div style={{ padding: '20px', display: 'flex', flexDirection: 'column', gap: 16 }}>
                {/* Alias Input */}
                <div className="erp-field">
                  <label className="erp-label" style={{ fontSize: 12, fontWeight: 600, display: 'flex', justifyContent: 'space-between' }}>
                    <span>Alias / Kode Singkat *</span>
                    {form.alias.trim() && (
                      <span style={{ fontFamily: 'monospace', fontSize: 11, color: '#2563eb', fontWeight: 700 }}>
                        Preview: [{form.alias.trim()}]
                      </span>
                    )}
                  </label>
                  <input
                    className="erp-input"
                    value={form.alias}
                    onChange={e => setForm({ ...form, alias: e.target.value })}
                    placeholder="Contoh: OTA, Corp, Dome, Gov, Wal, TA"
                    maxLength={20}
                    required
                    autoFocus
                    style={{ fontSize: 13, fontWeight: 600, fontFamily: 'monospace' }}
                  />
                  <span style={{ fontSize: 11, color: 'var(--text-faint, #94a3b8)' }}>
                    Kode pengenal unik segmen pasar (maksimal 20 karakter).
                  </span>
                </div>

                {/* Name Input */}
                <div className="erp-field">
                  <label className="erp-label" style={{ fontSize: 12, fontWeight: 600 }}>
                    Name / Nama Segmen Pasar *
                  </label>
                  <input
                    className="erp-input"
                    value={form.name}
                    onChange={e => setForm({ ...form, name: e.target.value })}
                    placeholder="Contoh: Online Travel Agent, Corporate Negotiated, Walk-In Direct"
                    maxLength={100}
                    required
                    style={{ fontSize: 13 }}
                  />
                  <span style={{ fontSize: 11, color: 'var(--text-faint, #94a3b8)' }}>
                    Nama lengkap segmen pasar atau saluran sumber bisnis.
                  </span>
                </div>

                {/* Description Input */}
                <div className="erp-field">
                  <label className="erp-label" style={{ fontSize: 12 }}>
                    Keterangan / Deskripsi Pasar
                  </label>
                  <textarea
                    className="erp-textarea"
                    rows={3}
                    value={form.description}
                    onChange={e => setForm({ ...form, description: e.target.value })}
                    placeholder="Catatan kriteria segmentasi pasar atau profil asal wisatawan..."
                    style={{ fontSize: 12 }}
                  />
                </div>

                {/* Active Toggle Checkbox */}
                <div style={{ background: 'var(--surface, #f8fafc)', padding: '12px 14px', borderRadius: 8, border: '1px solid var(--border, #e2e8f0)' }}>
                  <label style={{ display: 'flex', alignItems: 'center', gap: 10, cursor: 'pointer', fontSize: 12.5, fontWeight: 600 }}>
                    <input
                      type="checkbox"
                      checked={form.is_active}
                      onChange={e => setForm({ ...form, is_active: e.target.checked })}
                      style={{ cursor: 'pointer', width: 16, height: 16 }}
                    />
                    <span>Status Aktif (Tampilkan pada opsi reservasi & saluran bisnis)</span>
                  </label>
                </div>
              </div>

              {/* Modal Footer */}
              <div
                style={{
                  padding: '14px 20px',
                  borderTop: '1px solid var(--border, #e2e8f0)',
                  background: 'var(--surface, #fafafa)',
                  display: 'flex',
                  justifyContent: selectedId ? 'space-between' : 'flex-end',
                  alignItems: 'center',
                  gap: 8
                }}
              >
                {selectedId && (
                  <button
                    type="button"
                    className="erp-btn"
                    onClick={() => {
                      const it = items.find(x => x.id === selectedId);
                      if (it) {
                        handleCloseFormModal();
                        setDeleteTarget(it);
                      }
                    }}
                    disabled={isSubmitting}
                    style={{ color: '#dc2626', borderColor: '#fca5a5', fontSize: 12 }}
                  >
                    <Trash2 size={13} />
                    <span>Hapus Tipe</span>
                  </button>
                )}

                <div style={{ display: 'flex', gap: 8 }}>
                  <button
                    type="button"
                    className="erp-btn"
                    onClick={handleCloseFormModal}
                    disabled={isSubmitting}
                    style={{ fontSize: 12 }}
                  >
                    Batal
                  </button>

                  <button
                    type="submit"
                    className="erp-btn erp-btn-primary"
                    disabled={isSubmitting}
                    style={{ fontSize: 12, minWidth: 130, display: 'inline-flex', alignItems: 'center', justifyContent: 'center', gap: 6 }}
                  >
                    {isSubmitting ? (
                      <>
                        <RefreshCw size={13} className="erp-spin" />
                        <span>Menyimpan...</span>
                      </>
                    ) : selectedId ? (
                      <>
                        <Save size={14} />
                        <span>Simpan Perubahan</span>
                      </>
                    ) : (
                      <>
                        <Plus size={14} />
                        <span>Simpan Tipe Baru</span>
                      </>
                    )}
                  </button>
                </div>
              </div>
            </form>
          </div>
        </div>,
        document.body
      )}

      {/* ══════════════════════════════════════════════════════════════
          DELETE CONFIRMATION MODAL (createPortal with zIndex 99999)
         ══════════════════════════════════════════════════════════════ */}
      {mounted && deleteTarget && createPortal(
        <div
          style={{
            position: 'fixed',
            top: 0,
            left: 0,
            width: '100vw',
            height: '100vh',
            background: 'rgba(15, 23, 42, 0.65)',
            backdropFilter: 'blur(4px)',
            display: 'flex',
            alignItems: 'flex-start',
            justifyContent: 'center',
            zIndex: 99999,
            padding: '70px 16px 20px',
            overflowY: 'auto'
          }}
          onClick={e => {
            if (e.target === e.currentTarget) setDeleteTarget(null);
          }}
        >
          <div
            style={{
              background: 'var(--bg-card, #ffffff)',
              borderRadius: 12,
              width: '100%',
              maxWidth: 440,
              boxShadow: '0 20px 25px -5px rgba(0, 0, 0, 0.2), 0 10px 10px -5px rgba(0, 0, 0, 0.1)',
              border: '1px solid var(--border, #e2e8f0)',
              overflow: 'hidden',
              animation: 'modalSlideIn 0.2s ease-out'
            }}
            onClick={e => e.stopPropagation()}
          >
            <div
              style={{
                padding: '16px 20px',
                borderBottom: '1px solid var(--border, #e2e8f0)',
                display: 'flex',
                alignItems: 'center',
                gap: 12,
                background: '#fef2f2'
              }}
            >
              <div
                style={{
                  width: 36,
                  height: 36,
                  borderRadius: 18,
                  background: '#fee2e2',
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                  color: '#dc2626'
                }}
              >
                <AlertTriangle size={20} />
              </div>
              <div>
                <h3 style={{ margin: 0, fontSize: 15, fontWeight: 700, color: '#991b1b' }}>
                  Konfirmasi Hapus Market Code Type
                </h3>
                <span style={{ fontSize: 11, color: '#b91c1c' }}>
                  Tindakan ini akan menghapus master tipe pasar
                </span>
              </div>
            </div>

            <div style={{ padding: '20px' }}>
              <p style={{ margin: '0 0 12px 0', fontSize: 13, color: 'var(--text, #334155)', lineHeight: 1.5 }}>
                Apakah Anda yakin ingin menghapus tipe segmen pasar ini?
              </p>

              <div
                style={{
                  background: '#f8fafc',
                  border: '1px solid #e2e8f0',
                  borderRadius: 8,
                  padding: 12,
                  marginBottom: 14
                }}
              >
                <div style={{ display: 'flex', alignItems: 'center', gap: 8, marginBottom: 4 }}>
                  <span style={{ fontFamily: 'monospace', fontWeight: 700, fontSize: 12, background: '#dbeafe', color: '#1e40af', padding: '1px 6px', borderRadius: 4 }}>
                    [{deleteTarget.alias}]
                  </span>
                  <span style={{ fontWeight: 700, fontSize: 13, color: '#0f172a' }}>{deleteTarget.name}</span>
                </div>
                {deleteTarget.description && (
                  <div style={{ fontSize: 11, color: '#64748b' }}>
                    {deleteTarget.description}
                  </div>
                )}
              </div>

              {deleteTarget.usage_count > 0 && (
                <div style={{ padding: '8px 12px', background: '#fffbeb', border: '1px solid #fde68a', borderRadius: 6, fontSize: 11, color: '#92400e', marginBottom: 12 }}>
                  ⚠️ <strong>Peringatan Integritas:</strong> Tipe ini sedang terhubung ke <strong>{deleteTarget.usage_count}</strong> saluran Business Source aktif. Penghapusan akan otomatis ditolak jika saluran masih aktif.
                </div>
              )}

              <p style={{ margin: 0, fontSize: 11, color: '#64748b' }}>
                Jika dihapus, data tidak akan lagi tersedia pada pilihan formulir reservasi baru.
              </p>
            </div>

            <div
              style={{
                padding: '12px 20px',
                borderTop: '1px solid var(--border, #e2e8f0)',
                background: '#f8fafc',
                display: 'flex',
                justifyContent: 'flex-end',
                gap: 10
              }}
            >
              <button
                type="button"
                className="erp-btn"
                onClick={() => setDeleteTarget(null)}
                disabled={isDeleting}
              >
                Batal
              </button>
              <button
                type="button"
                className="erp-btn"
                onClick={confirmDelete}
                disabled={isDeleting}
                style={{
                  background: '#dc2626',
                  color: '#ffffff',
                  borderColor: '#dc2626',
                  fontWeight: 600
                }}
              >
                {isDeleting ? 'Menghapus...' : 'Ya, Hapus Data'}
              </button>
            </div>
          </div>
        </div>,
        document.body
      )}
    </div>
  );
}

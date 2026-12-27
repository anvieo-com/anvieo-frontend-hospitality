'use client';

import React, { useState, useCallback, useEffect, useMemo } from 'react';
import Link from 'next/link';
import {
  Maximize2,
  Plus,
  Search,
  RefreshCw,
  Edit2,
  Trash2,
  CheckCircle,
  AlertCircle,
  AlertTriangle,
  X,
  Compass,
  Layers,
  Sparkles,
  Save,
  ChevronLeft,
  ChevronRight
} from 'lucide-react';
import { apiErrorMessage } from '@/lib/api';
import {
  LandmarkCatalogItem,
  LandmarkCategory,
  LANDMARK_CATEGORIES,
  BUILTIN_LANDMARK_CATALOG,
  CATALOG_UPDATED_EVENT,
  getAllLandmarkCatalog,
  loadLandmarkCatalog,
  saveCustomLandmark,
  deleteCustomLandmark
} from '@/lib/landmarkCatalog';

const PRESET_EMOJIS = [
  '🧭', '🏊‍♂️', '🎾', '🏋️', '🌳', '🌷', '🍽️', '🏪', '🚗', '🅿️',
  '🏨', '🛡️', '🏢', '🚪', '🚨', '🧹', '🚻', '☕', '🍹', '🌴',
  '🚁', '🎯', '🎳', '🧖‍♀️', '🏖️', '🎪', '⛵', '🔥', '🛝', '🪴',
  '🛗', '🚿', '🧺', '🧳', '🛎️', '🛋️', '🚬', '♿', '💡', '🎵'
];

const PRESET_COLORS = [
  '#ef4444', '#f97316', '#f59e0b', '#10b981', '#06b6d4',
  '#0284c7', '#3b82f6', '#6366f1', '#8b5cf6', '#d946ef',
  '#64748b', '#334155'
];

const PAGE_SIZE = 12;

export default function FloorPlanElementsMasterPage() {
  const [elements, setElements] = useState<LandmarkCatalogItem[]>([]);
  const [loading, setLoading] = useState<boolean>(false);
  const [search, setSearch] = useState<string>('');
  const [selectedCategory, setSelectedCategory] = useState<string>('all');
  const [sourceFilter, setSourceFilter] = useState<'all' | 'builtin' | 'custom'>('all');
  const [currentPage, setCurrentPage] = useState<number>(1);
  const [toast, setToast] = useState<{ msg: string; ok: boolean } | null>(null);

  // Modal Create / Edit State
  const [isModalOpen, setIsModalOpen] = useState<boolean>(false);
  const [editingItem, setEditingItem] = useState<LandmarkCatalogItem | null>(null);

  // Delete Confirmation Modal State
  const [deleteTarget, setDeleteTarget] = useState<LandmarkCatalogItem | null>(null);

  // Form State
  const [formData, setFormData] = useState<{
    type: string;
    label: string;
    category: LandmarkCategory;
    icon: string;
    defaultWidth: number;
    defaultHeight: number;
    color: string;
    desc: string;
  }>({
    type: '',
    label: '',
    category: 'gedung',
    icon: '🏢',
    defaultWidth: 140,
    defaultHeight: 90,
    color: '#0284c7',
    desc: ''
  });

  const showToast = (msg: string, ok = true) => {
    setToast({ msg, ok });
    setTimeout(() => setToast(null), 3500);
  };

  const loadElements = useCallback(async () => {
    setLoading(true);
    try {
      setElements(await loadLandmarkCatalog());
    } catch (err) {
      setElements(getAllLandmarkCatalog());
      showToast(apiErrorMessage(err, 'Gagal memuat elemen denah dari server'), false);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadElements();
    const handleCatalogUpdate = () => setElements(getAllLandmarkCatalog());
    window.addEventListener(CATALOG_UPDATED_EVENT, handleCatalogUpdate);
    return () => window.removeEventListener(CATALOG_UPDATED_EVENT, handleCatalogUpdate);
  }, [loadElements]);

  // Filtered Elements
  const filteredElements = useMemo(() => {
    return elements.filter(item => {
      const q = search.toLowerCase().trim();
      const matchSearch =
        !q ||
        item.label.toLowerCase().includes(q) ||
        item.desc.toLowerCase().includes(q) ||
        item.type.toLowerCase().includes(q);
      const matchCat = selectedCategory === 'all' || item.category === selectedCategory;
      const matchSource =
        sourceFilter === 'all' ||
        (sourceFilter === 'builtin' && !item.isCustom) ||
        (sourceFilter === 'custom' && item.isCustom);

      return matchSearch && matchCat && matchSource;
    });
  }, [elements, search, selectedCategory, sourceFilter]);

  // Pagination
  const totalPages = Math.max(1, Math.ceil(filteredElements.length / PAGE_SIZE));
  const paginatedElements = useMemo(() => {
    const start = (currentPage - 1) * PAGE_SIZE;
    return filteredElements.slice(start, start + PAGE_SIZE);
  }, [filteredElements, currentPage]);

  const handleOpenCreate = () => {
    setEditingItem(null);
    const autoId = 'elem_' + Date.now().toString(36);
    setFormData({
      type: autoId,
      label: '',
      category: 'gedung',
      icon: '🏢',
      defaultWidth: 140,
      defaultHeight: 90,
      color: '#0284c7',
      desc: ''
    });
    setIsModalOpen(true);
  };

  const handleOpenEdit = (item: LandmarkCatalogItem) => {
    setEditingItem(item);
    setFormData({
      type: item.type,
      label: item.label,
      category: item.category,
      icon: item.icon,
      defaultWidth: item.defaultWidth,
      defaultHeight: item.defaultHeight,
      color: item.color,
      desc: item.desc
    });
    setIsModalOpen(true);
  };

  const handleConfirmDelete = async () => {
    if (!deleteTarget) return;
    if (!deleteTarget.isCustom) {
      showToast('Elemen bawaan sistem tidak dapat dihapus', false);
      setDeleteTarget(null);
      return;
    }

    try {
      await deleteCustomLandmark(deleteTarget.type);
      showToast(`Elemen "${deleteTarget.label}" berhasil dihapus.`);
      setDeleteTarget(null);
    } catch (err) {
      showToast(apiErrorMessage(err, 'Gagal menghapus elemen'), false);
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!formData.label.trim()) {
      showToast('Nama elemen tidak boleh kosong', false);
      return;
    }

    const catMeta = LANDMARK_CATEGORIES.find(c => c.id === formData.category);
    const categoryLabel = catMeta ? catMeta.label : '⚡ Elemen Kustom';

    const payload: LandmarkCatalogItem = {
      type: formData.type.trim() || 'elem_' + Date.now().toString(36),
      label: formData.label.trim(),
      category: formData.category,
      categoryLabel,
      icon: formData.icon.trim() || '🏛️',
      defaultWidth: Math.max(40, Math.min(800, Number(formData.defaultWidth) || 120)),
      defaultHeight: Math.max(30, Math.min(600, Number(formData.defaultHeight) || 80)),
      color: formData.color,
      desc: formData.desc.trim() || `Elemen ${formData.label} pada denah lantai hotel.`
    };

    try {
      await saveCustomLandmark(payload);
      showToast(`Elemen denah "${payload.label}" berhasil disimpan.`);
      setIsModalOpen(false);
    } catch (err) {
      showToast(apiErrorMessage(err, 'Gagal menyimpan elemen denah'), false);
    }
  };

  return (
    <div className="erp-page" style={{ height: '100vh', display: 'flex', flexDirection: 'column', overflow: 'hidden' }}>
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
            gap: 8
          }}
        >
          {toast.ok ? <CheckCircle size={15} /> : <AlertCircle size={15} />}
          <span>{toast.msg}</span>
        </div>
      )}

      {/* ══════════════════════════════════════════════════════════════
          1. STICKY TOPBAR (Flush Zero Margin Top, Icon-Only Shortcuts)
         ══════════════════════════════════════════════════════════════ */}
      <div
        className="erp-topbar"
        style={{
          marginTop: 0,
          position: 'sticky',
          top: 0,
          zIndex: 40,
          background: 'var(--surface)',
          borderBottom: '1px solid var(--border)',
          padding: '12px 24px',
          display: 'flex',
          justifyContent: 'space-between',
          alignItems: 'center',
          flexShrink: 0
        }}
      >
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
            <Compass size={18} />
          </div>
          <div>
            <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
              <h1 style={{ fontSize: 17, fontWeight: 700, margin: 0, color: 'var(--text-main)', letterSpacing: '-0.01em' }}>
                Master Elemen Denah
              </h1>
              <span
                style={{
                  fontSize: 10,
                  fontWeight: 700,
                  padding: '2px 8px',
                  borderRadius: 12,
                  background: 'var(--brand-light)',
                  color: 'var(--brand)',
                  border: '1px solid var(--border)'
                }}
              >
                Room Operation
              </span>
            </div>
            <div style={{ fontSize: 11.5, color: 'var(--text-sub)', marginTop: 2 }}>
              Katalog master elemen arsitektur, fasilitas publik, navigasi & lanskap denah lantai
            </div>
          </div>
        </div>

        {/* Topbar Actions: Icon-Only for Canvas & Refresh */}
        <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
          {/* Buka Canvas Denah - Icon Only */}
          <Link
            href="/hotel/configuration/room-operation"
            className="erp-btn-icon"
            title="Buka Canvas Denah Kamar"
            aria-label="Buka Canvas Denah Kamar"
            style={{
              width: 34,
              height: 34,
              borderRadius: 6,
              border: '1px solid var(--border)',
              background: 'var(--surface)',
              color: 'var(--brand)',
              display: 'inline-flex',
              alignItems: 'center',
              justifyContent: 'center',
              textDecoration: 'none'
            }}
          >
            <Maximize2 size={16} />
          </Link>

          {/* Muat Ulang Data - Icon Only */}
          <button
            type="button"
            className="erp-btn-icon"
            onClick={loadElements}
            title="Muat Ulang Data (Refresh)"
            aria-label="Muat Ulang Data"
            style={{
              width: 34,
              height: 34,
              borderRadius: 6,
              border: '1px solid var(--border)',
              background: 'var(--surface)',
              color: 'var(--text-main)',
              display: 'inline-flex',
              alignItems: 'center',
              justifyContent: 'center',
              cursor: 'pointer'
            }}
          >
            <RefreshCw size={14} className={loading ? 'erp-spin' : ''} />
          </button>

          <div style={{ width: 1, height: 22, background: 'var(--border)', margin: '0 4px' }} />

          {/* Primary Action Button */}
          <button
            type="button"
            className="erp-btn erp-btn-primary"
            onClick={handleOpenCreate}
            style={{
              height: 34,
              padding: '0 16px',
              fontSize: 12.5,
              fontWeight: 700,
              display: 'inline-flex',
              alignItems: 'center',
              gap: 6,
              whiteSpace: 'nowrap'
            }}
          >
            <Plus size={15} />
            <span>Tambah Elemen Denah</span>
          </button>
        </div>
      </div>

      {/* ══════════════════════════════════════════════════════════════
          2. BODY WORKSPACE (Flush Zero-Gap Table & Sticky Header/Footer)
         ══════════════════════════════════════════════════════════════ */}
      <div
        className="erp-scroll"
        style={{
          flex: 1,
          display: 'flex',
          flexDirection: 'column',
          minHeight: 0,
          padding: 0,
          overflow: 'hidden'
        }}
      >
        {/* Sticky Filter Bar (Top of Workspace) */}
        <div
          style={{
            position: 'sticky',
            top: 0,
            zIndex: 30,
            padding: '10px 24px',
            background: 'var(--surface)',
            borderBottom: '1px solid var(--border)',
            display: 'flex',
            gap: 12,
            alignItems: 'center',
            flexWrap: 'wrap',
            flexShrink: 0
          }}
        >
          {/* Search Box */}
          <div style={{ flex: 1, position: 'relative', minWidth: 240 }}>
            <Search
              size={14}
              style={{ position: 'absolute', left: 12, top: '50%', transform: 'translateY(-50%)', color: 'var(--text-faint)' }}
            />
            <input
              type="text"
              className="erp-input"
              style={{
                width: '100%',
                paddingLeft: 34,
                paddingRight: 12,
                height: 34,
                fontSize: 12.5
              }}
              placeholder="Cari nama elemen, deskripsi, atau ID tipe..."
              value={search}
              onChange={e => {
                setSearch(e.target.value);
                setCurrentPage(1);
              }}
            />
          </div>

          {/* Category Filter */}
          <select
            className="erp-select"
            style={{
              height: 34,
              fontSize: 12.5,
              width: 190
            }}
            value={selectedCategory}
            onChange={e => {
              setSelectedCategory(e.target.value);
              setCurrentPage(1);
            }}
          >
            <option value="all">Semua Kategori ({elements.length})</option>
            {LANDMARK_CATEGORIES.map(c => (
              <option key={c.id} value={c.id}>
                {c.label}
              </option>
            ))}
          </select>

          {/* Source Filter (Builtin vs Custom) */}
          <div style={{ display: 'flex', borderRadius: 6, overflow: 'hidden', border: '1px solid var(--border)' }}>
            {(['all', 'builtin', 'custom'] as const).map(s => (
              <button
                key={s}
                type="button"
                onClick={() => {
                  setSourceFilter(s);
                  setCurrentPage(1);
                }}
                style={{
                  height: 32,
                  padding: '0 12px',
                  fontSize: 11.5,
                  fontWeight: 600,
                  border: 'none',
                  cursor: 'pointer',
                  background: sourceFilter === s ? 'var(--brand)' : 'var(--surface)',
                  color: sourceFilter === s ? '#ffffff' : 'var(--text-sub)'
                }}
              >
                {s === 'all' ? 'Semua' : s === 'builtin' ? 'Bawaan' : 'Kustom Hotel'}
              </button>
            ))}
          </div>
        </div>

        {/* Table Container (Fills remaining height) */}
        <div
          className="erp-card"
          style={{
            flex: 1,
            display: 'flex',
            flexDirection: 'column',
            minHeight: 0,
            margin: 0,
            borderRadius: 0,
            border: 'none',
            overflow: 'hidden'
          }}
        >
          {/* Scrollable Table Area */}
          <div style={{ flex: 1, overflowX: 'auto', overflowY: 'auto' }}>
            <table className="erp-table" style={{ width: '100%', margin: 0, fontSize: 12.5 }}>
              <thead>
                <tr>
                  <th style={{ width: 56, textAlign: 'center' }}>Ikon</th>
                  <th style={{ minWidth: 240 }}>Nama Elemen & Deskripsi</th>
                  <th style={{ width: 160 }}>Kategori</th>
                  <th style={{ width: 130 }}>Ukuran Default</th>
                  <th style={{ width: 120 }}>Warna Aksen</th>
                  <th style={{ width: 100, textAlign: 'center' }}>Sumber</th>
                  <th style={{ width: 90, textAlign: 'center' }}>Aksi</th>
                </tr>
              </thead>
              <tbody>
                {paginatedElements.length === 0 ? (
                  <tr>
                    <td colSpan={7} style={{ textAlign: 'center', padding: '56px 20px', color: 'var(--text-faint)' }}>
                      <Layers size={36} style={{ opacity: 0.2, marginBottom: 10 }} />
                      <p style={{ margin: 0, fontWeight: 700, fontSize: 13.5, color: 'var(--text-main)' }}>
                        Tidak ada elemen denah yang cocok.
                      </p>
                      <p style={{ margin: '4px 0 16px 0', fontSize: 12, color: 'var(--text-sub)' }}>
                        Silakan sesuaikan kata kunci pencarian atau tambah elemen denah baru.
                      </p>
                      <button
                        type="button"
                        className="erp-btn erp-btn-primary"
                        onClick={handleOpenCreate}
                        style={{ fontSize: 12, padding: '6px 14px', display: 'inline-flex', alignItems: 'center', gap: 6 }}
                      >
                        <Plus size={14} />
                        <span>Tambah Elemen Baru</span>
                      </button>
                    </td>
                  </tr>
                ) : (
                  paginatedElements.map(item => (
                    <tr key={item.type}>
                      {/* Icon */}
                      <td style={{ textAlign: 'center' }}>
                        <div
                          style={{
                            width: 34,
                            height: 34,
                            borderRadius: 6,
                            background: `${item.color}15`,
                            border: `1.5px solid ${item.color}`,
                            display: 'inline-flex',
                            alignItems: 'center',
                            justifyContent: 'center',
                            fontSize: 17
                          }}
                        >
                          {item.icon}
                        </div>
                      </td>

                      {/* Name & Desc */}
                      <td>
                        <div style={{ fontWeight: 700, color: 'var(--text-main)', fontSize: 13 }}>
                          {item.label}
                        </div>
                        <div style={{ fontSize: 11.5, color: 'var(--text-sub)', marginTop: 2 }}>
                          {item.desc}
                        </div>
                        <div style={{ fontSize: 10, color: 'var(--text-faint)', fontFamily: 'monospace', marginTop: 3 }}>
                          ID: {item.type}
                        </div>
                      </td>

                      {/* Category */}
                      <td>
                        <span
                          style={{
                            display: 'inline-block',
                            padding: '2px 8px',
                            borderRadius: 6,
                            fontSize: 11,
                            fontWeight: 600,
                            background: 'var(--surface-hover)',
                            border: '1px solid var(--border)',
                            color: 'var(--text-main)'
                          }}
                        >
                          {item.categoryLabel}
                        </span>
                      </td>

                      {/* Default Dimensions */}
                      <td style={{ fontFamily: 'monospace', fontSize: 12, color: 'var(--text-main)' }}>
                        <span style={{ fontWeight: 700 }}>{item.defaultWidth}</span>
                        <span style={{ color: 'var(--text-sub)', margin: '0 4px' }}>×</span>
                        <span style={{ fontWeight: 700 }}>{item.defaultHeight}</span>
                        <span style={{ fontSize: 10, color: 'var(--text-sub)', marginLeft: 4 }}>px</span>
                      </td>

                      {/* Accent Color */}
                      <td>
                        <div style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
                          <span
                            style={{
                              width: 16,
                              height: 16,
                              borderRadius: '50%',
                              background: item.color,
                              border: '1.5px solid rgba(0,0,0,0.1)',
                              boxShadow: '0 1px 3px rgba(0,0,0,0.15)'
                            }}
                          />
                          <span style={{ fontFamily: 'monospace', fontSize: 11, color: 'var(--text-sub)' }}>
                            {item.color}
                          </span>
                        </div>
                      </td>

                      {/* Source Chip */}
                      <td style={{ textAlign: 'center' }}>
                        <span className={`chip ${item.isCustom ? 'chip-success' : 'chip-info'}`}>
                          {item.isCustom ? 'Kustom' : 'Bawaan'}
                        </span>
                      </td>

                      {/* Actions: SOP Standard 28x28px Icon Buttons */}
                      <td style={{ textAlign: 'center' }}>
                        <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'center', gap: 6 }}>
                          {/* Edit Button */}
                          <button
                            type="button"
                            className="erp-btn-icon"
                            onClick={() => handleOpenEdit(item)}
                            title={item.isCustom ? 'Edit Elemen' : 'Sesuaikan / Salin Elemen'}
                            aria-label="Edit Elemen"
                            style={{
                              width: 28,
                              height: 28,
                              borderRadius: 6,
                              border: '1px solid var(--border)',
                              background: 'var(--surface)',
                              color: 'var(--brand)',
                              display: 'inline-flex',
                              alignItems: 'center',
                              justifyContent: 'center',
                              cursor: 'pointer'
                            }}
                          >
                            <Edit2 size={13} />
                          </button>

                          {/* Delete Button (Only for custom items) */}
                          {item.isCustom && (
                            <button
                              type="button"
                              className="erp-btn-icon"
                              onClick={() => setDeleteTarget(item)}
                              title="Hapus Elemen Kustom"
                              aria-label="Hapus Elemen Kustom"
                              style={{
                                width: 28,
                                height: 28,
                                borderRadius: 6,
                                border: '1px solid rgba(239,68,68,0.25)',
                                background: 'rgba(239,68,68,0.06)',
                                color: '#ef4444',
                                display: 'inline-flex',
                                alignItems: 'center',
                                justifyContent: 'center',
                                cursor: 'pointer'
                              }}
                            >
                              <Trash2 size={13} />
                            </button>
                          )}
                        </div>
                      </td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>

          {/* Sticky Table Footer (Menempel ke Bawah - Zero Margin Bottom) */}
          <div
            className="erp-card-footer"
            style={{
              position: 'sticky',
              bottom: 0,
              zIndex: 15,
              margin: 0,
              marginBottom: 0,
              borderTop: '1px solid var(--border)',
              background: 'var(--surface)',
              padding: '10px 24px',
              display: 'flex',
              justifyContent: 'space-between',
              alignItems: 'center',
              flexShrink: 0
            }}
          >
            <span style={{ fontSize: 11.5, color: 'var(--text-sub)' }}>
              Menampilkan <strong>{paginatedElements.length}</strong> dari <strong>{filteredElements.length}</strong> elemen (Total <strong>{elements.length}</strong> master)
            </span>

            {/* Pagination Buttons */}
            <div style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
              <button
                type="button"
                className="erp-btn"
                style={{ height: 28, padding: '0 8px', fontSize: 11 }}
                disabled={currentPage <= 1}
                onClick={() => setCurrentPage(p => Math.max(1, p - 1))}
              >
                <ChevronLeft size={13} />
                <span>Prev</span>
              </button>
              <span style={{ fontSize: 11, color: 'var(--text-faint)', margin: '0 4px' }}>
                Halaman {currentPage} / {totalPages}
              </span>
              <button
                type="button"
                className="erp-btn"
                style={{ height: 28, padding: '0 8px', fontSize: 11 }}
                disabled={currentPage >= totalPages}
                onClick={() => setCurrentPage(p => Math.min(totalPages, p + 1))}
              >
                <span>Next</span>
                <ChevronRight size={13} />
              </button>
            </div>
          </div>
        </div>
      </div>

      {/* ══════════════════════════════════════════════════════════════
          3. STANDARD MODAL TAMBAH / EDIT ELEMEN DENAH (.erp-modal)
         ══════════════════════════════════════════════════════════════ */}
      {isModalOpen && (
        <div className="erp-overlay" style={{ zIndex: 9999 }} onClick={() => setIsModalOpen(false)}>
          <div
            className="erp-modal"
            style={{
              maxWidth: 580,
              width: '100%',
              zIndex: 10000,
              display: 'flex',
              flexDirection: 'column',
              maxHeight: '90vh'
            }}
            onClick={e => e.stopPropagation()}
          >
            {/* Modal Header */}
            <div className="erp-modal-header" style={{ flexShrink: 0 }}>
              <div className="erp-modal-title" style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                <Sparkles size={16} color="var(--brand)" />
                <span>
                  {editingItem
                    ? (editingItem.isCustom ? 'Edit Elemen Denah' : 'Kustomisasi Elemen Bawaan')
                    : 'Tambah Elemen Denah Baru'}
                </span>
              </div>
              <button
                type="button"
                className="erp-btn-icon erp-modal-close"
                onClick={() => setIsModalOpen(false)}
                title="Tutup Modal"
                style={{
                  width: 32,
                  height: 32,
                  borderRadius: 7,
                  border: '1px solid var(--border)',
                  display: 'inline-flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                  cursor: 'pointer'
                }}
              >
                <X size={16} />
              </button>
            </div>

            {/* Modal Body / Form */}
            <form onSubmit={handleSubmit} style={{ display: 'flex', flexDirection: 'column', flex: 1, minHeight: 0, overflow: 'hidden' }}>
              <div className="erp-modal-body" style={{ flex: 1, overflowY: 'auto', padding: '16px 20px', display: 'flex', flexDirection: 'column', gap: 14 }}>
                {/* Row 1: Nama & Kategori */}
                <div className="erp-form-row">
                  <div className="erp-field">
                    <label className="erp-label">
                      Nama Elemen Denah <span style={{ color: '#ef4444' }}>*</span>
                    </label>
                    <input
                      type="text"
                      className="erp-input"
                      required
                      placeholder="Contoh: Rooftop Helipad, Musholla, Kids Club..."
                      value={formData.label}
                      onChange={e => setFormData({ ...formData, label: e.target.value })}
                    />
                  </div>

                  <div className="erp-field">
                    <label className="erp-label">
                      Kategori Penempatan <span style={{ color: '#ef4444' }}>*</span>
                    </label>
                    <select
                      className="erp-select"
                      value={formData.category}
                      onChange={e => setFormData({ ...formData, category: e.target.value as LandmarkCategory })}
                    >
                      {LANDMARK_CATEGORIES.map(c => (
                        <option key={c.id} value={c.id}>
                          {c.label}
                        </option>
                      ))}
                    </select>
                  </div>
                </div>

                {/* Row 2: Simbol / Ikon Elemen */}
                <div className="erp-field">
                  <label className="erp-label">Simbol / Ikon Elemen (Emoji atau Teks Singkat)</label>
                  <div style={{ display: 'flex', gap: 10, alignItems: 'center', marginBottom: 6 }}>
                    <input
                      type="text"
                      className="erp-input"
                      maxLength={4}
                      value={formData.icon}
                      onChange={e => setFormData({ ...formData, icon: e.target.value })}
                      style={{
                        width: 60,
                        height: 36,
                        textAlign: 'center',
                        fontSize: 20
                      }}
                    />
                    <span style={{ fontSize: 11, color: 'var(--text-sub)' }}>
                      Pilih salah satu emoji cepat di bawah atau ketik emoji pilihan Anda:
                    </span>
                  </div>

                  {/* Preset Emoji Grid */}
                  <div
                    style={{
                      display: 'flex',
                      flexWrap: 'wrap',
                      gap: 5,
                      maxHeight: 75,
                      overflowY: 'auto',
                      padding: '6px 8px',
                      background: 'var(--surface-hover)',
                      borderRadius: 6,
                      border: '1px solid var(--border)'
                    }}
                  >
                    {PRESET_EMOJIS.map(emoji => (
                      <button
                        key={emoji}
                        type="button"
                        onClick={() => setFormData({ ...formData, icon: emoji })}
                        style={{
                          background: formData.icon === emoji ? 'var(--brand)' : 'var(--surface)',
                          border: '1px solid var(--border)',
                          borderRadius: 4,
                          padding: '2px 6px',
                          fontSize: 15,
                          cursor: 'pointer'
                        }}
                      >
                        {emoji}
                      </button>
                    ))}
                  </div>
                </div>

                {/* Row 3: Ukuran Default (Lebar x Tinggi) */}
                <div className="erp-form-row">
                  <div className="erp-field">
                    <label className="erp-label">Lebar Default (px)</label>
                    <input
                      type="number"
                      className="erp-input"
                      min={40}
                      max={800}
                      step={1}
                      value={formData.defaultWidth}
                      onChange={e => setFormData({ ...formData, defaultWidth: Number(e.target.value) })}
                    />
                    <span style={{ fontSize: 10, color: 'var(--text-faint)' }}>Dapat diubah bebas di kanvas</span>
                  </div>

                  <div className="erp-field">
                    <label className="erp-label">Tinggi Default (px)</label>
                    <input
                      type="number"
                      className="erp-input"
                      min={30}
                      max={600}
                      step={1}
                      value={formData.defaultHeight}
                      onChange={e => setFormData({ ...formData, defaultHeight: Number(e.target.value) })}
                    />
                    <span style={{ fontSize: 10, color: 'var(--text-faint)' }}>Dapat diubah bebas di kanvas</span>
                  </div>
                </div>

                {/* Row 4: Warna Aksen & Palet */}
                <div className="erp-field">
                  <label className="erp-label">Warna Aksen Garis & Border</label>
                  <div style={{ display: 'flex', gap: 10, alignItems: 'center' }}>
                    <input
                      type="color"
                      value={formData.color}
                      onChange={e => setFormData({ ...formData, color: e.target.value })}
                      style={{
                        width: 36,
                        height: 34,
                        padding: 2,
                        borderRadius: 6,
                        border: '1px solid var(--border)',
                        cursor: 'pointer',
                        background: 'transparent'
                      }}
                    />
                    <input
                      type="text"
                      className="erp-input"
                      value={formData.color}
                      onChange={e => setFormData({ ...formData, color: e.target.value })}
                      style={{
                        width: 90,
                        height: 34,
                        fontFamily: 'monospace',
                        fontSize: 11.5
                      }}
                    />
                    {/* Preset Colors */}
                    <div style={{ display: 'flex', gap: 5, flexWrap: 'wrap' }}>
                      {PRESET_COLORS.map(c => (
                        <span
                          key={c}
                          onClick={() => setFormData({ ...formData, color: c })}
                          style={{
                            width: 20,
                            height: 20,
                            borderRadius: '50%',
                            background: c,
                            cursor: 'pointer',
                            border: formData.color === c ? '2.5px solid var(--brand)' : '1px solid #ffffff',
                            boxShadow: '0 1px 3px rgba(0,0,0,0.2)'
                          }}
                        />
                      ))}
                    </div>
                  </div>
                </div>

                {/* Row 5: Deskripsi */}
                <div className="erp-field">
                  <label className="erp-label">Deskripsi / Keterangan Penempatan</label>
                  <textarea
                    className="erp-textarea"
                    rows={2}
                    placeholder="Keterangan fungsi elemen ini pada denah..."
                    value={formData.desc}
                    onChange={e => setFormData({ ...formData, desc: e.target.value })}
                    style={{ fontSize: 12 }}
                  />
                </div>

                {/* Row 6: Live Canvas Preview Box */}
                <div className="erp-field">
                  <label className="erp-label">Preview Tampilan pada Kanvas Denah:</label>
                  <div
                    style={{
                      height: 110,
                      borderRadius: 8,
                      background: 'radial-gradient(var(--border) 1.2px, var(--surface) 1.2px)',
                      backgroundSize: '16px 16px',
                      border: '1px solid var(--border)',
                      display: 'flex',
                      alignItems: 'center',
                      justifyContent: 'center',
                      position: 'relative',
                      overflow: 'hidden'
                    }}
                  >
                    <div
                      style={{
                        width: Math.min(240, formData.defaultWidth),
                        height: Math.min(80, formData.defaultHeight),
                        borderRadius: 6,
                        background: `${formData.color}15`,
                        border: `1.5px dashed ${formData.color}`,
                        display: 'flex',
                        flexDirection: 'column',
                        alignItems: 'center',
                        justifyContent: 'center',
                        padding: 4,
                        boxShadow: '0 2px 8px rgba(0,0,0,0.06)'
                      }}
                    >
                      <span style={{ fontSize: 20 }}>{formData.icon || '🏛️'}</span>
                      <span style={{ fontSize: 11, fontWeight: 800, color: formData.color, textAlign: 'center', marginTop: 2 }}>
                        {formData.label || 'Nama Elemen'}
                      </span>
                      <span style={{ fontSize: 9.5, color: 'var(--text-sub)' }}>
                        {formData.defaultWidth} × {formData.defaultHeight} px
                      </span>
                    </div>
                  </div>
                </div>
              </div>

              {/* Modal Footer */}
              <div className="erp-modal-footer" style={{ flexShrink: 0 }}>
                <button type="button" className="erp-btn" onClick={() => setIsModalOpen(false)}>
                  Batal
                </button>
                <button type="submit" className="erp-btn erp-btn-primary">
                  <Save size={14} />
                  <span>Simpan Elemen Denah</span>
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* ══════════════════════════════════════════════════════════════
          4. MODAL KONFIRMASI HAPUS (Delete Dialog)
         ══════════════════════════════════════════════════════════════ */}
      {deleteTarget && (
        <div className="erp-overlay" style={{ zIndex: 99999 }} onClick={() => setDeleteTarget(null)}>
          <div
            className="erp-modal"
            style={{ maxWidth: 420, zIndex: 100000, padding: 0 }}
            onClick={e => e.stopPropagation()}
          >
            <div className="erp-modal-body" style={{ padding: '24px 20px', textAlign: 'center' }}>
              <div
                style={{
                  width: 48,
                  height: 48,
                  borderRadius: '50%',
                  background: '#fee2e2',
                  color: '#ef4444',
                  display: 'inline-flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                  marginBottom: 12
                }}
              >
                <AlertTriangle size={24} />
              </div>
              <h3 style={{ fontSize: 16, fontWeight: 800, color: 'var(--text-main)', margin: '0 0 8px 0' }}>
                Hapus Elemen Denah?
              </h3>
              <p style={{ fontSize: 12.5, color: 'var(--text-sub)', margin: 0, lineHeight: 1.5 }}>
                Apakah Anda yakin ingin menghapus elemen denah <strong>"{deleteTarget.label}"</strong>?
                Elemen ini tidak akan muncul lagi di pilihan penambahan denah.
              </p>
            </div>
            <div className="erp-modal-footer" style={{ justifyContent: 'center', gap: 10, padding: '12px 20px' }}>
              <button
                type="button"
                className="erp-btn"
                onClick={() => setDeleteTarget(null)}
                style={{ minWidth: 90 }}
              >
                Batal
              </button>
              <button
                type="button"
                className="erp-btn"
                onClick={handleConfirmDelete}
                style={{
                  minWidth: 90,
                  background: '#ef4444',
                  color: '#ffffff',
                  border: 'none',
                  display: 'inline-flex',
                  alignItems: 'center',
                  gap: 6,
                  fontWeight: 700
                }}
              >
                <Trash2 size={13} />
                <span>Hapus Elemen</span>
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

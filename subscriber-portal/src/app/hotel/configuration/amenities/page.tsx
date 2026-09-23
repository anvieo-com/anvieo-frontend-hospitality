'use client';

import React, { useState, useEffect, useCallback, useMemo } from 'react';
import {
  Coffee, Plus, Edit2, Trash2, RefreshCw, Search,
  CheckCircle, AlertCircle, X, Check, Layers, Save,
  Wifi, Wind, Tv, Bath, Shield, Waves, Sparkles,
  Bed, Sun, Briefcase, Shirt, Footprints, Utensils,
  Smartphone, Shuffle
} from 'lucide-react';
import { api } from '@/lib/api';
import { usePerm } from '@/components/PermissionGate';
import LoadingOverlay from '@/components/LoadingOverlay';

interface AmenityItem {
  id: string;
  tenant_id?: string;
  code: string;
  name: string;
  category: string;
  icon_name?: string;
  is_active?: boolean;
  created_at?: string;
}

const CATEGORY_MAP: Record<string, { label: string; chipClass: string; color: string }> = {
  room: { label: 'Fasilitas Kamar', chipClass: 'chip chip-info', color: '#2563eb' },
  bathroom: { label: 'Kamar Mandi', chipClass: 'chip chip-primary', color: '#06b6d4' },
  media: { label: 'Elektronik & Media', chipClass: 'chip chip-warning', color: '#8b5cf6' },
  entertainment: { label: 'Hiburan & Rekreasi', chipClass: 'chip chip-success', color: '#10b981' },
  other: { label: 'Lainnya', chipClass: 'chip chip-secondary', color: '#64748b' }
};

const ICON_OPTIONS = [
  { name: 'Wifi', label: 'Wi-Fi / Internet' },
  { name: 'Wind', label: 'AC / Ventilasi' },
  { name: 'Tv', label: 'Smart TV' },
  { name: 'Bath', label: 'Bathtub / Mandi' },
  { name: 'Coffee', label: 'Minibar / Kettle' },
  { name: 'Shield', label: 'Safety Box' },
  { name: 'Waves', label: 'Kolam / Jacuzzi' },
  { name: 'Sparkles', label: 'Toiletries' },
  { name: 'Bed', label: 'Tempat Tidur' },
  { name: 'Sun', label: 'Balkon / Teras' },
  { name: 'Briefcase', label: 'Meja Kerja' },
  { name: 'Shirt', label: 'Bathrobe' },
  { name: 'Footprints', label: 'Sandal' },
  { name: 'Utensils', label: 'Kitchenette' },
  { name: 'Smartphone', label: 'Telepon' },
];

function renderAmenityIcon(iconName?: string, size = 16) {
  const key = iconName?.toLowerCase() || '';
  switch (key) {
    case 'wifi': return <Wifi size={size} />;
    case 'wind': return <Wind size={size} />;
    case 'tv': return <Tv size={size} />;
    case 'bath': return <Bath size={size} />;
    case 'coffee': return <Coffee size={size} />;
    case 'shield': return <Shield size={size} />;
    case 'waves': return <Waves size={size} />;
    case 'sparkles': return <Sparkles size={size} />;
    case 'bed': return <Bed size={size} />;
    case 'sun': return <Sun size={size} />;
    case 'briefcase': return <Briefcase size={size} />;
    case 'shirt': return <Shirt size={size} />;
    case 'footprints': return <Footprints size={size} />;
    case 'utensils': return <Utensils size={size} />;
    case 'smartphone': return <Smartphone size={size} />;
    default: return <Coffee size={size} />;
  }
}

const defaultForm: Partial<AmenityItem> = {
  code: '',
  name: '',
  category: 'room',
  icon_name: 'Wifi',
  is_active: true,
};

export default function AmenitiesPage() {
  const { canCreate, canUpdate, canDelete } = usePerm('/hotel/configuration/amenities');

  // ── State ──────────────────────────────────────────────────
  const [amenities, setAmenities] = useState<AmenityItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState('');
  const [categoryFilter, setCategoryFilter] = useState('all');
  const [showInactive, setShowInactive] = useState(false);

  // Form / Modal state
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [form, setForm] = useState<Partial<AmenityItem>>(defaultForm);
  const [saving, setSaving] = useState(false);

  // Delete modal state
  const [deleteTarget, setDeleteTarget] = useState<AmenityItem | null>(null);
  const [deleting, setDeleting] = useState(false);

  // Toast
  const [toast, setToast] = useState<{ msg: string; ok: boolean } | null>(null);

  const notify = (msg: string, ok = true) => {
    setToast({ msg, ok });
    setTimeout(() => setToast(null), 3500);
  };

  // ── Fetch Amenities ────────────────────────────────────────
  const fetchAmenities = useCallback(async () => {
    setLoading(true);
    try {
      const queryParams = new URLSearchParams();
      queryParams.set('include_inactive', 'true');
      if (categoryFilter !== 'all') {
        queryParams.set('category', categoryFilter);
      }
      if (search.trim()) {
        queryParams.set('search', search.trim());
      }

      const res = await api.get<AmenityItem[]>(`/hotel-config/amenities?${queryParams.toString()}`);
      setAmenities(Array.isArray(res) ? res : []);
    } catch (err: any) {
      console.error('Failed to load amenities:', err);
      notify('Gagal memuat data room amenities: ' + (err.message || 'Error'), false);
    } finally {
      setLoading(false);
    }
  }, [categoryFilter, search]);

  useEffect(() => {
    fetchAmenities();
  }, [fetchAmenities]);

  // ── Filtered List ──────────────────────────────────────────
  const filtered = useMemo(() => {
    return amenities.filter((item) => {
      if (!showInactive && item.is_active === false) return false;
      return true;
    });
  }, [amenities, showInactive]);

  // ── Handlers ───────────────────────────────────────────────
  const handleOpenCreate = () => {
    setEditingId(null);
    setForm({ ...defaultForm });
    setIsModalOpen(true);
  };

  const handleOpenEdit = (item: AmenityItem) => {
    setEditingId(item.id);
    setForm({
      code: item.code || '',
      name: item.name || '',
      category: item.category || 'room',
      icon_name: item.icon_name || 'Wifi',
      is_active: item.is_active !== false,
    });
    setIsModalOpen(true);
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!form.name?.trim()) {
      notify('Nama fasilitas wajib diisi', false);
      return;
    }

    setSaving(true);
    try {
      const payload = {
        code: form.code?.trim().toUpperCase() || form.name.trim().toUpperCase().replace(/\s+/g, '_').slice(0, 30),
        name: form.name.trim(),
        category: form.category || 'room',
        icon_name: form.icon_name || 'Wifi',
        is_active: form.is_active !== false,
      };

      if (editingId) {
        await api.put(`/hotel-config/amenities/${editingId}`, payload);
        notify('Room amenity berhasil diperbarui');
      } else {
        await api.post('/hotel-config/amenities', payload);
        notify('Room amenity baru berhasil ditambahkan');
      }

      setIsModalOpen(false);
      fetchAmenities();
    } catch (err: any) {
      console.error('Save error:', err);
      notify('Gagal menyimpan: ' + (err.message || 'Error'), false);
    } finally {
      setSaving(false);
    }
  };

  const handleConfirmDelete = async () => {
    if (!deleteTarget) return;
    setDeleting(true);
    try {
      await api.delete(`/hotel-config/amenities/${deleteTarget.id}`);
      notify('Room amenity berhasil dihapus');
      setDeleteTarget(null);
      fetchAmenities();
    } catch (err: any) {
      console.error('Delete error:', err);
      notify('Gagal menghapus: ' + (err.message || 'Error'), false);
    } finally {
      setDeleting(false);
    }
  };

  const handleSeedSamples = async () => {
    try {
      setLoading(true);
      await api.post('/hotel-config/amenities/seed-samples', {});
      notify('Contoh master amenities berhasil dimuat');
      fetchAmenities();
    } catch (err: any) {
      console.error('Seed error:', err);
      notify('Gagal membuat contoh: ' + (err.message || 'Error'), false);
      setLoading(false);
    }
  };

  // ── Render ─────────────────────────────────────────────────
  return (
    <div className="erp-page" style={{ minHeight: '100vh', display: 'flex', flexDirection: 'column', background: 'var(--bg-app, #f8fafc)' }}>

      {/* ══════════════════════════════════════════════════════════ */}
      {/* 1. HEADER / TOPBAR                                         */}
      {/* ══════════════════════════════════════════════════════════ */}
      <header className="erp-topbar" style={{
        padding: '12px 20px',
        borderBottom: '1px solid var(--border, #e2e8f0)',
        background: 'var(--surface, #ffffff)',
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'space-between',
        position: 'sticky',
        top: 0,
        zIndex: 30,
        flexShrink: 0
      }}>
        {/* Left: Icon + Title + Subtitle */}
        <div style={{ display: 'flex', alignItems: 'center', gap: 12 }}>
          <div style={{
            width: 38,
            height: 38,
            borderRadius: 8,
            background: 'rgba(59, 130, 246, 0.1)',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            color: 'var(--brand, #2563eb)',
            flexShrink: 0,
          }}>
            <Coffee size={20} />
          </div>
          <div>
            <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
              <h1 style={{ margin: 0, fontSize: 16, fontWeight: 700, color: 'var(--text-main, #0f172a)' }}>
                Master Data Room Amenities
              </h1>
              <span className="chip chip-info" style={{ fontSize: 10, fontWeight: 700, padding: '2px 8px', borderRadius: 5 }}>
                Fasilitas Kamar
              </span>
            </div>
            <div style={{ fontSize: 11.5, color: 'var(--text-sub, #64748b)', marginTop: 1 }}>
              Master fasilitas kamar, kelengkapan elektronik, dan amenities kamar mandi
            </div>
          </div>
        </div>

        {/* Right: Action Buttons */}
        <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
          <button
            type="button"
            className="erp-btn"
            onClick={fetchAmenities}
            disabled={loading}
            title="Muat Ulang Data (Refresh)"
            style={{ display: 'inline-flex', alignItems: 'center', gap: 6, height: 34, padding: '0 12px', fontSize: 12.5 }}
          >
            <RefreshCw size={14} className={loading ? 'animate-spin' : ''} />
            <span>Muat Ulang</span>
          </button>
          {canCreate && (
            <button
              type="button"
              className="erp-btn erp-btn-primary"
              onClick={handleOpenCreate}
              title="Tambah Room Amenities"
              style={{
                display: 'inline-flex',
                alignItems: 'center',
                gap: 6,
                height: 34,
                padding: '0 16px',
                fontWeight: 600,
                fontSize: 12.5
              }}
            >
              <Plus size={14} />
              <span>Tambah Room Amenities</span>
            </button>
          )}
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
          boxShadow: '0 4px 14px rgba(0,0,0,0.18)',
        }}>
          {toast.ok ? <CheckCircle size={16} /> : <AlertCircle size={16} />}
          <span>{toast.msg}</span>
        </div>
      )}

      {/* Loading Overlay */}
      {loading && <LoadingOverlay />}

      {/* ══════════════════════════════════════════════════════════ */}
      {/* 2. MAIN BODY (FLUSH ZERO-GAP PMS STANDARD)                  */}
      {/* ══════════════════════════════════════════════════════════ */}
      <main className="erp-scroll" style={{
        flex: 1,
        display: 'flex',
        flexDirection: 'column',
        height: 'calc(100vh - 64px)',
        overflow: 'hidden',
        padding: 0
      }}>

        {/* ── A. SEARCH & FILTER TOOLBAR (FLUSH TOP) ── */}
        <div style={{
          padding: '10px 16px',
          borderBottom: '1px solid var(--border)',
          background: 'var(--surface)',
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'space-between',
          gap: 12,
          flexWrap: 'wrap',
          flexShrink: 0
        }}>
          {/* Left: Search Input + Category Filter */}
          <div style={{ display: 'flex', alignItems: 'center', gap: 10, flexWrap: 'wrap' }}>
            {/* Search Input */}
            <div style={{ position: 'relative', width: 260 }}>
              <Search size={13} style={{ position: 'absolute', left: 9, top: '50%', transform: 'translateY(-50%)', color: 'var(--text-faint)', pointerEvents: 'none' }} />
              <input
                type="text"
                className="erp-input"
                placeholder="Cari kode, nama fasilitas..."
                value={search}
                onChange={e => setSearch(e.target.value)}
                style={{ height: 32, paddingLeft: 30, paddingRight: search ? 28 : 10, fontSize: 12, width: '100%' }}
              />
              {search && (
                <button
                  type="button"
                  onClick={() => setSearch('')}
                  title="Bersihkan pencarian"
                  style={{ position: 'absolute', right: 7, top: '50%', transform: 'translateY(-50%)', background: 'none', border: 'none', cursor: 'pointer', color: 'var(--text-faint)', display: 'flex', padding: 0 }}
                >
                  <X size={12} />
                </button>
              )}
            </div>

            {/* Category Select */}
            <div style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
              <label style={{ fontSize: 12, fontWeight: 600, color: 'var(--text-sub)' }}>
                Kategori:
              </label>
              <select
                className="erp-select"
                value={categoryFilter}
                onChange={e => setCategoryFilter(e.target.value)}
                style={{ height: 32, fontSize: 12, minWidth: 160 }}
              >
                <option value="all">Semua Kategori</option>
                <option value="room">Fasilitas Kamar</option>
                <option value="bathroom">Kamar Mandi</option>
                <option value="media">Elektronik &amp; Media</option>
                <option value="entertainment">Hiburan &amp; Rekreasi</option>
                <option value="other">Lainnya</option>
              </select>
            </div>

            {/* Inactive Toggle */}
            <label style={{
              display: 'inline-flex',
              alignItems: 'center',
              gap: 6,
              fontSize: 12,
              fontWeight: 600,
              color: 'var(--text-main)',
              cursor: 'pointer',
              userSelect: 'none',
              padding: '0 10px',
              height: 32,
              borderRadius: 6,
              background: showInactive ? 'rgba(239, 68, 68, 0.08)' : 'var(--surface-hover)',
              border: showInactive ? '1px solid rgba(239, 68, 68, 0.3)' : '1px solid var(--border)',
              transition: 'all 0.15s ease',
            }}>
              <input
                type="checkbox"
                checked={showInactive}
                onChange={e => setShowInactive(e.target.checked)}
                style={{ width: 14, height: 14, accentColor: '#ef4444', cursor: 'pointer' }}
              />
              <span>Tampilkan Nonaktif ({amenities.filter(a => a.is_active === false).length})</span>
            </label>
          </div>

          {/* Right: Record info + Seed Helper */}
          <div style={{ display: 'flex', alignItems: 'center', gap: 10, fontSize: 12, color: 'var(--text-sub)' }}>
            {amenities.length < 5 && (
              <button
                type="button"
                className="erp-btn"
                onClick={handleSeedSamples}
                style={{ height: 30, fontSize: 11.5, display: 'inline-flex', alignItems: 'center', gap: 5, padding: '0 10px' }}
                title="Muat 14 fasilitas standar hotel bintang 5"
              >
                <Shuffle size={12} color="var(--brand)" />
                <span>Isi Standar Bintang 5</span>
              </button>
            )}
            <span>
              Total <strong>{filtered.length}</strong> fasilitas
            </span>
          </div>
        </div>

        {/* ── B. DATA TABLE (FLUSH ZERO-GAP, STICKY THEAD) ── */}
        <div className="erp-table-scroll" style={{ flex: 1, minHeight: 0, overflow: 'auto', background: 'var(--surface)' }}>
          <table className="erp-table" style={{ width: '100%', borderCollapse: 'collapse', fontSize: 12 }}>
            <thead>
              <tr style={{ background: 'var(--surface-hover)', position: 'sticky', top: 0, zIndex: 20, borderBottom: '1px solid var(--border)' }}>
                <th style={{ width: 110, textAlign: 'left', padding: '10px 14px', fontWeight: 700 }}>Kode</th>
                <th style={{ minWidth: 220, textAlign: 'left', padding: '10px 14px', fontWeight: 700 }}>Nama Fasilitas / Amenities</th>
                <th style={{ width: 160, textAlign: 'left', padding: '10px 14px', fontWeight: 700 }}>Kategori</th>
                <th style={{ width: 130, textAlign: 'center', padding: '10px 14px', fontWeight: 700 }}>Ikon</th>
                <th style={{ width: 95, textAlign: 'center', padding: '10px 14px', fontWeight: 700 }}>Status</th>
                <th style={{ width: 95, textAlign: 'center', padding: '10px 14px', fontWeight: 700 }}>Aksi</th>
              </tr>
            </thead>
            <tbody>
              {loading && amenities.length === 0 ? (
                <tr>
                  <td colSpan={6} style={{ textAlign: 'center', padding: 48, color: 'var(--text-sub)' }}>
                    <RefreshCw size={22} className="animate-spin" style={{ margin: '0 auto 10px', display: 'block', color: 'var(--brand)' }} />
                    <span>Memuat data room amenities...</span>
                  </td>
                </tr>
              ) : filtered.length === 0 ? (
                <tr>
                  <td colSpan={6} style={{ textAlign: 'center', padding: 56, color: 'var(--text-sub)' }}>
                    <Coffee size={36} style={{ margin: '0 auto 12px auto', display: 'block', opacity: 0.3 }} />
                    <div style={{ fontSize: 14, fontWeight: 700, color: 'var(--text-main, #0f172a)', marginBottom: 4 }}>
                      Belum Ada Room Amenities
                    </div>
                    <div style={{ fontSize: 12, marginBottom: 16 }}>
                      Daftarkan fasilitas kamar seperti Wi-Fi, AC, Smart TV, Bathtub, dan Minibar.
                    </div>
                    <div style={{ display: 'flex', gap: 10, justifyContent: 'center' }}>
                      <button
                        type="button"
                        className="erp-btn erp-btn-primary"
                        onClick={handleSeedSamples}
                        style={{ fontSize: 12, height: 34 }}
                      >
                        <Shuffle size={13} />
                        <span>Isi 14 Contoh Standar Hotel</span>
                      </button>
                      <button
                        type="button"
                        className="erp-btn"
                        onClick={handleOpenCreate}
                        style={{ fontSize: 12, height: 34 }}
                      >
                        <Plus size={13} />
                        <span>Tambah Fasilitas Baru</span>
                      </button>
                    </div>
                  </td>
                </tr>
              ) : (
                filtered.map((item) => {
                  const catInfo = CATEGORY_MAP[item.category] || CATEGORY_MAP.other;
                  return (
                    <tr
                      key={item.id}
                      style={{
                        borderBottom: '1px solid var(--border)',
                        opacity: item.is_active === false ? 0.6 : 1,
                        transition: 'background 0.1s ease'
                      }}
                      onMouseEnter={e => e.currentTarget.style.background = 'var(--surface-hover)'}
                      onMouseLeave={e => e.currentTarget.style.background = 'transparent'}
                    >
                      {/* Kode */}
                      <td style={{ padding: '9px 14px' }}>
                        <span style={{
                          fontFamily: 'monospace',
                          fontWeight: 700,
                          fontSize: 11.5,
                          padding: '2px 7px',
                          background: 'rgba(59, 130, 246, 0.08)',
                          color: '#2563eb',
                          borderRadius: 4,
                          border: '1px solid rgba(59, 130, 246, 0.2)',
                          whiteSpace: 'nowrap',
                        }}>
                          {item.code || '—'}
                        </span>
                      </td>

                      {/* Nama Fasilitas */}
                      <td style={{ padding: '9px 14px' }}>
                        <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                          <div style={{
                            width: 28,
                            height: 28,
                            borderRadius: 6,
                            background: 'var(--surface-hover)',
                            border: '1px solid var(--border)',
                            display: 'flex',
                            alignItems: 'center',
                            justifyContent: 'center',
                            color: catInfo.color,
                            flexShrink: 0
                          }}>
                            {renderAmenityIcon(item.icon_name, 15)}
                          </div>
                          <span style={{ fontWeight: 600, color: 'var(--text-main, #0f172a)', fontSize: 13 }}>
                            {item.name}
                          </span>
                        </div>
                      </td>

                      {/* Kategori */}
                      <td style={{ padding: '9px 14px' }}>
                        <span className={catInfo.chipClass} style={{ fontSize: 11, fontWeight: 600 }}>
                          {catInfo.label}
                        </span>
                      </td>

                      {/* Ikon Preview */}
                      <td style={{ padding: '9px 14px', textAlign: 'center' }}>
                        <div style={{ display: 'inline-flex', alignItems: 'center', gap: 6, fontSize: 11.5, color: 'var(--text-sub)', fontFamily: 'monospace' }}>
                          {renderAmenityIcon(item.icon_name, 14)}
                          <span>{item.icon_name || 'Wifi'}</span>
                        </div>
                      </td>

                      {/* Status */}
                      <td style={{ padding: '9px 14px', textAlign: 'center' }}>
                        {item.is_active !== false ? (
                          <span className="chip chip-success" style={{ fontSize: 11 }}>Aktif</span>
                        ) : (
                          <span className="chip chip-secondary" style={{ fontSize: 11 }}>Nonaktif</span>
                        )}
                      </td>

                      {/* Aksi */}
                      <td style={{ padding: '9px 10px', textAlign: 'center', whiteSpace: 'nowrap' }}>
                        <div style={{ display: 'inline-flex', alignItems: 'center', gap: 4 }}>
                          {canUpdate && (
                            <button
                              type="button"
                              onClick={() => handleOpenEdit(item)}
                              title="Edit Room Amenity"
                              style={{
                                background: 'none', border: 'none', cursor: 'pointer',
                                padding: '4px 6px', borderRadius: 5,
                                color: 'var(--text-faint, #94a3b8)',
                                display: 'inline-flex', alignItems: 'center',
                                transition: 'color 0.15s, background 0.15s'
                              }}
                              onMouseEnter={e => { e.currentTarget.style.color = 'var(--brand, #2563eb)'; e.currentTarget.style.background = 'rgba(37,99,235,0.08)'; }}
                              onMouseLeave={e => { e.currentTarget.style.color = 'var(--text-faint, #94a3b8)'; e.currentTarget.style.background = 'none'; }}
                            >
                              <Edit2 size={14} />
                            </button>
                          )}
                          {canDelete && (
                            <button
                              type="button"
                              onClick={() => setDeleteTarget(item)}
                              title="Hapus Room Amenity"
                              style={{
                                background: 'none', border: 'none', cursor: 'pointer',
                                padding: '4px 6px', borderRadius: 5,
                                color: 'var(--text-faint, #94a3b8)',
                                display: 'inline-flex', alignItems: 'center',
                                transition: 'color 0.15s, background 0.15s'
                              }}
                              onMouseEnter={e => { e.currentTarget.style.color = '#ef4444'; e.currentTarget.style.background = 'rgba(239,68,68,0.08)'; }}
                              onMouseLeave={e => { e.currentTarget.style.color = 'var(--text-faint, #94a3b8)'; e.currentTarget.style.background = 'none'; }}
                            >
                              <Trash2 size={14} />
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

        {/* ── C. STICKY FOOTER STATUS BAR ── */}
        <div className="erp-status-footer" style={{
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'space-between',
          padding: '9px 16px',
          fontSize: 12,
          color: 'var(--text-sub)',
          borderTop: '1px solid var(--border)',
          background: 'var(--surface)',
          flexShrink: 0
        }}>
          <div>
            Total <strong>{amenities.length}</strong> Room Amenities Terdaftar ({amenities.filter(a => a.is_active !== false).length} Aktif)
          </div>
          <div style={{ fontSize: 11, color: 'var(--text-faint)' }}>
            Klik ikon pensil untuk memperbarui &nbsp;&middot;&nbsp; Modul Konfigurasi Master Fasilitas
          </div>
        </div>

      </main>

      {/* ══════════════════════════════════════════════════════════════ */}
      {/* 3. MODAL DIALOG: TAMBAH / EDIT AMENITY                         */}
      {/* ══════════════════════════════════════════════════════════════ */}
      {isModalOpen && (
        <div style={{
          position: 'fixed',
          inset: 0,
          background: 'rgba(15, 23, 42, 0.65)',
          backdropFilter: 'blur(4px)',
          zIndex: 10000,
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'center',
          padding: 16
        }}>
          <div
            className="erp-modal"
            style={{
              width: '100%',
              maxWidth: 520,
              background: 'var(--surface, #ffffff)',
              borderRadius: 8,
              boxShadow: '0 25px 50px -12px rgba(0, 0, 0, 0.35)',
              overflow: 'hidden',
              border: '1px solid var(--border, #cbd5e1)'
            }}
          >
            {/* Modal Header */}
            <div style={{
              padding: '12px 18px',
              borderBottom: '1px solid var(--border, #e2e8f0)',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'space-between',
              background: 'linear-gradient(to right, rgba(37, 99, 235, 0.06), transparent)'
            }}>
              <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                <Coffee size={18} style={{ color: 'var(--brand, #2563eb)' }} />
                <h3 style={{ margin: 0, fontSize: 15, fontWeight: 700, color: 'var(--text-main, #0f172a)' }}>
                  {editingId ? 'Edit Room Amenity' : 'Tambah Room Amenity Baru'}
                </h3>
              </div>
              <button
                type="button"
                onClick={() => setIsModalOpen(false)}
                title="Tutup Modal"
                style={{
                  width: 32, height: 32, minWidth: 32, minHeight: 32,
                  borderRadius: 7, border: '1px solid var(--border)',
                  display: 'inline-flex', alignItems: 'center', justifyContent: 'center',
                  background: 'var(--surface)', color: 'var(--text-main)', cursor: 'pointer'
                }}
              >
                <X size={16} />
              </button>
            </div>

            {/* Modal Form */}
            <form onSubmit={handleSubmit} style={{ padding: '18px 20px', display: 'flex', flexDirection: 'column', gap: 14 }}>
              
              {/* Row: Kode & Nama */}
              <div style={{ display: 'grid', gridTemplateColumns: '1fr 2fr', gap: 12 }}>
                <div className="erp-field">
                  <label style={{ fontSize: 12, fontWeight: 600, color: 'var(--text-sub, #475569)', marginBottom: 4, display: 'block' }}>
                    Kode Fasilitas
                  </label>
                  <input
                    type="text"
                    className="erp-input"
                    placeholder="e.g. WIFI, AC, TV"
                    value={form.code || ''}
                    onChange={e => setForm({ ...form, code: e.target.value.toUpperCase() })}
                    style={{ height: 32, fontSize: 12, width: '100%', fontFamily: 'monospace', fontWeight: 700 }}
                  />
                </div>

                <div className="erp-field">
                  <label style={{ fontSize: 12, fontWeight: 600, color: 'var(--text-sub, #475569)', marginBottom: 4, display: 'block' }}>
                    Nama Fasilitas <span style={{ color: '#ef4444' }}>*</span>
                  </label>
                  <input
                    type="text"
                    required
                    className="erp-input"
                    placeholder="e.g. High-Speed Wi-Fi, Bathtub"
                    value={form.name || ''}
                    onChange={e => setForm({ ...form, name: e.target.value })}
                    style={{ height: 32, fontSize: 12, width: '100%', fontWeight: 600 }}
                  />
                </div>
              </div>

              {/* Kategori Field */}
              <div className="erp-field">
                <label style={{ fontSize: 12, fontWeight: 600, color: 'var(--text-sub, #475569)', marginBottom: 4, display: 'block' }}>
                  Kategori
                </label>
                <select
                  className="erp-select"
                  value={form.category || 'room'}
                  onChange={e => setForm({ ...form, category: e.target.value })}
                  style={{ height: 32, fontSize: 12, width: '100%' }}
                >
                  <option value="room">Fasilitas Kamar (Room)</option>
                  <option value="bathroom">Kamar Mandi (Bathroom)</option>
                  <option value="media">Elektronik &amp; Media (Smart TV, Audio, Wi-Fi)</option>
                  <option value="entertainment">Hiburan &amp; Rekreasi (Pool, Jacuzzi, Game)</option>
                  <option value="other">Lainnya (Other)</option>
                </select>
              </div>

              {/* Pilihan Ikon */}
              <div className="erp-field">
                <label style={{ fontSize: 12, fontWeight: 600, color: 'var(--text-sub, #475569)', marginBottom: 6, display: 'block' }}>
                  Pilih Ikon Representasi
                </label>
                <div style={{ display: 'grid', gridTemplateColumns: 'repeat(5, 1fr)', gap: 8, maxHeight: 140, overflowY: 'auto', padding: 4 }}>
                  {ICON_OPTIONS.map(opt => {
                    const isSelected = (form.icon_name || '').toLowerCase() === opt.name.toLowerCase();
                    return (
                      <button
                        key={opt.name}
                        type="button"
                        onClick={() => setForm({ ...form, icon_name: opt.name })}
                        style={{
                          display: 'flex',
                          flexDirection: 'column',
                          alignItems: 'center',
                          gap: 4,
                          padding: '8px 4px',
                          borderRadius: 6,
                          border: isSelected ? '2px solid var(--brand, #2563eb)' : '1px solid var(--border)',
                          background: isSelected ? 'rgba(37, 99, 235, 0.08)' : 'var(--surface)',
                          cursor: 'pointer',
                          color: isSelected ? 'var(--brand, #2563eb)' : 'var(--text-main)',
                          transition: 'all 0.15s'
                        }}
                      >
                        {renderAmenityIcon(opt.name, 18)}
                        <span style={{ fontSize: 10, textAlign: 'center', lineHeight: 1.1 }}>{opt.label}</span>
                      </button>
                    );
                  })}
                </div>
              </div>

              {/* Status Aktif Toggle */}
              <label style={{
                display: 'inline-flex',
                alignItems: 'center',
                gap: 8,
                fontSize: 12.5,
                fontWeight: 600,
                color: 'var(--text-main, #0f172a)',
                cursor: 'pointer',
                userSelect: 'none',
                marginTop: 4
              }}>
                <input
                  type="checkbox"
                  checked={form.is_active !== false}
                  onChange={e => setForm({ ...form, is_active: e.target.checked })}
                  style={{
                    width: 16,
                    height: 16,
                    accentColor: 'var(--brand, #2563eb)',
                    cursor: 'pointer'
                  }}
                />
                <span>Status Fasilitas Aktif</span>
              </label>

              {/* Footer Buttons */}
              <div style={{
                marginTop: 10,
                paddingTop: 14,
                borderTop: '1px solid var(--border, #e2e8f0)',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'flex-end',
                gap: 10
              }}>
                <button
                  type="button"
                  className="erp-btn"
                  onClick={() => setIsModalOpen(false)}
                  disabled={saving}
                  style={{ height: 34, padding: '0 16px', fontSize: 12.5 }}
                >
                  Batal
                </button>
                <button
                  type="submit"
                  disabled={saving}
                  className="erp-btn erp-btn-primary"
                  style={{
                    height: 34,
                    padding: '0 18px',
                    fontSize: 12.5,
                    background: 'var(--brand, #2563eb)',
                    color: '#ffffff',
                    fontWeight: 600,
                    display: 'flex',
                    alignItems: 'center',
                    gap: 6
                  }}
                >
                  {saving && <RefreshCw size={14} className="animate-spin" />}
                  {editingId ? 'Perbarui Amenity' : 'Simpan Amenity Baru'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* ══════════════════════════════════════════════════════════════ */}
      {/* 4. DIALOG KONFIRMASI HAPUS                                    */}
      {/* ══════════════════════════════════════════════════════════════ */}
      {deleteTarget && (
        <div style={{
          position: 'fixed',
          inset: 0,
          background: 'rgba(15, 23, 42, 0.65)',
          backdropFilter: 'blur(4px)',
          zIndex: 10000,
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'center',
          padding: 16
        }}>
          <div
            className="erp-modal"
            style={{
              width: '100%',
              maxWidth: 420,
              borderRadius: 8,
              background: 'var(--surface, #ffffff)',
              padding: 20,
              boxShadow: '0 20px 25px -5px rgba(0, 0, 0, 0.25)'
            }}
          >
            <div style={{ display: 'flex', alignItems: 'center', gap: 12, marginBottom: 12 }}>
              <div style={{
                width: 38,
                height: 38,
                borderRadius: '50%',
                background: 'rgba(239, 68, 68, 0.1)',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                color: '#ef4444'
              }}>
                <Trash2 size={18} />
              </div>
              <div>
                <h3 style={{ margin: 0, fontSize: 15, fontWeight: 700, color: 'var(--text-main, #0f172a)' }}>
                  Hapus Room Amenity?
                </h3>
                <span style={{ fontSize: 11.5, color: 'var(--text-sub, #64748b)' }}>
                  Tindakan ini tidak dapat dibatalkan.
                </span>
              </div>
            </div>

            <p style={{ fontSize: 12.5, color: 'var(--text-main, #334155)', margin: '12px 0 20px 0', lineHeight: 1.5 }}>
              Yakin ingin menghapus fasilitas <strong>{deleteTarget.name}</strong> ({deleteTarget.code})?
            </p>

            <div style={{ display: 'flex', justifyContent: 'flex-end', gap: 10 }}>
              <button
                type="button"
                className="erp-btn"
                onClick={() => setDeleteTarget(null)}
                disabled={deleting}
                style={{ height: 34, padding: '0 16px', fontSize: 12.5 }}
              >
                Batal
              </button>
              <button
                type="button"
                onClick={handleConfirmDelete}
                disabled={deleting}
                style={{
                  height: 34,
                  padding: '0 18px',
                  fontSize: 12.5,
                  background: '#ef4444',
                  color: '#ffffff',
                  fontWeight: 600,
                  borderRadius: 6,
                  border: 'none',
                  cursor: 'pointer',
                  display: 'flex',
                  alignItems: 'center',
                  gap: 6
                }}
              >
                {deleting && <RefreshCw size={14} className="animate-spin" />}
                Hapus Amenity
              </button>
            </div>
          </div>
        </div>
      )}

    </div>
  );
}

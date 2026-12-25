'use client';

import React, { useState, useEffect, useMemo } from 'react';
import {
  Folder, Plus, RefreshCw, Search, Edit2, Trash2, CheckCircle,
  AlertCircle, X, Save, Eye
} from 'lucide-react';
import { api } from '@/lib/api';
import LoadingOverlay from '@/components/LoadingOverlay';

interface ItemCategory {
  id: string;
  alias: string;
  category_name: string;
  description?: string;
  is_active: boolean;
  sort_order: number;
}

export default function LaundryCategoriesPage() {
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [toast, setToast] = useState<{ ok: boolean; msg: string } | null>(null);

  const [categories, setCategories] = useState<ItemCategory[]>([]);
  const [search, setSearch] = useState('');

  // Modal
  const [showModal, setShowModal] = useState(false);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [alias, setAlias] = useState('');
  const [categoryName, setCategoryName] = useState('');
  const [description, setDescription] = useState('');
  const [sortOrder, setSortOrder] = useState(0);
  const [viewCategory, setViewCategory] = useState<ItemCategory | null>(null);

  const notify = (msg: string, ok = true) => {
    setToast({ ok, msg });
    setTimeout(() => setToast(null), 4000);
  };

  const fetchCategories = async () => {
    setLoading(true);
    try {
      const data = await api.get('/hotel/laundry/categories');
      setCategories(data || []);
    } catch (err: any) {
      console.error('Failed to load categories:', err);
      notify(err?.message || 'Gagal memuat kategori item laundry.', false);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchCategories();
  }, []);

  const filtered = useMemo(() => {
    return categories.filter(c => {
      return search === '' ||
        c.category_name.toLowerCase().includes(search.toLowerCase()) ||
        c.alias.toLowerCase().includes(search.toLowerCase());
    });
  }, [categories, search]);

  const handleOpenCreate = () => {
    setEditingId(null);
    setAlias('');
    setCategoryName('');
    setDescription('');
    setSortOrder(categories.length + 1);
    setShowModal(true);
  };

  const handleOpenEdit = (c: ItemCategory) => {
    setEditingId(c.id);
    setAlias(c.alias);
    setCategoryName(c.category_name);
    setDescription(c.description || '');
    setSortOrder(c.sort_order);
    setShowModal(true);
  };

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!alias.trim() || !categoryName.trim()) {
      notify('Alias dan Nama Kategori wajib diisi.', false);
      return;
    }
    setSaving(true);
    try {
      const payload = {
        alias: alias.trim().toUpperCase(),
        category_name: categoryName.trim(),
        description: description.trim() || null,
        is_active: true,
        sort_order: sortOrder
      };

      if (editingId) {
        await api.put(`/hotel/laundry/categories/${editingId}`, payload);
        notify('Kategori item berhasil diperbarui.');
      } else {
        await api.post('/hotel/laundry/categories', payload);
        notify('Kategori baru berhasil ditambahkan.');
      }
      setShowModal(false);
      fetchCategories();
    } catch (err: any) {
      notify(err?.message || 'Gagal menyimpan kategori.', false);
    } finally {
      setSaving(false);
    }
  };

  const handleDelete = async (id: string, name: string) => {
    if (!confirm(`Hapus kategori "${name}"?`)) return;
    try {
      await api.delete(`/hotel/laundry/categories/${id}`);
      notify('Kategori berhasil dihapus.');
      fetchCategories();
    } catch (err: any) {
      notify(err?.message || 'Gagal menghapus kategori.', false);
    }
  };

  return (
    <div className="erp-page">
      <LoadingOverlay loading={loading} text="Memuat kategori pakaian & linen..." />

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
            gap: 8,
            padding: '10px 16px',
            borderRadius: 8,
            background: toast.ok ? '#10b981' : '#ef4444',
            color: '#fff',
            fontWeight: 600,
            fontSize: 13,
            boxShadow: '0 4px 12px rgba(0,0,0,0.15)',
          }}
        >
          {toast.ok ? <CheckCircle size={16} /> : <AlertCircle size={16} />}
          <span>{toast.msg}</span>
        </div>
      )}

      {/* Top Bar */}
      <div className="erp-topbar">
        <div>
          <div className="erp-topbar-title" style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
            <Folder size={18} color="var(--brand, #2563eb)" />
            <span>Master Kategori Barang (Item Category)</span>
          </div>
          <div className="erp-topbar-sub">
            Master Data &middot; Laundry &middot; Pengelompokan Pakaian Pria, Wanita, Anak, Linen Kamar &amp; Seragam
          </div>
        </div>
        <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
          <button className="erp-btn" onClick={fetchCategories} title="Refresh">
            <RefreshCw size={14} /> Refresh
          </button>
          <button className="erp-btn erp-btn-primary" onClick={handleOpenCreate} style={{ fontWeight: 700 }}>
            <Plus size={14} /> Tambah Kategori
          </button>
        </div>
      </div>

      <div className="erp-scroll">
        <div className="erp-card" style={{ padding: '12px 16px', marginBottom: 16 }}>
          <div style={{ position: 'relative', maxWidth: 360 }}>
            <Search size={14} style={{ position: 'absolute', left: 12, top: '50%', transform: 'translateY(-50%)', color: 'var(--text-faint)' }} />
            <input
              className="erp-input"
              style={{ paddingLeft: 34, fontSize: 12 }}
              placeholder="Cari alias atau nama kategori..."
              value={search}
              onChange={e => setSearch(e.target.value)}
            />
          </div>
        </div>

        <div className="erp-card">
          <div className="erp-card-header">
            <span style={{ fontWeight: 700, fontSize: 13 }}>Daftar Kategori Pakaian &amp; Linen ({filtered.length})</span>
          </div>

          <div style={{ overflowX: 'auto' }}>
            <table className="erp-table">
              <thead>
                <tr>
                  <th style={{ width: 120 }}>Alias</th>
                  <th style={{ minWidth: 200 }}>Nama Kategori</th>
                  <th>Keterangan / Deskripsi</th>
                  <th style={{ width: 135, textAlign: 'right', whiteSpace: 'nowrap' }}>Aksi</th>
                </tr>
              </thead>
              <tbody>
                {filtered.length === 0 ? (
                  <tr>
                    <td colSpan={4} style={{ textAlign: 'center', padding: 40, color: 'var(--text-faint)' }}>
                      Belum ada kategori yang terdaftar.
                    </td>
                  </tr>
                ) : (
                  filtered.map(c => (
                    <tr key={c.id}>
                      <td style={{ fontFamily: 'monospace', fontWeight: 800, color: 'var(--brand)' }}>
                        {c.alias}
                      </td>
                      <td style={{ fontWeight: 600, fontSize: 12.5 }}>
                        {c.category_name}
                      </td>
                      <td style={{ fontSize: 11.5, color: 'var(--text-sub)' }}>
                        {c.description || '-'}
                      </td>
                      <td style={{ textAlign: 'right', whiteSpace: 'nowrap' }}>
                        <div style={{ display: 'inline-flex', alignItems: 'center', gap: 4 }}>
                          <button
                            className="erp-btn"
                            style={{ height: 24, padding: '0 6px', fontSize: 10.5, display: 'inline-flex', alignItems: 'center', gap: 3, whiteSpace: 'nowrap' }}
                            onClick={() => setViewCategory(c)}
                            title="Lihat Detail (View)"
                          >
                            <Eye size={11} /> View
                          </button>
                          <button
                            className="erp-btn"
                            style={{ height: 24, padding: '0 6px', fontSize: 10.5, display: 'inline-flex', alignItems: 'center', gap: 3, whiteSpace: 'nowrap' }}
                            onClick={() => handleOpenEdit(c)}
                            title="Edit (Update)"
                          >
                            <Edit2 size={11} /> Edit
                          </button>
                          <button
                            className="erp-btn erp-btn-danger"
                            style={{ height: 24, padding: '0 6px', fontSize: 10.5, display: 'inline-flex', alignItems: 'center', gap: 3, whiteSpace: 'nowrap' }}
                            onClick={() => handleDelete(c.id, c.category_name)}
                            title="Hapus (Delete)"
                          >
                            <Trash2 size={11} />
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

      {/* DRAWER VIEW DETAIL KATEGORI (RIGHT SLIDER) */}
      {viewCategory && (
        <div className="erp-drawer-overlay" onClick={() => setViewCategory(null)} style={{ zIndex: 9999 }}>
          <div className="erp-drawer" style={{ width: '540px', maxWidth: '95vw' }} onClick={e => e.stopPropagation()}>
            <div className="erp-drawer-header">
              <div style={{ display: 'flex', alignItems: 'center', gap: 8, fontSize: 16, fontWeight: 700 }}>
                <Eye size={16} color="var(--brand)" />
                <span>Detail Kategori: {viewCategory.category_name}</span>
              </div>
              <button className="erp-drawer-close" onClick={() => setViewCategory(null)} title="Tutup Slider">&times;</button>
            </div>
            <div className="erp-drawer-body" style={{ display: 'flex', flexDirection: 'column', gap: 14, overflowY: 'auto', padding: '20px', fontSize: 12 }}>
              <div style={{ padding: '12px 14px', background: 'var(--surface-hover)', borderRadius: 6, display: 'flex', flexDirection: 'column', gap: 8 }}>
                <div><span style={{ color: 'var(--text-muted)' }}>Nama Kategori:</span> <strong>{viewCategory.category_name}</strong></div>
                <div><span style={{ color: 'var(--text-muted)' }}>Alias:</span> <strong>{viewCategory.alias}</strong></div>
                <div><span style={{ color: 'var(--text-muted)' }}>Urutan Tampilan:</span> <strong>{viewCategory.sort_order}</strong></div>
                <div><span style={{ color: 'var(--text-muted)' }}>Deskripsi:</span> <div style={{ marginTop: 2 }}>{viewCategory.description || '-'}</div></div>
              </div>
            </div>
            <div className="erp-drawer-footer" style={{ display: 'flex', justifyContent: 'flex-end', gap: 8 }}>
              <button
                type="button"
                className="erp-btn"
                onClick={() => {
                  handleOpenEdit(viewCategory);
                  setViewCategory(null);
                }}
              >
                <Edit2 size={13} /> Edit Kategori
              </button>
              <button
                type="button"
                className="erp-btn erp-btn-secondary"
                onClick={() => setViewCategory(null)}
              >
                Tutup
              </button>
            </div>
          </div>
        </div>
      )}

      {/* DRAWER CREATE / EDIT KATEGORI (RIGHT SLIDER) */}
      {showModal && (
        <div className="erp-drawer-overlay" onClick={() => setShowModal(false)} style={{ zIndex: 9999 }}>
          <div className="erp-drawer" style={{ width: '540px', maxWidth: '95vw' }} onClick={e => e.stopPropagation()}>
            <div className="erp-drawer-header">
              <div style={{ fontSize: 16, fontWeight: 700 }}>
                {editingId ? 'Edit Kategori Item' : 'Tambah Kategori Item Baru'}
              </div>
              <button className="erp-drawer-close" onClick={() => setShowModal(false)} title="Tutup Slider">&times;</button>
            </div>
            <form onSubmit={handleSave} style={{ display: 'flex', flexDirection: 'column', flex: 1, minHeight: 0 }}>
              <div className="erp-drawer-body" style={{ overflowY: 'auto', padding: '20px' }}>
                <div className="erp-form-row">
                  <div className="erp-field">
                    <label className="erp-label">Alias (Singkatan) *</label>
                    <input
                      className="erp-input"
                      value={alias}
                      onChange={e => setAlias(e.target.value)}
                      placeholder="Contoh: MEN, WMN, BED"
                      required
                    />
                  </div>
                  <div className="erp-field">
                    <label className="erp-label">Urutan</label>
                    <input
                      type="number"
                      className="erp-input"
                      value={sortOrder}
                      onChange={e => setSortOrder(parseInt(e.target.value) || 0)}
                    />
                  </div>
                </div>

                <div className="erp-field">
                  <label className="erp-label">Nama Kategori *</label>
                  <input
                    className="erp-input"
                    value={categoryName}
                    onChange={e => setCategoryName(e.target.value)}
                    placeholder="Contoh: Pakaian Pria (Men's Wear)"
                    required
                  />
                </div>

                <div className="erp-field">
                  <label className="erp-label">Deskripsi</label>
                  <input
                    className="erp-input"
                    value={description}
                    onChange={e => setDescription(e.target.value)}
                    placeholder="Keterangan jenis pakaian di dalam kategori ini..."
                  />
                </div>
              </div>
              <div className="erp-drawer-footer">
                <button type="button" className="erp-btn" onClick={() => setShowModal(false)}>Batal</button>
                <button type="submit" className="erp-btn erp-btn-primary" disabled={saving}>
                  <Save size={14} /> {saving ? 'Menyimpan...' : 'Simpan Kategori'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}

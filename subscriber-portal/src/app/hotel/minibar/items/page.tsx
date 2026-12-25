'use client';

import React, { useState, useEffect } from 'react';
import {
  Package, Plus, Search, RefreshCw, CheckCircle, AlertCircle,
  Edit, Trash2, X, Check, DollarSign, Tag, Barcode
} from 'lucide-react';
import { api } from '@/lib/api';
import LoadingOverlay from '@/components/LoadingOverlay';

interface MinibarItem {
  id: string;
  item_code: string;
  item_name: string;
  category: string;
  selling_price: number;
  cost_price: number;
  tax_percent: number;
  service_percent: number;
  unit: string;
  barcode?: string;
  is_active: boolean;
}

export default function MinibarItemsPage() {
  const [loading, setLoading] = useState(true);
  const [items, setItems] = useState<MinibarItem[]>([]);
  const [search, setSearch] = useState('');
  const [categoryFilter, setCategoryFilter] = useState('');
  const [toast, setToast] = useState<{ ok: boolean; msg: string } | null>(null);

  // 95% Right Slider Drawer
  const [isDrawerOpen, setIsDrawerOpen] = useState(false);
  const [drawerMode, setDrawerMode] = useState<'create' | 'edit'>('create');
  const [editingId, setEditingId] = useState<string | null>(null);

  const [formData, setFormData] = useState({
    item_code: '',
    item_name: '',
    category: 'beverage_non_alc',
    selling_price: 35000,
    cost_price: 15000,
    tax_percent: 10,
    service_percent: 10,
    unit: 'can',
    barcode: '',
    is_active: true
  });

  const notify = (msg: string, ok = true) => {
    setToast({ ok, msg });
    setTimeout(() => setToast(null), 4000);
  };

  const loadItems = async () => {
    setLoading(true);
    try {
      const data = await api.get('/hotel/minibar/items');
      setItems(data || []);
    } catch (err: any) {
      notify(err.message || 'Gagal memuat katalog minibar', false);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadItems();
  }, []);

  const openCreateDrawer = () => {
    setDrawerMode('create');
    setEditingId(null);
    setFormData({
      item_code: '',
      item_name: '',
      category: 'beverage_non_alc',
      selling_price: 35000,
      cost_price: 15000,
      tax_percent: 10,
      service_percent: 10,
      unit: 'can',
      barcode: '',
      is_active: true
    });
    setIsDrawerOpen(true);
  };

  const openEditDrawer = (item: MinibarItem) => {
    setDrawerMode('edit');
    setEditingId(item.id);
    setFormData({
      item_code: item.item_code,
      item_name: item.item_name,
      category: item.category,
      selling_price: Number(item.selling_price),
      cost_price: Number(item.cost_price),
      tax_percent: Number(item.tax_percent),
      service_percent: Number(item.service_percent),
      unit: item.unit,
      barcode: item.barcode || '',
      is_active: item.is_active
    });
    setIsDrawerOpen(true);
  };

  const handleSaveItem = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!formData.item_code || !formData.item_name) {
      notify('Kode dan nama barang wajib diisi', false);
      return;
    }

    try {
      if (drawerMode === 'create') {
        await api.post('/hotel/minibar/items', formData);
        notify('Barang minibar berhasil ditambahkan!');
      } else if (editingId) {
        await api.put(`/hotel/minibar/items/${editingId}`, formData);
        notify('Perubahan barang minibar berhasil disimpan!');
      }
      setIsDrawerOpen(false);
      loadItems();
    } catch (err: any) {
      notify(err.message || 'Gagal menyimpan barang', false);
    }
  };

  const handleDeleteItem = async (it: MinibarItem) => {
    if (!confirm(`Hapus barang "${it.item_name}" (${it.item_code}) dari katalog minibar?`)) return;
    try {
      await api.delete(`/hotel/minibar/items/${it.id}`);
      notify(`Barang ${it.item_name} berhasil dihapus!`);
      loadItems();
    } catch (err: any) {
      notify(err.message || 'Gagal menghapus barang', false);
    }
  };

  const filtered = items.filter(it => {
    const q = search.trim().toLowerCase();
    const matchSearch =
      !q ||
      (it.item_name || '').toLowerCase().includes(q) ||
      (it.item_code || '').toLowerCase().includes(q) ||
      (it.barcode ? it.barcode.toLowerCase().includes(q) : false);
    const matchCat = !categoryFilter || it.category === categoryFilter;
    return matchSearch && matchCat;
  });

  return (
    <div className="erp-page">
      {loading && <LoadingOverlay />}

      {/* Topbar */}
      <div className="erp-topbar">
        <div>
          <div className="erp-topbar-title" style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
            <Package size={18} color="var(--brand)" />
            <span>Minibar Catalog &amp; Pricing Master</span>
          </div>
          <div className="erp-topbar-sub">
            Hotel &middot; Minibar Management &middot; Master katalog produk retail minibar kamar, harga jual, HPP, &amp; pajak PB1
          </div>
        </div>
        <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
          <button className="erp-btn" onClick={loadItems} title="Refresh Data">
            <RefreshCw size={14} />
            <span>Refresh</span>
          </button>
          <button className="erp-btn erp-btn-primary" onClick={openCreateDrawer}>
            <Plus size={14} />
            <span>Tambah Item Minibar</span>
          </button>
        </div>
      </div>

      <div className="erp-scroll">
        {toast && (
          <div
            className={`erp-toast ${toast.ok ? 'success' : 'error'}`}
            style={{
              marginBottom: 16,
              display: 'flex',
              alignItems: 'center',
              gap: 8,
              padding: '10px 16px',
              borderRadius: 8,
              background: toast.ok ? '#10b981' : '#ef4444',
              color: '#fff',
              fontWeight: 600,
              fontSize: 13,
            }}
          >
            {toast.ok ? <CheckCircle size={16} /> : <AlertCircle size={16} />}
            <span>{toast.msg}</span>
          </div>
        )}

        {/* Filter bar */}
        <div className="erp-card" style={{ marginBottom: 16, padding: '12px 16px' }}>
          <div style={{ display: 'flex', flexWrap: 'wrap', gap: 12, alignItems: 'center', justifyContent: 'space-between' }}>
            <div style={{ display: 'flex', gap: 10, flex: 1, minWidth: 260 }}>
              <div style={{ position: 'relative', flex: 1 }}>
                <Search size={15} style={{ position: 'absolute', left: 12, top: 11, color: '#94a3b8' }} />
                <input
                  type="text"
                  className="erp-input"
                  style={{ paddingLeft: 34 }}
                  placeholder="Cari nama barang, kode, barcode..."
                  value={search}
                  onChange={e => setSearch(e.target.value)}
                />
              </div>
              <select
                className="erp-select"
                style={{ width: 180 }}
                value={categoryFilter}
                onChange={e => setCategoryFilter(e.target.value)}
              >
                <option value="">Semua Kategori</option>
                <option value="beverage_non_alc">Minuman Non-Alkohol</option>
                <option value="beverage_alc">Minuman Beralkohol / Bir</option>
                <option value="snack">Camilan &amp; Keripik</option>
                <option value="confectionery">Cokelat &amp; Permen</option>
                <option value="amenity">Amenitas Kamar</option>
              </select>
            </div>
            <button className="erp-btn" onClick={loadItems} title="Refresh">
              <RefreshCw size={14} />
              <span>Refresh</span>
            </button>
          </div>
        </div>

        {/* ITEMS TABLE */}
        <div className="erp-card">
          <div className="erp-table-responsive">
            <table className="erp-table">
              <thead>
                <tr>
                  <th>Kode &amp; Nama Barang</th>
                  <th>Kategori</th>
                  <th>Satuan</th>
                  <th style={{ textAlign: 'right' }}>Harga Pokok (HPP)</th>
                  <th style={{ textAlign: 'right' }}>Harga Jual Tamu</th>
                  <th style={{ textAlign: 'center' }}>Margin Laba</th>
                  <th>Barcode</th>
                  <th style={{ textAlign: 'center' }}>Status</th>
                  <th style={{ textAlign: 'center' }}>Aksi</th>
                </tr>
              </thead>
              <tbody>
                {filtered.length === 0 ? (
                  <tr>
                    <td colSpan={9} style={{ textAlign: 'center', padding: '40px 0', color: 'var(--text-secondary, #64748b)' }}>
                      Belum ada data barang minibar.
                    </td>
                  </tr>
                ) : (
                  filtered.map(it => {
                    const margin =
                      it.selling_price > 0
                        ? Math.round(((it.selling_price - it.cost_price) / it.selling_price) * 100)
                        : 0;
                    return (
                      <tr key={it.id}>
                        <td>
                          <div style={{ fontWeight: 700, color: 'var(--brand, #2563eb)' }}>{it.item_name}</div>
                          <div style={{ fontSize: 11, color: '#64748b' }}>Kode: {it.item_code}</div>
                        </td>
                        <td>
                          <span className="chip chip-neutral" style={{ fontSize: 10.5, textTransform: 'capitalize' }}>
                            {it.category.replace(/_/g, ' ')}
                          </span>
                        </td>
                        <td style={{ textTransform: 'uppercase', fontSize: 12 }}>{it.unit}</td>
                        <td style={{ textAlign: 'right', color: '#64748b' }}>
                          Rp {Number(it.cost_price).toLocaleString('id-ID')}
                        </td>
                        <td style={{ textAlign: 'right', fontWeight: 800, color: '#2563eb' }}>
                          Rp {Number(it.selling_price).toLocaleString('id-ID')}
                        </td>
                        <td style={{ textAlign: 'center' }}>
                          <span className="chip chip-success" style={{ fontSize: 10 }}>
                            +{margin}%
                          </span>
                        </td>
                        <td style={{ fontSize: 11, fontFamily: 'monospace' }}>{it.barcode || '-'}</td>
                        <td style={{ textAlign: 'center' }}>
                          <span className={`chip ${it.is_active ? 'chip-success' : 'chip-danger'}`}>
                            {it.is_active ? 'AKTIF' : 'NONAKTIF'}
                          </span>
                        </td>
                        <td style={{ textAlign: 'center' }}>
                          <div style={{ display: 'inline-flex', gap: 6, justifyContent: 'center' }}>
                            <button
                              type="button"
                              className="erp-btn-icon"
                              onClick={() => openEditDrawer(it)}
                              title="Edit Detail Barang"
                            >
                              <Edit size={13} />
                            </button>
                            <button
                              type="button"
                              className="erp-btn-icon erp-btn-icon-danger"
                              onClick={() => handleDeleteItem(it)}
                              title="Hapus Barang"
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
      </div>

      {/* 95% RIGHT SLIDER DRAWER FOR CREATE & EDIT */}
      {isDrawerOpen && (
        <div className="erp-drawer-overlay" onClick={() => setIsDrawerOpen(false)}>
          <div
            className="erp-drawer"
            style={{ width: '95vw', maxWidth: '900px' }}
            onClick={e => e.stopPropagation()}
          >
            <div className="erp-drawer-header">
              <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
                <div style={{ padding: 8, borderRadius: 8, background: 'rgba(37,99,235,0.1)', color: '#2563eb' }}>
                  <Package size={20} />
                </div>
                <div>
                  <h2 style={{ fontSize: 16, fontWeight: 800, margin: 0 }}>
                    {drawerMode === 'create' ? 'Tambah Item Minibar Baru' : `Edit Item: ${formData.item_name}`}
                  </h2>
                  <p style={{ fontSize: 11, color: 'var(--text-secondary, #64748b)', margin: 0 }}>
                    Master Retail Produk Kamar Hotel
                  </p>
                </div>
              </div>
              <button className="erp-drawer-close" onClick={() => setIsDrawerOpen(false)} title="Tutup Slider">
                <X size={18} />
              </button>
            </div>

            <div className="erp-drawer-body" style={{ overflowY: 'auto', padding: 20 }}>
              <form onSubmit={handleSaveItem}>
                <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 16, marginBottom: 16 }}>
                  <div className="erp-field">
                    <label className="erp-label">Kode Item / Barcode Pendek *</label>
                    <input
                      type="text"
                      className="erp-input"
                      placeholder="contoh: MB-COCA"
                      value={formData.item_code}
                      onChange={e => setFormData({ ...formData, item_code: e.target.value })}
                      required
                    />
                  </div>
                  <div className="erp-field">
                    <label className="erp-label">Kategori Produk</label>
                    <select
                      className="erp-select"
                      value={formData.category}
                      onChange={e => setFormData({ ...formData, category: e.target.value })}
                    >
                      <option value="beverage_non_alc">Minuman Non-Alkohol (Soda/Air/Jus)</option>
                      <option value="beverage_alc">Minuman Beralkohol (Bir/Wine/Spirit)</option>
                      <option value="snack">Camilan &amp; Kacang / Keripik</option>
                      <option value="confectionery">Cokelat &amp; Manisan</option>
                      <option value="amenity">Amenitas Berbayar</option>
                    </select>
                  </div>
                  <div className="erp-field" style={{ gridColumn: 'span 2' }}>
                    <label className="erp-label">Nama Lengkap Produk *</label>
                    <input
                      type="text"
                      className="erp-input"
                      placeholder="contoh: Coca-Cola Can 330ml"
                      value={formData.item_name}
                      onChange={e => setFormData({ ...formData, item_name: e.target.value })}
                      required
                    />
                  </div>
                  <div className="erp-field">
                    <label className="erp-label">Harga Jual ke Tamu (Rp) *</label>
                    <input
                      type="number"
                      className="erp-input"
                      value={formData.selling_price}
                      onChange={e => setFormData({ ...formData, selling_price: Number(e.target.value) })}
                      required
                    />
                  </div>
                  <div className="erp-field">
                    <label className="erp-label">Harga Pokok Pembelian / HPP (Rp) *</label>
                    <input
                      type="number"
                      className="erp-input"
                      value={formData.cost_price}
                      onChange={e => setFormData({ ...formData, cost_price: Number(e.target.value) })}
                      required
                    />
                  </div>
                  <div className="erp-field">
                    <label className="erp-label">Satuan Kemasan</label>
                    <select
                      className="erp-select"
                      value={formData.unit}
                      onChange={e => setFormData({ ...formData, unit: e.target.value })}
                    >
                      <option value="can">Kaleng (Can)</option>
                      <option value="bottle">Botol (Bottle)</option>
                      <option value="pack">Bungkus (Pack)</option>
                      <option value="pcs">Buah (Pcs)</option>
                    </select>
                  </div>
                  <div className="erp-field">
                    <label className="erp-label">Nomor Barcode / EAN-13</label>
                    <input
                      type="text"
                      className="erp-input"
                      placeholder="899xxxxxxx"
                      value={formData.barcode}
                      onChange={e => setFormData({ ...formData, barcode: e.target.value })}
                    />
                  </div>
                </div>

                <div style={{ display: 'flex', gap: 10, marginTop: 24 }}>
                  <button type="button" className="erp-btn" style={{ flex: 1 }} onClick={() => setIsDrawerOpen(false)}>
                    Batal
                  </button>
                  <button type="submit" className="erp-btn erp-btn-primary" style={{ flex: 1.5, justifyContent: 'center' }}>
                    <Check size={16} />
                    <span>Simpan Item</span>
                  </button>
                </div>
              </form>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

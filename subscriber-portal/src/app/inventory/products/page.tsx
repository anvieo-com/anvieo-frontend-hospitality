'use client';

import React, { useState, useEffect, useCallback, useMemo } from 'react';
import { 
  Package, Search, Plus, Filter, Edit, Trash2, CheckCircle, 
  AlertCircle, RefreshCw, Barcode, Tag, Layers, ArrowUpDown, 
  Box, ShieldAlert, Download, X, Info
} from 'lucide-react';
import { api } from '@/lib/api';
import LoadingOverlay from '@/components/LoadingOverlay';

const fmtRp = (n: number) => `Rp ${new Intl.NumberFormat('id-ID', { minimumFractionDigits: 0 }).format(n)}`;
const fmt = (n: number) => new Intl.NumberFormat('id-ID', { minimumFractionDigits: 0 }).format(n);

export default function MasterProductPage() {
  const [products, setProducts] = useState<any[]>([]);
  const [categories, setCategories] = useState<any[]>([]);
  const [brands, setBrands] = useState<any[]>([]);
  const [models, setModels] = useState<any[]>([]);
  const [uoms, setUoms] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState('');
  const [selectedCategory, setSelectedCategory] = useState('');
  const [selectedBrand, setSelectedBrand] = useState('');
  const [toast, setToast] = useState<{ msg: string; ok: boolean } | null>(null);

  // Modal State
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [isDetailOpen, setIsDetailOpen] = useState(false);
  const [editingProduct, setEditingProduct] = useState<any>(null);
  const [viewProduct, setViewProduct] = useState<any>(null);
  const [submitting, setSubmitting] = useState(false);

  // Form State
  const [formData, setFormData] = useState({
    code: '',
    name: '',
    barcode: '',
    category_id: '',
    brand_id: '',
    model_id: '',
    uom_id: '',
    buy_price: 0,
    sell_price: 0,
    min_stock: 5,
    max_stock: 100,
    reorder_point: 10,
    is_active: true,
    description: '',
  });

  const notify = (msg: string, ok = true) => {
    setToast({ msg, ok });
    setTimeout(() => setToast(null), 3500);
  };

  const loadData = useCallback(async () => {
    setLoading(true);
    try {
      const [pRes, cRes, bRes, mRes, uRes] = await Promise.all([
        api.get('/inventory/products'),
        api.get('/inventory/categories'),
        api.get('/inventory/brands'),
        api.get('/inventory/models'),
        api.get('/inventory/uom'),
      ]);

      setProducts(Array.isArray(pRes) ? pRes : pRes?.data || []);
      setCategories(Array.isArray(cRes) ? cRes : cRes?.data || []);
      setBrands(Array.isArray(bRes) ? bRes : bRes?.data || []);
      setModels(Array.isArray(mRes) ? mRes : mRes?.data || []);
      setUoms(Array.isArray(uRes) ? uRes : uRes?.data || []);
    } catch (e: any) {
      notify(e?.message || 'Gagal memuat data produk', false);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadData();
  }, [loadData]);

  const filteredProducts = useMemo(() => {
    return products.filter((p) => {
      const matchSearch =
        search === '' ||
        p.name?.toLowerCase().includes(search.toLowerCase()) ||
        p.code?.toLowerCase().includes(search.toLowerCase()) ||
        p.barcode?.toLowerCase().includes(search.toLowerCase());

      const matchCat = !selectedCategory || p.category_id === selectedCategory;
      const matchBrand = !selectedBrand || p.brand_id === selectedBrand;
      return matchSearch && matchCat && matchBrand;
    });
  }, [products, search, selectedCategory, selectedBrand]);

  // Statistics
  const stats = useMemo(() => {
    const total = products.length;
    const active = products.filter((p) => p.is_active).length;
    const lowStock = products.filter((p) => (p.current_stock || 0) <= (p.min_stock || 0)).length;
    const totalValuation = products.reduce((acc, p) => acc + (p.current_stock || 0) * (p.buy_price || 0), 0);
    return { total, active, lowStock, totalValuation };
  }, [products]);

  const handleOpenAdd = () => {
    setEditingProduct(null);
    setFormData({
      code: `PRD-${Date.now().toString().slice(-6)}`,
      name: '',
      barcode: '',
      category_id: categories[0]?.id || '',
      brand_id: brands[0]?.id || '',
      model_id: '',
      uom_id: uoms[0]?.id || '',
      buy_price: 0,
      sell_price: 0,
      min_stock: 5,
      max_stock: 100,
      reorder_point: 10,
      is_active: true,
      description: '',
    });
    setIsModalOpen(true);
  };

  const handleOpenEdit = (p: any) => {
    setEditingProduct(p);
    setFormData({
      code: p.code || '',
      name: p.name || '',
      barcode: p.barcode || '',
      category_id: p.category_id || '',
      brand_id: p.brand_id || '',
      model_id: p.model_id || '',
      uom_id: p.uom_id || '',
      buy_price: p.buy_price || 0,
      sell_price: p.sell_price || 0,
      min_stock: p.min_stock || 5,
      max_stock: p.max_stock || 100,
      reorder_point: p.reorder_point || 10,
      is_active: p.is_active !== undefined ? p.is_active : true,
      description: p.description || '',
    });
    setIsModalOpen(true);
  };

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!formData.name.trim() || !formData.code.trim()) {
      notify('Kode dan Nama Produk wajib diisi', false);
      return;
    }

    setSubmitting(true);
    try {
      const payload = {
        ...formData,
        category_id: formData.category_id || null,
        brand_id: formData.brand_id || null,
        model_id: formData.model_id || null,
        uom_id: formData.uom_id || null,
      };

      if (editingProduct) {
        await api.put(`/inventory/products/${editingProduct.id}`, payload);
        notify('Produk berhasil diperbarui');
      } else {
        await api.post('/inventory/products', payload);
        notify('Produk berhasil ditambahkan');
      }
      setIsModalOpen(false);
      loadData();
    } catch (err: any) {
      notify(err?.message || 'Gagal menyimpan produk', false);
    } finally {
      setSubmitting(false);
    }
  };

  const handleDelete = async (p: any) => {
    if (!confirm(`Yakin ingin menghapus produk "${p.name}" (${p.code})?`)) return;
    try {
      await api.delete(`/inventory/products/${p.id}`);
      notify('Produk berhasil dihapus');
      loadData();
    } catch (err: any) {
      notify(err?.message || 'Gagal menghapus produk', false);
    }
  };

  const handleSeedData = async () => {
    if (!confirm('Muat dataset awal untuk kategori, merek, model, satuan, dan 12 produk contoh?')) return;
    setLoading(true);
    try {
      const res = await api.post('/inventory/seed', {});
      notify(res?.message || 'Seed data berhasil dimuat!');
      loadData();
    } catch (err: any) {
      notify(err?.message || 'Gagal memuat seed data', false);
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="erp-page">
      <LoadingOverlay loading={loading} text="Memuat Master Produk..." />

      {toast && (
        <div
          className={`erp-toast ${toast.ok ? 'success' : 'error'}`}
          style={{ position: 'fixed', top: 20, right: 20, zIndex: 9999 }}
        >
          {toast.ok ? <CheckCircle size={15} /> : <AlertCircle size={15} />} {toast.msg}
        </div>
      )}

      {/* TOPBAR */}
      <div className="erp-topbar">
        <div>
          <div className="erp-topbar-title">Master Produk</div>
          <div className="erp-topbar-sub">Kelola katalog produk, SKU, barcode, HPP, harga jual, dan stok minimum</div>
        </div>
        <div style={{ display: 'flex', gap: 8 }}>
          <button className="erp-btn secondary" onClick={handleSeedData} title="Muat Contoh Data">
            <RefreshCw size={14} /> Seed Contoh Data
          </button>
          <button className="erp-btn primary" onClick={handleOpenAdd}>
            <Plus size={14} /> Tambah Produk
          </button>
        </div>
      </div>

      <div className="erp-scroll">
        {/* KPI CARDS */}
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(4, 1fr)', gap: 16, marginBottom: 20 }}>
          <div className="erp-card" style={{ padding: 18, display: 'flex', alignItems: 'center', gap: 14 }}>
            <div style={{ width: 44, height: 44, borderRadius: 10, background: '#eff6ff', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
              <Package size={22} color="#2563eb" />
            </div>
            <div>
              <div style={{ fontSize: 20, fontWeight: 800, color: '#1e293b' }}>{fmt(stats.total)}</div>
              <div style={{ fontSize: 11, color: 'var(--text-faint)' }}>Total Produk Terdaftar</div>
            </div>
          </div>

          <div className="erp-card" style={{ padding: 18, display: 'flex', alignItems: 'center', gap: 14 }}>
            <div style={{ width: 44, height: 44, borderRadius: 10, background: '#f0fdf4', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
              <CheckCircle size={22} color="#16a34a" />
            </div>
            <div>
              <div style={{ fontSize: 20, fontWeight: 800, color: '#16a34a' }}>{fmt(stats.active)}</div>
              <div style={{ fontSize: 11, color: 'var(--text-faint)' }}>Produk Aktif Dijual</div>
            </div>
          </div>

          <div className="erp-card" style={{ padding: 18, display: 'flex', alignItems: 'center', gap: 14 }}>
            <div style={{ width: 44, height: 44, borderRadius: 10, background: '#fffbeb', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
              <ShieldAlert size={22} color="#d97706" />
            </div>
            <div>
              <div style={{ fontSize: 20, fontWeight: 800, color: '#d97706' }}>{fmt(stats.lowStock)}</div>
              <div style={{ fontSize: 11, color: 'var(--text-faint)' }}>Stok di Bawah Minimum</div>
            </div>
          </div>

          <div className="erp-card" style={{ padding: 18, display: 'flex', alignItems: 'center', gap: 14 }}>
            <div style={{ width: 44, height: 44, borderRadius: 10, background: '#f5f3ff', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
              <ArrowUpDown size={22} color="#7c3aed" />
            </div>
            <div>
              <div style={{ fontSize: 18, fontWeight: 800, color: '#7c3aed' }}>{fmtRp(stats.totalValuation)}</div>
              <div style={{ fontSize: 11, color: 'var(--text-faint)' }}>Estimasi Valuasi Aset</div>
            </div>
          </div>
        </div>

        {/* SEARCH & FILTERS */}
        <div className="erp-card" style={{ padding: '14px 16px', marginBottom: 16, display: 'flex', gap: 12, alignItems: 'center', flexWrap: 'wrap' }}>
          <div style={{ position: 'relative', flex: 1, minWidth: 240 }}>
            <Search size={15} style={{ position: 'absolute', left: 10, top: '50%', transform: 'translateY(-50%)', color: '#94a3b8' }} />
            <input
              type="text"
              placeholder="Cari kode SKU, barcode, atau nama produk..."
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              className="erp-input"
              style={{ paddingLeft: 34, width: '100%' }}
            />
          </div>

          <select
            className="erp-input"
            value={selectedCategory}
            onChange={(e) => setSelectedCategory(e.target.value)}
            style={{ width: 180 }}
          >
            <option value="">Semua Kategori</option>
            {categories.map((c) => (
              <option key={c.id} value={c.id}>{c.name}</option>
            ))}
          </select>

          <select
            className="erp-input"
            value={selectedBrand}
            onChange={(e) => setSelectedBrand(e.target.value)}
            style={{ width: 180 }}
          >
            <option value="">Semua Merek</option>
            {brands.map((b) => (
              <option key={b.id} value={b.id}>{b.name}</option>
            ))}
          </select>

          {(search || selectedCategory || selectedBrand) && (
            <button
              className="erp-btn secondary"
              onClick={() => {
                setSearch('');
                setSelectedCategory('');
                setSelectedBrand('');
              }}
            >
              Reset
            </button>
          )}
        </div>

        {/* PRODUCTS TABLE */}
        <div className="erp-card" style={{ overflow: 'hidden' }}>
          <table className="erp-table">
            <thead>
              <tr>
                <th style={{ width: 120 }}>Kode / SKU</th>
                <th>Nama Produk</th>
                <th>Kategori & Merek</th>
                <th>Satuan</th>
                <th style={{ textAlign: 'right' }}>Harga Beli (HPP)</th>
                <th style={{ textAlign: 'right' }}>Harga Jual</th>
                <th style={{ textAlign: 'center' }}>Stok</th>
                <th style={{ textAlign: 'center' }}>Status</th>
                <th style={{ textAlign: 'center', width: 110 }}>Aksi</th>
              </tr>
            </thead>
            <tbody>
              {filteredProducts.length === 0 ? (
                <tr>
                  <td colSpan={9} style={{ textAlign: 'center', padding: '40px 0', color: '#94a3b8' }}>
                    <Package size={36} style={{ margin: '0 auto 8px', opacity: 0.5 }} />
                    <div>Tidak ada data produk ditemukan</div>
                    <div style={{ fontSize: 11, marginTop: 4 }}>Klik &quot;Tambah Produk&quot; atau &quot;Seed Contoh Data&quot; untuk memulai.</div>
                  </td>
                </tr>
              ) : (
                filteredProducts.map((p) => {
                  const isLow = (p.current_stock || 0) <= (p.min_stock || 0);
                  return (
                    <tr key={p.id}>
                      <td>
                        <div style={{ fontWeight: 700, fontFamily: 'monospace', fontSize: 12, color: '#1e293b' }}>{p.code}</div>
                        {p.barcode && (
                          <div style={{ fontSize: 10, color: '#64748b', display: 'flex', alignItems: 'center', gap: 3, marginTop: 2 }}>
                            <Barcode size={10} /> {p.barcode}
                          </div>
                        )}
                      </td>
                      <td>
                        <div 
                          style={{ fontWeight: 600, color: '#2563eb', cursor: 'pointer' }}
                          onClick={() => { setViewProduct(p); setIsDetailOpen(true); }}
                        >
                          {p.name}
                        </div>
                        {p.model_name && (
                          <div style={{ fontSize: 10, color: '#64748b' }}>Model: {p.model_name}</div>
                        )}
                      </td>
                      <td>
                        <div style={{ fontSize: 12, fontWeight: 500 }}>{p.category_name || '-'}</div>
                        <div style={{ fontSize: 10, color: '#64748b' }}>{p.brand_name || '-'}</div>
                      </td>
                      <td>
                        <span style={{ fontSize: 11, background: '#f1f5f9', padding: '2px 6px', borderRadius: 4, fontWeight: 600 }}>
                          {p.uom_name || p.uom_code || 'Pcs'}
                        </span>
                      </td>
                      <td style={{ textAlign: 'right', fontFamily: 'monospace', fontSize: 12 }}>
                        {fmtRp(p.buy_price || 0)}
                      </td>
                      <td style={{ textAlign: 'right', fontFamily: 'monospace', fontSize: 12, fontWeight: 600, color: '#0f766e' }}>
                        {fmtRp(p.sell_price || 0)}
                      </td>
                      <td style={{ textAlign: 'center' }}>
                        <span style={{
                          padding: '3px 8px',
                          borderRadius: 12,
                          fontSize: 11,
                          fontWeight: 700,
                          background: isLow ? '#fee2e2' : '#dcfce7',
                          color: isLow ? '#b91c1c' : '#15803d',
                        }}>
                          {fmt(p.current_stock || 0)}
                        </span>
                        <div style={{ fontSize: 9, color: '#94a3b8', marginTop: 2 }}>Min: {p.min_stock || 0}</div>
                      </td>
                      <td style={{ textAlign: 'center' }}>
                        <span style={{
                          padding: '2px 6px',
                          borderRadius: 4,
                          fontSize: 10,
                          fontWeight: 600,
                          background: p.is_active ? '#e0f2fe' : '#f1f5f9',
                          color: p.is_active ? '#0369a1' : '#64748b',
                        }}>
                          {p.is_active ? 'Aktif' : 'Non-Aktif'}
                        </span>
                      </td>
                      <td style={{ textAlign: 'center' }}>
                        <div style={{ display: 'flex', gap: 4, justifyContent: 'center' }}>
                          <button
                            className="erp-btn icon-only"
                            style={{ padding: 5 }}
                            onClick={() => handleOpenEdit(p)}
                            title="Edit Produk"
                          >
                            <Edit size={13} />
                          </button>
                          <button
                            className="erp-btn icon-only danger"
                            style={{ padding: 5 }}
                            onClick={() => handleDelete(p)}
                            title="Hapus Produk"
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

      {/* CREATE / EDIT MODAL */}
      {isModalOpen && (
        <div className="erp-modal-overlay">
          <div className="erp-modal" style={{ maxWidth: 700, width: '90%' }}>
            <div className="erp-modal-header" style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
              <div style={{ fontWeight: 700, fontSize: 16 }}>
                {editingProduct ? `Edit Produk: ${editingProduct.code}` : 'Tambah Produk Baru'}
              </div>
              <button className="erp-btn icon-only" onClick={() => setIsModalOpen(false)}>
                <X size={16} />
              </button>
            </div>

            <form onSubmit={handleSave}>
              <div className="erp-modal-body" style={{ maxHeight: '75vh', overflowY: 'auto', padding: 20 }}>
                <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 14 }}>
                  <div>
                    <label className="erp-label">Kode Produk (SKU) *</label>
                    <input
                      type="text"
                      className="erp-input"
                      value={formData.code}
                      onChange={(e) => setFormData({ ...formData, code: e.target.value.toUpperCase() })}
                      required
                    />
                  </div>

                  <div>
                    <label className="erp-label">Barcode / EAN-13</label>
                    <input
                      type="text"
                      className="erp-input"
                      value={formData.barcode}
                      onChange={(e) => setFormData({ ...formData, barcode: e.target.value })}
                      placeholder="899..."
                    />
                  </div>
                </div>

                <div style={{ marginTop: 14 }}>
                  <label className="erp-label">Nama Produk *</label>
                  <input
                    type="text"
                    className="erp-input"
                    value={formData.name}
                    onChange={(e) => setFormData({ ...formData, name: e.target.value })}
                    required
                    placeholder="Contoh: Mesin Kopi Espresso 15 Bar"
                  />
                </div>

                <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr 1fr', gap: 14, marginTop: 14 }}>
                  <div>
                    <label className="erp-label">Kategori</label>
                    <select
                      className="erp-input"
                      value={formData.category_id}
                      onChange={(e) => setFormData({ ...formData, category_id: e.target.value })}
                    >
                      <option value="">-- Pilih Kategori --</option>
                      {categories.map((c) => (
                        <option key={c.id} value={c.id}>{c.name}</option>
                      ))}
                    </select>
                  </div>

                  <div>
                    <label className="erp-label">Merek / Brand</label>
                    <select
                      className="erp-input"
                      value={formData.brand_id}
                      onChange={(e) => setFormData({ ...formData, brand_id: e.target.value })}
                    >
                      <option value="">-- Pilih Merek --</option>
                      {brands.map((b) => (
                        <option key={b.id} value={b.id}>{b.name}</option>
                      ))}
                    </select>
                  </div>

                  <div>
                    <label className="erp-label">Satuan (UOM)</label>
                    <select
                      className="erp-input"
                      value={formData.uom_id}
                      onChange={(e) => setFormData({ ...formData, uom_id: e.target.value })}
                    >
                      <option value="">-- Pilih Satuan --</option>
                      {uoms.map((u) => (
                        <option key={u.id} value={u.id}>{u.name} ({u.code})</option>
                      ))}
                    </select>
                  </div>
                </div>

                <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 14, marginTop: 14 }}>
                  <div>
                    <label className="erp-label">Harga Beli / HPP Pokok (Rp)</label>
                    <input
                      type="number"
                      className="erp-input"
                      value={formData.buy_price}
                      onChange={(e) => setFormData({ ...formData, buy_price: Number(e.target.value) })}
                      min="0"
                    />
                  </div>

                  <div>
                    <label className="erp-label">Harga Jual Standar (Rp)</label>
                    <input
                      type="number"
                      className="erp-input"
                      value={formData.sell_price}
                      onChange={(e) => setFormData({ ...formData, sell_price: Number(e.target.value) })}
                      min="0"
                    />
                  </div>
                </div>

                <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr 1fr', gap: 14, marginTop: 14 }}>
                  <div>
                    <label className="erp-label">Stok Minimum</label>
                    <input
                      type="number"
                      className="erp-input"
                      value={formData.min_stock}
                      onChange={(e) => setFormData({ ...formData, min_stock: Number(e.target.value) })}
                      min="0"
                    />
                  </div>

                  <div>
                    <label className="erp-label">Stok Maksimum</label>
                    <input
                      type="number"
                      className="erp-input"
                      value={formData.max_stock}
                      onChange={(e) => setFormData({ ...formData, max_stock: Number(e.target.value) })}
                      min="0"
                    />
                  </div>

                  <div>
                    <label className="erp-label">Reorder Point</label>
                    <input
                      type="number"
                      className="erp-input"
                      value={formData.reorder_point}
                      onChange={(e) => setFormData({ ...formData, reorder_point: Number(e.target.value) })}
                      min="0"
                    />
                  </div>
                </div>

                <div style={{ marginTop: 14 }}>
                  <label className="erp-label">Deskripsi / Catatan Tambahan</label>
                  <textarea
                    className="erp-input"
                    rows={2}
                    value={formData.description}
                    onChange={(e) => setFormData({ ...formData, description: e.target.value })}
                    placeholder="Spesifikasi atau informasi garansi..."
                  />
                </div>

                <div style={{ marginTop: 14, display: 'flex', alignItems: 'center', gap: 8 }}>
                  <input
                    type="checkbox"
                    id="is_active"
                    checked={formData.is_active}
                    onChange={(e) => setFormData({ ...formData, is_active: e.target.checked })}
                  />
                  <label htmlFor="is_active" style={{ fontSize: 13, cursor: 'pointer', fontWeight: 600 }}>
                    Produk Aktif (Tersedia untuk transaksi jual & beli)
                  </label>
                </div>
              </div>

              <div className="erp-modal-footer" style={{ display: 'flex', justifyContent: 'flex-end', gap: 8, padding: '12px 20px' }}>
                <button type="button" className="erp-btn secondary" onClick={() => setIsModalOpen(false)}>
                  Batal
                </button>
                <button type="submit" className="erp-btn primary" disabled={submitting}>
                  {submitting ? 'Menyimpan...' : 'Simpan Produk'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* DETAIL MODAL */}
      {isDetailOpen && viewProduct && (
        <div className="erp-modal-overlay">
          <div className="erp-modal" style={{ maxWidth: 550, width: '90%' }}>
            <div className="erp-modal-header" style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
              <div style={{ fontWeight: 700, fontSize: 16 }}>Detail Produk</div>
              <button className="erp-btn icon-only" onClick={() => setIsDetailOpen(false)}>
                <X size={16} />
              </button>
            </div>
            <div className="erp-modal-body" style={{ padding: 20 }}>
              <div style={{ display: 'flex', gap: 14, alignItems: 'center', marginBottom: 16 }}>
                <div style={{ width: 50, height: 50, borderRadius: 10, background: '#eff6ff', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
                  <Box size={28} color="#2563eb" />
                </div>
                <div>
                  <div style={{ fontSize: 16, fontWeight: 700 }}>{viewProduct.name}</div>
                  <div style={{ fontSize: 12, color: '#64748b', fontFamily: 'monospace' }}>{viewProduct.code}</div>
                </div>
              </div>

              <table className="erp-table" style={{ fontSize: 12 }}>
                <tbody>
                  <tr><td style={{ color: '#64748b', width: 140 }}>Barcode</td><td>{viewProduct.barcode || '-'}</td></tr>
                  <tr><td style={{ color: '#64748b' }}>Kategori</td><td>{viewProduct.category_name || '-'}</td></tr>
                  <tr><td style={{ color: '#64748b' }}>Merek / Model</td><td>{viewProduct.brand_name || '-'} {viewProduct.model_name ? `(${viewProduct.model_name})` : ''}</td></tr>
                  <tr><td style={{ color: '#64748b' }}>Satuan (UOM)</td><td>{viewProduct.uom_name || viewProduct.uom_code || 'Pcs'}</td></tr>
                  <tr><td style={{ color: '#64748b' }}>Harga Beli (HPP)</td><td style={{ fontFamily: 'monospace' }}>{fmtRp(viewProduct.buy_price || 0)}</td></tr>
                  <tr><td style={{ color: '#64748b' }}>Harga Jual</td><td style={{ fontFamily: 'monospace', fontWeight: 600, color: '#0f766e' }}>{fmtRp(viewProduct.sell_price || 0)}</td></tr>
                  <tr><td style={{ color: '#64748b' }}>Stok Saat Ini</td><td><strong>{fmt(viewProduct.current_stock || 0)}</strong> (Min: {viewProduct.min_stock || 0})</td></tr>
                  <tr><td style={{ color: '#64748b' }}>Deskripsi</td><td>{viewProduct.description || '-'}</td></tr>
                </tbody>
              </table>
            </div>
            <div className="erp-modal-footer" style={{ display: 'flex', justifyContent: 'flex-end', padding: '12px 20px' }}>
              <button className="erp-btn secondary" onClick={() => setIsDetailOpen(false)}>Tutup</button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

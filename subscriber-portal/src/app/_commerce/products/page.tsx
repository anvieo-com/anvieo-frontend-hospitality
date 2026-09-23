'use client';

import React, { useState, useEffect, useCallback } from 'react';
import Link from 'next/link';
import { 
  Package, Plus, Search, Filter, Edit, Trash2, CheckCircle2, 
  AlertCircle, X, Globe, DollarSign, Layers, Ship, Eye
} from 'lucide-react';
import { api } from '@/lib/api';
import LoadingOverlay from '@/components/LoadingOverlay';

export default function CommerceProductsPage() {
  const [products, setProducts] = useState<any[]>([]);
  const [categories, setCategories] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState('');
  const [selectedCategory, setSelectedCategory] = useState('');
  const [exportOnly, setExportOnly] = useState(false);
  const [toast, setToast] = useState<{ msg: string; ok: boolean } | null>(null);

  // Modal Form State
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [editingProduct, setEditingProduct] = useState<any | null>(null);
  const [saving, setSaving] = useState(false);

  const [form, setForm] = useState<any>({
    name: '',
    sku: '',
    category_id: '',
    price: 0,
    export_price_usd: 0,
    currency: 'USD',
    moq: 1,
    hs_code: '',
    origin_country: 'Indonesia',
    weight_kg: 1.0,
    packaging_type: 'Standard Carton Box',
    stock: 100,
    is_export_ready: true,
    is_domestic_ready: true,
    short_description: '',
    description: '',
    image_url: '',
    status: 'active',
  });

  const notify = (msg: string, ok = true) => {
    setToast({ msg, ok });
    setTimeout(() => setToast(null), 3500);
  };

  const fetchData = useCallback(async () => {
    setLoading(true);
    try {
      const params = new URLSearchParams();
      if (selectedCategory) params.append('category_id', selectedCategory);
      if (search) params.append('search', search);
      if (exportOnly) params.append('export_only', 'true');

      const [prodRes, catRes] = await Promise.all([
        api.get(`/commerce/products?${params.toString()}`),
        api.get('/commerce/categories'),
      ]);

      setProducts(Array.isArray(prodRes) ? prodRes : []);
      setCategories(Array.isArray(catRes) ? catRes : []);
    } catch (err: any) {
      notify(err?.message || 'Gagal memuat katalog produk', false);
    } finally {
      setLoading(false);
    }
  }, [selectedCategory, search, exportOnly]);

  useEffect(() => {
    fetchData();
  }, [fetchData]);

  const openAddModal = () => {
    setEditingProduct(null);
    setForm({
      name: '',
      sku: `SKU-${Date.now().toString().slice(-5)}`,
      category_id: categories[0]?.id || '',
      price: 100000,
      export_price_usd: 10.0,
      currency: 'USD',
      moq: 10,
      hs_code: '0901.11.10',
      origin_country: 'Indonesia',
      weight_kg: 1.0,
      packaging_type: 'Standard Carton Box',
      stock: 500,
      is_export_ready: true,
      is_domestic_ready: true,
      short_description: '',
      description: '',
      image_url: 'https://images.unsplash.com/photo-1505740420928-5e560c06d30e?w=800&auto=format&fit=crop&q=80',
      status: 'active',
    });
    setIsModalOpen(true);
  };

  const openEditModal = (p: any) => {
    setEditingProduct(p);
    setForm({
      name: p.name || '',
      sku: p.sku || '',
      category_id: p.category_id || '',
      price: p.price || 0,
      export_price_usd: p.export_price_usd || 0,
      currency: p.currency || 'USD',
      moq: p.moq || 1,
      hs_code: p.hs_code || '',
      origin_country: p.origin_country || 'Indonesia',
      weight_kg: p.weight_kg || 1.0,
      packaging_type: p.packaging_type || 'Standard Carton Box',
      stock: p.stock ?? 100,
      is_export_ready: p.is_export_ready ?? true,
      is_domestic_ready: p.is_domestic_ready ?? true,
      short_description: p.short_description || '',
      description: p.description || '',
      image_url: p.images?.[0] || '',
      status: p.status || 'active',
    });
    setIsModalOpen(true);
  };

  const handleDelete = async (id: string) => {
    if (!confirm('Apakah Anda yakin ingin menghapus produk ini dari katalog?')) return;
    try {
      await api.delete(`/commerce/products/${id}`);
      notify('Produk berhasil dihapus');
      fetchData();
    } catch (err: any) {
      notify(err?.message || 'Gagal menghapus produk', false);
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true);
    try {
      const payload = {
        name: form.name,
        sku: form.sku,
        category_id: form.category_id || null,
        price: Number(form.price),
        export_price_usd: form.export_price_usd ? Number(form.export_price_usd) : null,
        currency: form.currency,
        moq: Number(form.moq),
        hs_code: form.hs_code,
        origin_country: form.origin_country,
        weight_kg: Number(form.weight_kg),
        packaging_type: form.packaging_type,
        stock: Number(form.stock),
        is_export_ready: form.is_export_ready,
        is_domestic_ready: form.is_domestic_ready,
        short_description: form.short_description,
        description: form.description,
        images: form.image_url ? [form.image_url] : [],
        status: form.status,
      };

      if (editingProduct) {
        await api.put(`/commerce/products/${editingProduct.id}`, payload);
        notify('Produk berhasil diperbarui');
      } else {
        await api.post('/commerce/products', payload);
        notify('Produk baru berhasil ditambahkan ke katalog');
      }

      setIsModalOpen(false);
      fetchData();
    } catch (err: any) {
      notify(err?.message || 'Gagal menyimpan produk', false);
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="erp-page" style={{ height: '100%', display: 'flex', flexDirection: 'column', overflow: 'hidden' }}>
      <LoadingOverlay loading={loading} text="Memuat Produk..." />

      {toast && (
        <div
          className={`erp-toast ${toast.ok ? 'success' : 'error'}`}
          style={{
            position: 'fixed',
            top: 24,
            right: 24,
            zIndex: 9999,
            display: 'flex',
            alignItems: 'center',
            gap: '8px',
            padding: '12px 18px',
            borderRadius: '8px',
            background: toast.ok ? '#10b981' : '#ef4444',
            color: '#fff',
            boxShadow: '0 4px 14px rgba(0,0,0,0.15)',
            fontWeight: 600,
            fontSize: '13px',
          }}
        >
          {toast.ok ? <CheckCircle2 size={16} /> : <AlertCircle size={16} />}
          <span>{toast.msg}</span>
        </div>
      )}

      <div className="erp-scroll" style={{ flex: 1, overflowY: 'auto', padding: '24px', width: '100%' }}>
        <div style={{ maxWidth: '1400px', margin: '0 auto' }}>
          {/* TOPBAR */}
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '24px', flexWrap: 'wrap', gap: '16px' }}>
        <div>
          <h1 style={{ fontSize: '24px', fontWeight: 800, margin: 0, color: 'var(--text-main, #0f172a)' }}>
            Produk & Katalog Perdagangan
          </h1>
          <p style={{ fontSize: '13px', color: 'var(--text-faint, #64748b)', margin: '4px 0 0' }}>
            Kelola data komoditas, HS Code pabean, MOQ, harga domestik (IDR), dan harga ekspor (USD)
          </p>
        </div>

        <button
          onClick={openAddModal}
          style={{
            display: 'inline-flex',
            alignItems: 'center',
            gap: '8px',
            padding: '10px 18px',
            borderRadius: '8px',
            background: '#2563eb',
            color: '#ffffff',
            fontSize: '13px',
            fontWeight: 700,
            border: 'none',
            cursor: 'pointer',
          }}
        >
          <Plus size={16} />
          <span>Tambah Produk Baru</span>
        </button>
      </div>

      {/* FILTER BAR */}
      <div style={{
        background: 'var(--bg-card, #ffffff)',
        border: '1px solid var(--border, #e2e8f0)',
        borderRadius: '12px',
        padding: '14px',
        marginBottom: '20px',
        display: 'flex',
        gap: '12px',
        flexWrap: 'wrap',
        alignItems: 'center',
      }}>
        <div style={{ flex: '1 1 260px', position: 'relative' }}>
          <Search size={15} style={{ position: 'absolute', left: '12px', top: '50%', transform: 'translateY(-50%)', color: '#94a3b8' }} />
          <input
            type="text"
            placeholder="Cari nama, SKU, atau HS Code..."
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            style={{
              width: '100%',
              padding: '8px 12px 8px 34px',
              borderRadius: '8px',
              border: '1px solid #cbd5e1',
              fontSize: '13px',
              outline: 'none',
            }}
          />
        </div>

        <select
          value={selectedCategory}
          onChange={(e) => setSelectedCategory(e.target.value)}
          style={{
            padding: '8px 12px',
            borderRadius: '8px',
            border: '1px solid #cbd5e1',
            fontSize: '13px',
            cursor: 'pointer',
          }}
        >
          <option value="">Semua Kategori</option>
          {categories.map((c) => (
            <option key={c.id} value={c.id}>{c.name}</option>
          ))}
        </select>

        <label style={{ display: 'flex', alignItems: 'center', gap: '6px', fontSize: '13px', fontWeight: 600, cursor: 'pointer' }}>
          <input
            type="checkbox"
            checked={exportOnly}
            onChange={(e) => setExportOnly(e.target.checked)}
          />
          <span>Khusus Siap Ekspor (Export Ready)</span>
        </label>
      </div>

      {/* PRODUCTS TABLE */}
      <div style={{
        background: 'var(--bg-card, #ffffff)',
        border: '1px solid var(--border, #e2e8f0)',
        borderRadius: '14px',
        overflow: 'hidden',
        boxShadow: '0 2px 8px rgba(0,0,0,0.03)',
      }}>
        <table style={{ width: '100%', borderCollapse: 'collapse', textAlign: 'left', fontSize: '13px' }}>
          <thead>
            <tr style={{ background: '#f8fafc', borderBottom: '1px solid #e2e8f0', color: '#64748b' }}>
              <th style={{ padding: '14px 16px', fontWeight: 700 }}>PRODUK & SKU</th>
              <th style={{ padding: '14px 16px', fontWeight: 700 }}>HS CODE</th>
              <th style={{ padding: '14px 16px', fontWeight: 700 }}>HARGA DOMESTIK</th>
              <th style={{ padding: '14px 16px', fontWeight: 700 }}>HARGA EKSPOR (FOB)</th>
              <th style={{ padding: '14px 16px', fontWeight: 700 }}>MOQ & KEMASAN</th>
              <th style={{ padding: '14px 16px', fontWeight: 700 }}>STOK</th>
              <th style={{ padding: '14px 16px', fontWeight: 700, textAlign: 'right' }}>AKSI</th>
            </tr>
          </thead>
          <tbody>
            {products.length === 0 ? (
              <tr>
                <td colSpan={7} style={{ padding: '40px', textAlign: 'center', color: '#94a3b8' }}>
                  Tidak ada produk yang ditemukan. Klik tombol Tambah Produk Baru untuk memulai.
                </td>
              </tr>
            ) : (
              products.map((p) => (
                <tr key={p.id} style={{ borderBottom: '1px solid #f1f5f9' }}>
                  <td style={{ padding: '14px 16px' }}>
                    <div style={{ display: 'flex', alignItems: 'center', gap: '12px' }}>
                      <img
                        src={p.images?.[0] || 'https://images.unsplash.com/photo-1505740420928-5e560c06d30e?w=800&auto=format&fit=crop&q=80'}
                        alt={p.name}
                        style={{ width: '44px', height: '44px', borderRadius: '6px', objectFit: 'cover' }}
                      />
                      <div>
                        <div style={{ fontWeight: 700, color: '#0f172a' }}>{p.name}</div>
                        <div style={{ fontSize: '11px', color: '#64748b' }}>
                          SKU: {p.sku} • {p.category_name || 'Umum'}
                        </div>
                      </div>
                    </div>
                  </td>

                  <td style={{ padding: '14px 16px' }}>
                    {p.hs_code ? (
                      <span style={{ background: '#e0f2fe', color: '#0284c7', padding: '2px 8px', borderRadius: '4px', fontWeight: 700, fontSize: '11px' }}>
                        {p.hs_code}
                      </span>
                    ) : (
                      <span style={{ color: '#94a3b8' }}>-</span>
                    )}
                  </td>

                  <td style={{ padding: '14px 16px', fontWeight: 600 }}>
                    Rp {new Intl.NumberFormat('id-ID').format(p.price || 0)}
                  </td>

                  <td style={{ padding: '14px 16px' }}>
                    <div style={{ fontWeight: 800, color: '#2563eb' }}>
                      ${new Intl.NumberFormat('en-US', { minimumFractionDigits: 2 }).format(p.export_price_usd || 0)}
                    </div>
                  </td>

                  <td style={{ padding: '14px 16px' }}>
                    <div style={{ fontWeight: 700 }}>{p.moq || 1} unit</div>
                    <div style={{ fontSize: '11px', color: '#64748b' }}>{p.packaging_type}</div>
                  </td>

                  <td style={{ padding: '14px 16px' }}>
                    <span style={{
                      padding: '2px 8px',
                      borderRadius: '999px',
                      fontSize: '11px',
                      fontWeight: 700,
                      background: p.stock > 10 ? '#dcfce7' : '#fee2e2',
                      color: p.stock > 10 ? '#16a34a' : '#dc2626',
                    }}>
                      {p.stock} unit
                    </span>
                  </td>

                  <td style={{ padding: '14px 16px', textAlign: 'right' }}>
                    <div style={{ display: 'inline-flex', gap: '6px' }}>
                      <button
                        onClick={() => openEditModal(p)}
                        style={{ background: '#f1f5f9', border: 'none', padding: '6px 10px', borderRadius: '6px', cursor: 'pointer' }}
                        title="Edit Produk"
                      >
                        <Edit size={14} color="#334155" />
                      </button>
                      <button
                        onClick={() => handleDelete(p.id)}
                        style={{ background: '#fee2e2', border: 'none', padding: '6px 10px', borderRadius: '6px', cursor: 'pointer' }}
                        title="Hapus Produk"
                      >
                        <Trash2 size={14} color="#dc2626" />
                      </button>
                    </div>
                  </td>
                </tr>
              ))
            )}
          </tbody>
        </table>
      </div>

      {/* ADD / EDIT MODAL */}
      {isModalOpen && (
        <div style={{
          position: 'fixed',
          inset: 0,
          background: 'rgba(0,0,0,0.6)',
          zIndex: 100,
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'center',
          padding: '20px',
        }}>
          <div style={{
            background: '#ffffff',
            maxWidth: '720px',
            width: '100%',
            borderRadius: '16px',
            padding: '24px',
            position: 'relative',
            maxHeight: '90vh',
            overflowY: 'auto',
          }}>
            <button
              onClick={() => setIsModalOpen(false)}
              style={{ position: 'absolute', top: '16px', right: '16px', background: 'transparent', border: 'none', cursor: 'pointer' }}
            >
              <X size={20} />
            </button>

            <h2 style={{ fontSize: '18px', fontWeight: 800, marginBottom: '4px' }}>
              {editingProduct ? 'Edit Produk' : 'Tambah Produk Baru (Export & Domestic Ready)'}
            </h2>
            <p style={{ fontSize: '12px', color: '#64748b', marginBottom: '20px' }}>
              Isi spesifikasi produk lengkap dengan kode bea cukai dan harga internasional
            </p>

            <form onSubmit={handleSubmit} style={{ display: 'grid', gap: '14px' }}>
              <div style={{ display: 'grid', gridTemplateColumns: '2fr 1fr', gap: '12px' }}>
                <div>
                  <label style={{ fontSize: '12px', fontWeight: 600 }}>Nama Produk *</label>
                  <input
                    required
                    type="text"
                    value={form.name}
                    onChange={(e) => setForm({ ...form, name: e.target.value })}
                    placeholder="Contoh: Biji Kopi Arabica Gayo Grade 1"
                    style={{ width: '100%', padding: '8px 12px', borderRadius: '8px', border: '1px solid #cbd5e1', marginTop: '4px' }}
                  />
                </div>
                <div>
                  <label style={{ fontSize: '12px', fontWeight: 600 }}>SKU Produk *</label>
                  <input
                    required
                    type="text"
                    value={form.sku}
                    onChange={(e) => setForm({ ...form, sku: e.target.value })}
                    style={{ width: '100%', padding: '8px 12px', borderRadius: '8px', border: '1px solid #cbd5e1', marginTop: '4px' }}
                  />
                </div>
              </div>

              <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '12px' }}>
                <div>
                  <label style={{ fontSize: '12px', fontWeight: 600 }}>Kategori Produk</label>
                  <select
                    value={form.category_id}
                    onChange={(e) => setForm({ ...form, category_id: e.target.value })}
                    style={{ width: '100%', padding: '8px 12px', borderRadius: '8px', border: '1px solid #cbd5e1', marginTop: '4px' }}
                  >
                    <option value="">-- Pilih Kategori --</option>
                    {categories.map((c) => (
                      <option key={c.id} value={c.id}>{c.name}</option>
                    ))}
                  </select>
                </div>

                <div>
                  <label style={{ fontSize: '12px', fontWeight: 600 }}>HS Code (Kepabeanan Ekspor)</label>
                  <input
                    type="text"
                    value={form.hs_code}
                    onChange={(e) => setForm({ ...form, hs_code: e.target.value })}
                    placeholder="Contoh: 0901.11.10"
                    style={{ width: '100%', padding: '8px 12px', borderRadius: '8px', border: '1px solid #cbd5e1', marginTop: '4px' }}
                  />
                </div>
              </div>

              <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr 1fr', gap: '12px' }}>
                <div>
                  <label style={{ fontSize: '12px', fontWeight: 600 }}>Harga Domestik (IDR)</label>
                  <input
                    type="number"
                    value={form.price}
                    onChange={(e) => setForm({ ...form, price: e.target.value })}
                    style={{ width: '100%', padding: '8px 12px', borderRadius: '8px', border: '1px solid #cbd5e1', marginTop: '4px' }}
                  />
                </div>

                <div>
                  <label style={{ fontSize: '12px', fontWeight: 600 }}>Harga Ekspor FOB (USD)</label>
                  <input
                    step="0.01"
                    type="number"
                    value={form.export_price_usd}
                    onChange={(e) => setForm({ ...form, export_price_usd: e.target.value })}
                    style={{ width: '100%', padding: '8px 12px', borderRadius: '8px', border: '1px solid #cbd5e1', marginTop: '4px' }}
                  />
                </div>

                <div>
                  <label style={{ fontSize: '12px', fontWeight: 600 }}>MOQ (Min. Order Qty)</label>
                  <input
                    type="number"
                    value={form.moq}
                    onChange={(e) => setForm({ ...form, moq: e.target.value })}
                    style={{ width: '100%', padding: '8px 12px', borderRadius: '8px', border: '1px solid #cbd5e1', marginTop: '4px' }}
                  />
                </div>
              </div>

              <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr 1fr', gap: '12px' }}>
                <div>
                  <label style={{ fontSize: '12px', fontWeight: 600 }}>Kemasan Pengiriman</label>
                  <input
                    type="text"
                    value={form.packaging_type}
                    onChange={(e) => setForm({ ...form, packaging_type: e.target.value })}
                    placeholder="Pallet / Drum / Container"
                    style={{ width: '100%', padding: '8px 12px', borderRadius: '8px', border: '1px solid #cbd5e1', marginTop: '4px' }}
                  />
                </div>

                <div>
                  <label style={{ fontSize: '12px', fontWeight: 600 }}>Berat Bersih (kg)</label>
                  <input
                    step="0.1"
                    type="number"
                    value={form.weight_kg}
                    onChange={(e) => setForm({ ...form, weight_kg: e.target.value })}
                    style={{ width: '100%', padding: '8px 12px', borderRadius: '8px', border: '1px solid #cbd5e1', marginTop: '4px' }}
                  />
                </div>

                <div>
                  <label style={{ fontSize: '12px', fontWeight: 600 }}>Jumlah Stok</label>
                  <input
                    type="number"
                    value={form.stock}
                    onChange={(e) => setForm({ ...form, stock: e.target.value })}
                    style={{ width: '100%', padding: '8px 12px', borderRadius: '8px', border: '1px solid #cbd5e1', marginTop: '4px' }}
                  />
                </div>
              </div>

              <div>
                <label style={{ fontSize: '12px', fontWeight: 600 }}>URL Gambar Produk</label>
                <input
                  type="text"
                  value={form.image_url}
                  onChange={(e) => setForm({ ...form, image_url: e.target.value })}
                  placeholder="https://..."
                  style={{ width: '100%', padding: '8px 12px', borderRadius: '8px', border: '1px solid #cbd5e1', marginTop: '4px' }}
                />
              </div>

              <div>
                <label style={{ fontSize: '12px', fontWeight: 600 }}>Deskripsi Singkat / Spek Teknis</label>
                <textarea
                  rows={3}
                  value={form.short_description}
                  onChange={(e) => setForm({ ...form, short_description: e.target.value })}
                  placeholder="Sebutkan grade, kadar air, sertifikasi, atau garansi..."
                  style={{ width: '100%', padding: '8px 12px', borderRadius: '8px', border: '1px solid #cbd5e1', marginTop: '4px' }}
                />
              </div>

              <div style={{ display: 'flex', justifyContent: 'flex-end', gap: '10px', marginTop: '10px' }}>
                <button
                  type="button"
                  onClick={() => setIsModalOpen(false)}
                  style={{ padding: '9px 18px', borderRadius: '8px', border: '1px solid #cbd5e1', background: '#ffffff', cursor: 'pointer' }}
                >
                  Batal
                </button>
                <button
                  disabled={saving}
                  type="submit"
                  style={{
                    padding: '9px 24px',
                    borderRadius: '8px',
                    border: 'none',
                    background: '#2563eb',
                    color: '#ffffff',
                    fontWeight: 700,
                    cursor: saving ? 'not-allowed' : 'pointer',
                  }}
                >
                  {saving ? 'Menyimpan...' : 'Simpan Produk'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
        </div>
      </div>
    </div>
  );
}

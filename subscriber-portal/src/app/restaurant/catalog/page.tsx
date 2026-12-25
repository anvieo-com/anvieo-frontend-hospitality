'use client';

import React, { useState, useMemo } from 'react';
import Link from 'next/link';
import {
  BookOpen, Plus, Search, Filter, Layers, Edit, Trash2,
  CheckCircle2, X, Sliders, DollarSign, Utensils, Tag, Eye
} from 'lucide-react';
import RestaurantNavTabs from '@/components/restaurant/RestaurantNavTabs';

interface ProductItem {
  id: string;
  name: string;
  category: string;
  price: number;
  cost: number;
  is_active: boolean;
  tax_rate: number;
  has_modifiers: boolean;
  sku: string;
}

interface CategoryItem {
  id: string;
  name: string;
  slug: string;
  product_count: number;
  color: string;
  is_active: boolean;
}

interface ModifierGroup {
  id: string;
  name: string;
  type: 'single' | 'multiple';
  options: { label: string; extra_price: number }[];
}

const MOCK_PRODUCTS: ProductItem[] = [
  { id: 'p1', name: 'Nasi Goreng Spesial Anvieo', category: 'Makanan Utama', price: 45000, cost: 16500, is_active: true, tax_rate: 10, has_modifiers: true, sku: 'FNB-NGS-01' },
  { id: 'p2', name: 'Sup Buntut Kuah / Bakar', category: 'Makanan Utama', price: 85000, cost: 38000, is_active: true, tax_rate: 10, has_modifiers: true, sku: 'FNB-SBT-02' },
  { id: 'p3', name: 'Sirloin Steak Meltique 200g', category: 'Makanan Utama', price: 135000, cost: 62000, is_active: true, tax_rate: 10, has_modifiers: true, sku: 'FNB-STK-03' },
  { id: 'p4', name: 'Tahu Cabe Garam', category: 'Makanan Pembuka', price: 28000, cost: 8500, is_active: true, tax_rate: 10, has_modifiers: false, sku: 'FNB-APP-04' },
  { id: 'p5', name: 'Chicken Wings BBQ', category: 'Makanan Pembuka', price: 38000, cost: 15000, is_active: true, tax_rate: 10, has_modifiers: true, sku: 'FNB-APP-05' },
  { id: 'p6', name: 'Es Teh Manis Selasih', category: 'Minuman', price: 15000, cost: 3500, is_active: true, tax_rate: 10, has_modifiers: true, sku: 'BEV-ETM-06' },
  { id: 'p7', name: 'Jus Alpukat Espresso', category: 'Minuman', price: 32000, cost: 11000, is_active: true, tax_rate: 10, has_modifiers: true, sku: 'BEV-JAE-07' },
  { id: 'p8', name: 'Pisang Goreng Keju Aren', category: 'Dessert', price: 25000, cost: 7800, is_active: true, tax_rate: 10, has_modifiers: false, sku: 'DES-PGK-08' },
];

const MOCK_CATEGORIES: CategoryItem[] = [
  { id: 'c1', name: 'Makanan Utama', slug: 'makanan-utama', product_count: 3, color: '#0284c7', is_active: true },
  { id: 'c2', name: 'Makanan Pembuka', slug: 'makanan-pembuka', product_count: 2, color: '#f59e0b', is_active: true },
  { id: 'c3', name: 'Minuman', slug: 'minuman', product_count: 2, color: '#10b981', is_active: true },
  { id: 'c4', name: 'Dessert', slug: 'dessert', product_count: 1, color: '#ec4899', is_active: true },
  { id: 'c5', name: 'Bar & Mocktails', slug: 'bar-mocktails', product_count: 0, color: '#8b5cf6', is_active: true },
];

const MOCK_MODIFIERS: ModifierGroup[] = [
  {
    id: 'm1',
    name: 'Tingkat Kematangan Daging (Steak Doneness)',
    type: 'single',
    options: [
      { label: 'Rare', extra_price: 0 },
      { label: 'Medium Rare', extra_price: 0 },
      { label: 'Medium', extra_price: 0 },
      { label: 'Well Done', extra_price: 0 }
    ]
  },
  {
    id: 'm2',
    name: 'Level Pedas (Chilli Level)',
    type: 'single',
    options: [
      { label: 'Tidak Pedas', extra_price: 0 },
      { label: 'Sedang (Level 1)', extra_price: 0 },
      { label: 'Pedas (Level 2)', extra_price: 0 },
      { label: 'Extra Pedas (Level 3)', extra_price: 3000 }
    ]
  },
  {
    id: 'm3',
    name: 'Topping Tambahan',
    type: 'multiple',
    options: [
      { label: 'Telur Mata Sapi', extra_price: 6000 },
      { label: 'Extra Keju Mozzarella', extra_price: 8000 },
      { label: 'Kerupuk Udang Kaleng', extra_price: 5000 }
    ]
  }
];

export default function RestaurantCatalogPage() {
  const [activeTab, setActiveTab] = useState<'products' | 'categories' | 'modifiers'>('products');
  const [products, setProducts] = useState<ProductItem[]>(MOCK_PRODUCTS);
  const [categories, setCategories] = useState<CategoryItem[]>(MOCK_CATEGORIES);
  const [modifiers, setModifiers] = useState<ModifierGroup[]>(MOCK_MODIFIERS);
  const [search, setSearch] = useState('');
  const [categoryFilter, setCategoryFilter] = useState('all');

  const filteredProducts = useMemo(() => {
    return products.filter(p => {
      if (categoryFilter !== 'all' && p.category !== categoryFilter) return false;
      if (!search.trim()) return true;
      const q = search.toLowerCase();
      return p.name.toLowerCase().includes(q) || p.sku.toLowerCase().includes(q) || p.category.toLowerCase().includes(q);
    });
  }, [products, categoryFilter, search]);

  const formatRupiah = (val: number) => `Rp ${val.toLocaleString('id-ID')}`;

  return (
    <div style={{ minHeight: '100vh', background: 'var(--bg, #f8fafc)', color: 'var(--text-main, #0f172a)' }}>
      <RestaurantNavTabs />

      {/* ── HEADER ── */}
      <header style={{
        background: 'var(--surface, #ffffff)',
        padding: '14px 24px',
        borderBottom: '1px solid var(--border, #e2e8f0)',
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'space-between',
        flexWrap: 'wrap',
        gap: 12
      }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: 12 }}>
          <div style={{
            width: 36,
            height: 36,
            borderRadius: 8,
            background: 'linear-gradient(135deg, #f59e0b, #d97706)',
            color: '#fff',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            boxShadow: '0 2px 6px rgba(245, 158, 11, 0.25)'
          }}>
            <BookOpen size={18} />
          </div>
          <div>
            <h1 style={{ fontSize: 16, fontWeight: 800, margin: 0 }}>Katalog Menu, Kategori &amp; Modifiers</h1>
            <p style={{ fontSize: 11.5, color: 'var(--text-sub, #64748b)', margin: '2px 0 0 0' }}>
              Master data produk F&amp;B, pengelompokan kategori dan varian modifier sesuai spesifikasi Forkiva
            </p>
          </div>
        </div>

        <div style={{ display: 'flex', gap: 8 }}>
          <Link
            href="/restaurant/recipes"
            className="erp-btn"
            style={{ display: 'inline-flex', alignItems: 'center', gap: 6, fontSize: 12, height: 32, textDecoration: 'none' }}
          >
            <span>Buka Resep &amp; BOM</span>
          </Link>
        </div>
      </header>

      {/* ── SUB-TABS ── */}
      <div style={{
        background: 'var(--surface, #ffffff)',
        padding: '10px 24px',
        borderBottom: '1px solid var(--border, #e2e8f0)',
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'space-between',
        flexWrap: 'wrap',
        gap: 12
      }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
          <button
            type="button"
            onClick={() => setActiveTab('products')}
            style={{
              border: 'none',
              background: activeTab === 'products' ? '#0284c7' : 'var(--bg, #f1f5f9)',
              color: activeTab === 'products' ? '#fff' : 'var(--text-sub)',
              padding: '6px 14px',
              borderRadius: 6,
              fontSize: 12,
              fontWeight: 600,
              cursor: 'pointer'
            }}
          >
            Produk Menu ({products.length})
          </button>
          <button
            type="button"
            onClick={() => setActiveTab('categories')}
            style={{
              border: 'none',
              background: activeTab === 'categories' ? '#0284c7' : 'var(--bg, #f1f5f9)',
              color: activeTab === 'categories' ? '#fff' : 'var(--text-sub)',
              padding: '6px 14px',
              borderRadius: 6,
              fontSize: 12,
              fontWeight: 600,
              cursor: 'pointer'
            }}
          >
            Kategori ({categories.length})
          </button>
          <button
            type="button"
            onClick={() => setActiveTab('modifiers')}
            style={{
              border: 'none',
              background: activeTab === 'modifiers' ? '#0284c7' : 'var(--bg, #f1f5f9)',
              color: activeTab === 'modifiers' ? '#fff' : 'var(--text-sub)',
              padding: '6px 14px',
              borderRadius: 6,
              fontSize: 12,
              fontWeight: 600,
              cursor: 'pointer'
            }}
          >
            Grup Opsi &amp; Modifier ({modifiers.length})
          </button>
        </div>

        {activeTab === 'products' && (
          <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
            <select
              value={categoryFilter}
              onChange={e => setCategoryFilter(e.target.value)}
              className="erp-select"
              style={{ height: 30, fontSize: 11.5, padding: '0 8px' }}
            >
              <option value="all">Semua Kategori</option>
              {categories.map(c => <option key={c.id} value={c.name}>{c.name}</option>)}
            </select>

            <div style={{ position: 'relative', width: 200 }}>
              <Search size={13} style={{ position: 'absolute', left: 9, top: 9, color: 'var(--text-faint)' }} />
              <input
                type="text"
                placeholder="Cari menu, SKU..."
                value={search}
                onChange={e => setSearch(e.target.value)}
                className="erp-input"
                style={{ paddingLeft: 28, height: 30, fontSize: 11.5, width: '100%' }}
              />
            </div>
          </div>
        )}
      </div>

      {/* ── CONTENT ── */}
      <div style={{ padding: '20px 24px' }}>
        {activeTab === 'products' && (
          <div className="erp-card" style={{ overflow: 'hidden' }}>
            <table className="erp-table" style={{ width: '100%', fontSize: 12 }}>
              <thead>
                <tr>
                  <th style={{ width: 120 }}>SKU</th>
                  <th>Nama Produk Menu</th>
                  <th style={{ width: 140 }}>Kategori</th>
                  <th style={{ width: 120, textAlign: 'right' }}>Harga Jual</th>
                  <th style={{ width: 120, textAlign: 'right' }}>HPP Bahan</th>
                  <th style={{ width: 100, textAlign: 'center' }}>Margin (%)</th>
                  <th style={{ width: 100, textAlign: 'center' }}>Modifier</th>
                  <th style={{ width: 90, textAlign: 'center' }}>Status</th>
                </tr>
              </thead>
              <tbody>
                {filteredProducts.map(p => {
                  const marginPct = p.price > 0 ? Math.round(((p.price - p.cost) / p.price) * 100) : 0;
                  return (
                    <tr key={p.id}>
                      <td style={{ fontFamily: 'monospace', color: 'var(--text-sub)' }}>{p.sku}</td>
                      <td>
                        <div style={{ fontWeight: 700, color: 'var(--text-main)' }}>{p.name}</div>
                        <div style={{ fontSize: 10.5, color: 'var(--text-faint)' }}>Pajak Restoran PB1: {p.tax_rate}%</div>
                      </td>
                      <td>
                        <span className="chip" style={{ fontSize: 10.5 }}>{p.category}</span>
                      </td>
                      <td style={{ textAlign: 'right', fontWeight: 700, color: 'var(--brand, #0284c7)' }}>
                        {formatRupiah(p.price)}
                      </td>
                      <td style={{ textAlign: 'right', color: 'var(--text-sub)' }}>
                        {formatRupiah(p.cost)}
                      </td>
                      <td style={{ textAlign: 'center' }}>
                        <span style={{ fontWeight: 700, color: marginPct >= 60 ? '#059669' : '#d97706' }}>
                          {marginPct}%
                        </span>
                      </td>
                      <td style={{ textAlign: 'center' }}>
                        {p.has_modifiers ? (
                          <span style={{ fontSize: 10, padding: '2px 6px', background: 'rgba(2,132,199,0.1)', color: '#0284c7', borderRadius: 4, fontWeight: 600 }}>
                            Ada Opsi
                          </span>
                        ) : (
                          <span style={{ fontSize: 10, color: 'var(--text-faint)' }}>Standar</span>
                        )}
                      </td>
                      <td style={{ textAlign: 'center' }}>
                        <span className={`chip ${p.is_active ? 'chip-success' : 'chip-danger'}`} style={{ fontSize: 10 }}>
                          {p.is_active ? 'Aktif' : 'Non-Aktif'}
                        </span>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}

        {activeTab === 'categories' && (
          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(240px, 1fr))', gap: 14 }}>
            {categories.map(c => (
              <div key={c.id} className="erp-card" style={{ padding: 16 }}>
                <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: 8 }}>
                  <div style={{ width: 14, height: 14, borderRadius: 4, background: c.color }} />
                  <span className="chip chip-info" style={{ fontSize: 10 }}>{c.product_count} Menu</span>
                </div>
                <div style={{ fontSize: 14, fontWeight: 700 }}>{c.name}</div>
                <div style={{ fontSize: 11, color: 'var(--text-faint)', marginTop: 2 }}>Slug: /{c.slug}</div>
              </div>
            ))}
          </div>
        )}

        {activeTab === 'modifiers' && (
          <div style={{ display: 'flex', flexDirection: 'column', gap: 14 }}>
            {modifiers.map(m => (
              <div key={m.id} className="erp-card" style={{ padding: 18 }}>
                <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: 12 }}>
                  <div>
                    <h3 style={{ fontSize: 14, fontWeight: 800, margin: 0 }}>{m.name}</h3>
                    <span style={{ fontSize: 11, color: 'var(--text-sub)' }}>
                      Tipe: {m.type === 'single' ? 'Pilihan Tunggal (Radio)' : 'Pilihan Banyak (Checkbox)'}
                    </span>
                  </div>
                </div>

                <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap' }}>
                  {m.options.map(opt => (
                    <div
                      key={opt.label}
                      style={{
                        padding: '6px 12px',
                        borderRadius: 6,
                        background: 'var(--bg, #f8fafc)',
                        border: '1px solid var(--border, #e2e8f0)',
                        fontSize: 11.5,
                        display: 'flex',
                        alignItems: 'center',
                        gap: 8
                      }}
                    >
                      <span>{opt.label}</span>
                      {opt.extra_price > 0 && (
                        <span style={{ color: '#059669', fontWeight: 700 }}>+{formatRupiah(opt.extra_price)}</span>
                      )}
                    </div>
                  ))}
                </div>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}

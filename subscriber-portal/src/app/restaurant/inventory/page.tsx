'use client';

import React, { useState } from 'react';
import Link from 'next/link';
import {
  Boxes, Plus, Search, Filter, AlertTriangle, CheckCircle2,
  RefreshCw, Scale, ArrowRight, ArrowUpRight, Warehouse,
  Clock, FileText, Check, TrendingDown, ArrowDownRight
} from 'lucide-react';
import RestaurantNavTabs from '@/components/restaurant/RestaurantNavTabs';

interface IngredientStock {
  id: string;
  name: string;
  sku: string;
  category: string;
  current_stock: number;
  minimum_stock: number;
  unit: string;
  avco_cost: number;
  is_low_stock: boolean;
}

interface InventoryCountItem {
  id: string;
  count_number: string;
  counted_at: string;
  counted_by: string;
  status: 'draft' | 'approved' | 'rejected';
  total_variance_value: number;
  items_counted: number;
}

const MOCK_STOCK: IngredientStock[] = [
  { id: 'ing-1', name: 'Beras Pulen Super', sku: 'ING-BRS-01', category: 'Bahan Pokok', current_stock: 45.5, minimum_stock: 20, unit: 'kg', avco_cost: 14000, is_low_stock: false },
  { id: 'ing-2', name: 'Daging Ayam Fillet', sku: 'ING-AYM-02', category: 'Daging & Protein', current_stock: 8.2, minimum_stock: 15, unit: 'kg', avco_cost: 50000, is_low_stock: true },
  { id: 'ing-3', name: 'Daging Sapi Meltique', sku: 'ING-SPI-03', category: 'Daging & Protein', current_stock: 4.5, minimum_stock: 10, unit: 'kg', avco_cost: 230000, is_low_stock: true },
  { id: 'ing-4', name: 'Telur Ayam Segar', sku: 'ING-TLR-04', category: 'Bahan Pokok', current_stock: 180, minimum_stock: 60, unit: 'butir', avco_cost: 2500, is_low_stock: false },
  { id: 'ing-5', name: 'Minyak Goreng Sawit', sku: 'ING-MYK-05', category: 'Minyak & Lemak', current_stock: 24, minimum_stock: 12, unit: 'liter', avco_cost: 18000, is_low_stock: false },
  { id: 'ing-6', name: 'Udang Kupas Frozen', sku: 'ING-UDG-06', category: 'Seafood', current_stock: 2.1, minimum_stock: 5, unit: 'kg', avco_cost: 95000, is_low_stock: true },
  { id: 'ing-7', name: 'French Fries Pommes', sku: 'ING-FFP-07', category: 'Frozen Food', current_stock: 16.0, minimum_stock: 8, unit: 'kg', avco_cost: 35000, is_low_stock: false },
  { id: 'ing-8', name: 'Saus Blackpepper Chef', sku: 'ING-SBP-08', category: 'Bumbu & Saus', current_stock: 5.5, minimum_stock: 3, unit: 'liter', avco_cost: 90000, is_low_stock: false },
];

const MOCK_COUNTS: InventoryCountItem[] = [
  { id: 'cnt-1', count_number: 'OPN-202611-001', counted_at: '2026-11-23 23:00', counted_by: 'Chef Juna (Head Chef)', status: 'approved', total_variance_value: -125000, items_counted: 24 },
  { id: 'cnt-2', count_number: 'OPN-202611-002', counted_at: '2026-11-24 14:00', counted_by: 'Siti Rahma (Staff Dapur)', status: 'draft', total_variance_value: 0, items_counted: 12 }
];

export default function RestaurantInventoryPage() {
  const [activeTab, setActiveTab] = useState<'stock' | 'counts' | 'bridge'>('stock');
  const [ingredients, setIngredients] = useState<IngredientStock[]>(MOCK_STOCK);
  const [counts, setCounts] = useState<InventoryCountItem[]>(MOCK_COUNTS);
  const [search, setSearch] = useState('');

  const formatRupiah = (val: number) => `Rp ${val.toLocaleString('id-ID')}`;

  const lowStockCount = ingredients.filter(i => i.is_low_stock).length;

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
            background: 'linear-gradient(135deg, #0d9488, #059669)',
            color: '#fff',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            boxShadow: '0 2px 6px rgba(13, 148, 136, 0.25)'
          }}>
            <Boxes size={18} />
          </div>
          <div>
            <h1 style={{ fontSize: 16, fontWeight: 800, margin: 0 }}>Persediaan &amp; Bahan Baku Dapur (SCM Inventory)</h1>
            <p style={{ fontSize: 11.5, color: 'var(--text-sub, #64748b)', margin: '2px 0 0 0' }}>
              Monitoring stok bahan baku dapur, pemotongan otomatis (*auto-depletion*), dan opname fisik berkala
            </p>
          </div>
        </div>

        {/* Central Warehouse Bridge Link */}
        <Link
          href="/inventory"
          className="erp-btn erp-btn-primary"
          style={{ display: 'inline-flex', alignItems: 'center', gap: 6, fontSize: 12, height: 32, textDecoration: 'none' }}
        >
          <Warehouse size={13} />
          <span>Gudang Pusat Anvieo</span>
          <ArrowUpRight size={11} />
        </Link>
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
            onClick={() => setActiveTab('stock')}
            style={{
              border: 'none',
              background: activeTab === 'stock' ? '#0284c7' : 'var(--bg, #f1f5f9)',
              color: activeTab === 'stock' ? '#fff' : 'var(--text-sub)',
              padding: '6px 14px',
              borderRadius: 6,
              fontSize: 12,
              fontWeight: 600,
              cursor: 'pointer'
            }}
          >
            Stok Bahan Baku ({ingredients.length})
          </button>

          <button
            type="button"
            onClick={() => setActiveTab('counts')}
            style={{
              border: 'none',
              background: activeTab === 'counts' ? '#0284c7' : 'var(--bg, #f1f5f9)',
              color: activeTab === 'counts' ? '#fff' : 'var(--text-sub)',
              padding: '6px 14px',
              borderRadius: 6,
              fontSize: 12,
              fontWeight: 600,
              cursor: 'pointer'
            }}
          >
            Opname Fisik / Counts ({counts.length})
          </button>

          <button
            type="button"
            onClick={() => setActiveTab('bridge')}
            style={{
              border: 'none',
              background: activeTab === 'bridge' ? '#0284c7' : 'var(--bg, #f1f5f9)',
              color: activeTab === 'bridge' ? '#fff' : 'var(--text-sub)',
              padding: '6px 14px',
              borderRadius: 6,
              fontSize: 12,
              fontWeight: 600,
              cursor: 'pointer'
            }}
          >
            Jembatan Pemotongan Stok (Depletion Bridge)
          </button>
        </div>

        {lowStockCount > 0 && activeTab === 'stock' && (
          <div style={{ display: 'flex', alignItems: 'center', gap: 6, fontSize: 11.5, color: '#dc2626', fontWeight: 600 }}>
            <AlertTriangle size={13} />
            <span>{lowStockCount} Bahan di Bawah Batas Minimum!</span>
          </div>
        )}
      </div>

      {/* ── CONTENT ── */}
      <div style={{ padding: '20px 24px' }}>
        {activeTab === 'stock' && (
          <div className="erp-card" style={{ overflow: 'hidden' }}>
            <table className="erp-table" style={{ width: '100%', fontSize: 12 }}>
              <thead>
                <tr>
                  <th style={{ width: 120 }}>SKU</th>
                  <th>Nama Bahan Baku</th>
                  <th style={{ width: 130 }}>Kategori Bahan</th>
                  <th style={{ width: 120, textAlign: 'right' }}>Stok Saat Ini</th>
                  <th style={{ width: 110, textAlign: 'right' }}>Stok Min.</th>
                  <th style={{ width: 130, textAlign: 'right' }}>Harga AVCO</th>
                  <th style={{ width: 140, textAlign: 'right' }}>Nilai Aset Stok</th>
                  <th style={{ width: 100, textAlign: 'center' }}>Kondisi</th>
                </tr>
              </thead>
              <tbody>
                {ingredients.map(ing => (
                  <tr key={ing.id}>
                    <td style={{ fontFamily: 'monospace', color: 'var(--text-sub)' }}>{ing.sku}</td>
                    <td style={{ fontWeight: 600 }}>{ing.name}</td>
                    <td><span className="chip" style={{ fontSize: 10.5 }}>{ing.category}</span></td>
                    <td style={{ textAlign: 'right', fontWeight: 700, color: ing.is_low_stock ? '#dc2626' : 'var(--text-main)' }}>
                      {ing.current_stock} {ing.unit}
                    </td>
                    <td style={{ textAlign: 'right', color: 'var(--text-sub)' }}>{ing.minimum_stock} {ing.unit}</td>
                    <td style={{ textAlign: 'right' }}>{formatRupiah(ing.avco_cost)} / {ing.unit}</td>
                    <td style={{ textAlign: 'right', fontWeight: 600 }}>{formatRupiah(Math.round(ing.current_stock * ing.avco_cost))}</td>
                    <td style={{ textAlign: 'center' }}>
                      <span className={`chip ${ing.is_low_stock ? 'chip-danger' : 'chip-success'}`} style={{ fontSize: 10 }}>
                        {ing.is_low_stock ? 'Menipis' : 'Aman'}
                      </span>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}

        {activeTab === 'counts' && (
          <div className="erp-card" style={{ overflow: 'hidden' }}>
            <table className="erp-table" style={{ width: '100%', fontSize: 12 }}>
              <thead>
                <tr>
                  <th style={{ width: 150 }}>Nomor Opname</th>
                  <th>Waktu Penghitungan</th>
                  <th>Petugas Penghitung</th>
                  <th style={{ width: 120, textAlign: 'center' }}>Item Dihitung</th>
                  <th style={{ width: 150, textAlign: 'right' }}>Nilai Selisih (Variance)</th>
                  <th style={{ width: 100, textAlign: 'center' }}>Status</th>
                </tr>
              </thead>
              <tbody>
                {counts.map(cnt => (
                  <tr key={cnt.id}>
                    <td style={{ fontWeight: 700, color: 'var(--brand, #0284c7)' }}>{cnt.count_number}</td>
                    <td>{cnt.counted_at}</td>
                    <td>{cnt.counted_by}</td>
                    <td style={{ textAlign: 'center' }}>{cnt.items_counted} Bahan</td>
                    <td style={{ textAlign: 'right', fontWeight: 700, color: cnt.total_variance_value < 0 ? '#dc2626' : '#059669' }}>
                      {formatRupiah(cnt.total_variance_value)}
                    </td>
                    <td style={{ textAlign: 'center' }}>
                      <span className={`chip ${cnt.status === 'approved' ? 'chip-success' : 'chip-warning'}`} style={{ fontSize: 10, textTransform: 'uppercase' }}>
                        {cnt.status}
                      </span>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}

        {activeTab === 'bridge' && (
          <div className="erp-card" style={{ padding: 20 }}>
            <div style={{ display: 'flex', alignItems: 'center', gap: 10, marginBottom: 14 }}>
              <Warehouse size={18} color="var(--brand)" />
              <h3 style={{ fontSize: 14, fontWeight: 800, margin: 0 }}>Jembatan Sinkronisasi Persediaan Resto &rarr; Gudang Pusat Anvieo</h3>
            </div>
            <p style={{ fontSize: 12, color: 'var(--text-sub)', lineHeight: 1.5 }}>
              Setiap kali transaksi penjualan POS kasir berstatus <code>PAID</code>, modul resto secara otomatis menghitung pemotongan bahan baku sesuai resep BOM (*Recipe Depletion*). Riwayat tercatat di <code>restaurant_inventory_depletion_logs</code> dan siap disinkronkan ke kartu stok Gudang Pusat Anvieo.
            </p>

            <div style={{ marginTop: 16, padding: 16, background: 'var(--bg, #f8fafc)', borderRadius: 8, border: '1px solid var(--border)' }}>
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                <div>
                  <div style={{ fontWeight: 700, fontSize: 13 }}>Status Jembatan SCM: Aktif &amp; Terhubung</div>
                  <div style={{ fontSize: 11, color: 'var(--text-sub)', marginTop: 2 }}>Sinkronisasi berkala ke Modul Gudang / Inventory Pusat Anvieo ERP</div>
                </div>
                <Link href="/inventory" className="erp-btn erp-btn-primary" style={{ textDecoration: 'none', fontSize: 11.5 }}>
                  Buka Kartu Stok Gudang
                </Link>
              </div>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}

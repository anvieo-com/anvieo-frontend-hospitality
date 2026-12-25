'use client';

import React, { useState } from 'react';
import Link from 'next/link';
import {
  Scale, Plus, Search, Edit, Trash2, Layers, DollarSign,
  AlertTriangle, CheckCircle2, RefreshCw, ChefHat, Info
} from 'lucide-react';
import RestaurantNavTabs from '@/components/restaurant/RestaurantNavTabs';

interface RecipeItem {
  id: string;
  product_name: string;
  category: string;
  selling_price: number;
  calculated_cogs: number;
  target_food_cost_pct: number;
  actual_food_cost_pct: number;
  ingredients: {
    name: string;
    recipe_qty: number;
    unit: string;
    yield_pct: number;
    effective_qty: number;
    cost_per_unit: number;
    subtotal_cost: number;
  }[];
}

const MOCK_RECIPES: RecipeItem[] = [
  {
    id: 'rec-1',
    product_name: 'Nasi Goreng Spesial Anvieo',
    category: 'Makanan Utama',
    selling_price: 45000,
    calculated_cogs: 16500,
    target_food_cost_pct: 35,
    actual_food_cost_pct: 36.6,
    ingredients: [
      { name: 'Beras Pulen', recipe_qty: 150, unit: 'gram', yield_pct: 100, effective_qty: 150, cost_per_unit: 14, subtotal_cost: 2100 },
      { name: 'Daging Ayam Fillet', recipe_qty: 75, unit: 'gram', yield_pct: 90, effective_qty: 83.3, cost_per_unit: 50, subtotal_cost: 4165 },
      { name: 'Telur Ayam', recipe_qty: 1, unit: 'butir', yield_pct: 100, effective_qty: 1, cost_per_unit: 2500, subtotal_cost: 2500 },
      { name: 'Udang Kupas', recipe_qty: 30, unit: 'gram', yield_pct: 85, effective_qty: 35.3, cost_per_unit: 95, subtotal_cost: 3350 },
      { name: 'Bumbu Racik Nasi Goreng', recipe_qty: 25, unit: 'gram', yield_pct: 100, effective_qty: 25, cost_per_unit: 70, subtotal_cost: 1750 },
      { name: 'Minyak Goreng & Pelengkap', recipe_qty: 1, unit: 'porsi', yield_pct: 100, effective_qty: 1, cost_per_unit: 2635, subtotal_cost: 2635 }
    ]
  },
  {
    id: 'rec-2',
    product_name: 'Sirloin Steak Meltique 200g',
    category: 'Makanan Utama',
    selling_price: 135000,
    calculated_cogs: 62000,
    target_food_cost_pct: 45,
    actual_food_cost_pct: 45.9,
    ingredients: [
      { name: 'Daging Sapi Sirloin Meltique', recipe_qty: 200, unit: 'gram', yield_pct: 95, effective_qty: 210.5, cost_per_unit: 230, subtotal_cost: 48415 },
      { name: 'French Fries Pommes', recipe_qty: 120, unit: 'gram', yield_pct: 100, effective_qty: 120, cost_per_unit: 35, subtotal_cost: 4200 },
      { name: 'Mixed Vegetables', recipe_qty: 60, unit: 'gram', yield_pct: 90, effective_qty: 66.7, cost_per_unit: 40, subtotal_cost: 2668 },
      { name: 'Saus Blackpepper', recipe_qty: 50, unit: 'ml', yield_pct: 100, effective_qty: 50, cost_per_unit: 90, subtotal_cost: 4500 },
      { name: 'Butter & Herbs Dressing', recipe_qty: 1, unit: 'porsi', yield_pct: 100, effective_qty: 1, cost_per_unit: 2217, subtotal_cost: 2217 }
    ]
  }
];

export default function RestaurantRecipesPage() {
  const [recipes, setRecipes] = useState<RecipeItem[]>(MOCK_RECIPES);
  const [selectedRecipe, setSelectedRecipe] = useState<RecipeItem>(MOCK_RECIPES[0]);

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
            background: 'linear-gradient(135deg, #0284c7, #0d9488)',
            color: '#fff',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            boxShadow: '0 2px 6px rgba(2, 132, 199, 0.25)'
          }}>
            <Scale size={18} />
          </div>
          <div>
            <h1 style={{ fontSize: 16, fontWeight: 800, margin: 0 }}>Resep &amp; Bill of Materials (BOM Portion Costing)</h1>
            <p style={{ fontSize: 11.5, color: 'var(--text-sub, #64748b)', margin: '2px 0 0 0' }}>
              Perhitungan HPP porsi otomatis, faktor susut (*yield/waste %*), dan harga rata-rata bergerak (AVCO)
            </p>
          </div>
        </div>

        <div style={{ display: 'flex', gap: 8 }}>
          <Link href="/restaurant/inventory" className="erp-btn" style={{ textDecoration: 'none', fontSize: 12, height: 32, display: 'inline-flex', alignItems: 'center', gap: 6 }}>
            <span>Lihat Stok Bahan Dapur</span>
          </Link>
        </div>
      </header>

      {/* ── FORMULA INFO BANNER ── */}
      <div style={{
        margin: '16px 24px 0',
        padding: '10px 16px',
        background: 'rgba(2, 132, 199, 0.06)',
        border: '1px solid rgba(2, 132, 199, 0.2)',
        borderRadius: 8,
        display: 'flex',
        alignItems: 'center',
        gap: 10,
        fontSize: 12,
        color: '#0369a1'
      }}>
        <Info size={16} style={{ flexShrink: 0 }} />
        <div>
          <strong>Standar Kalkulasi HPP Forkiva:</strong> <code>Effective Qty = Recipe Qty / (Yield % / 100)</code> &bull; <code>Total HPP = &Sigma;(Effective Qty &times; Harga AVCO Bahan)</code>. Saat pesanan kasir berstatus *paid*, bahan otomatis terpotong (*auto-depleted*).
        </div>
      </div>

      {/* ── MAIN CONTENT (Split View: Menu List vs Recipe Breakdown) ── */}
      <div style={{ padding: '16px 24px 30px', display: 'grid', gridTemplateColumns: '320px 1fr', gap: 20 }}>
        {/* Left: Recipe Menu Selector */}
        <div className="erp-card" style={{ padding: 16 }}>
          <div style={{ fontSize: 13, fontWeight: 700, marginBottom: 12 }}>Daftar Resep Menu ({recipes.length})</div>
          <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
            {recipes.map(r => {
              const isSelected = selectedRecipe.id === r.id;
              return (
                <div
                  key={r.id}
                  onClick={() => setSelectedRecipe(r)}
                  style={{
                    padding: 12,
                    borderRadius: 8,
                    border: isSelected ? '1.5px solid #0284c7' : '1px solid var(--border)',
                    background: isSelected ? 'rgba(2, 132, 199, 0.06)' : 'var(--surface)',
                    cursor: 'pointer',
                    transition: 'all 0.15s ease'
                  }}
                >
                  <div style={{ fontWeight: 700, fontSize: 13 }}>{r.product_name}</div>
                  <div style={{ fontSize: 11, color: 'var(--text-sub)', marginTop: 2 }}>{r.category}</div>
                  <div style={{ display: 'flex', justifyContent: 'space-between', marginTop: 8, fontSize: 11.5 }}>
                    <span>HPP: <strong>{formatRupiah(r.calculated_cogs)}</strong></span>
                    <span style={{ color: r.actual_food_cost_pct <= r.target_food_cost_pct ? '#059669' : '#d97706', fontWeight: 700 }}>
                      FC: {r.actual_food_cost_pct}%
                    </span>
                  </div>
                </div>
              );
            })}
          </div>
        </div>

        {/* Right: Recipe Breakdown Table */}
        <div className="erp-card" style={{ padding: 20 }}>
          <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', borderBottom: '1px solid var(--border)', paddingBottom: 14 }}>
            <div>
              <h2 style={{ fontSize: 16, fontWeight: 800, margin: 0 }}>{selectedRecipe.product_name}</h2>
              <div style={{ fontSize: 12, color: 'var(--text-sub)', marginTop: 2 }}>
                Kategori: {selectedRecipe.category} &bull; Harga Jual Menu: <strong>{formatRupiah(selectedRecipe.selling_price)}</strong>
              </div>
            </div>

            <div style={{ display: 'flex', gap: 12, textAlign: 'right' }}>
              <div>
                <div style={{ fontSize: 10.5, color: 'var(--text-sub)', textTransform: 'uppercase' }}>Total HPP Bahan</div>
                <div style={{ fontSize: 16, fontWeight: 800, color: 'var(--brand, #0284c7)' }}>
                  {formatRupiah(selectedRecipe.calculated_cogs)}
                </div>
              </div>
              <div>
                <div style={{ fontSize: 10.5, color: 'var(--text-sub)', textTransform: 'uppercase' }}>Food Cost Ratio</div>
                <div style={{ fontSize: 16, fontWeight: 800, color: selectedRecipe.actual_food_cost_pct <= selectedRecipe.target_food_cost_pct ? '#059669' : '#d97706' }}>
                  {selectedRecipe.actual_food_cost_pct}%
                </div>
              </div>
            </div>
          </div>

          {/* Ingredient Items Table */}
          <table className="erp-table" style={{ width: '100%', fontSize: 12, marginTop: 14 }}>
            <thead>
              <tr>
                <th>Nama Bahan Baku</th>
                <th style={{ width: 100, textAlign: 'right' }}>Resep Bersih</th>
                <th style={{ width: 80, textAlign: 'center' }}>Yield %</th>
                <th style={{ width: 110, textAlign: 'right' }}>Kebutuhan Kotor</th>
                <th style={{ width: 120, textAlign: 'right' }}>Harga AVCO</th>
                <th style={{ width: 130, textAlign: 'right' }}>Subtotal Biaya</th>
              </tr>
            </thead>
            <tbody>
              {selectedRecipe.ingredients.map((ing, idx) => (
                <tr key={idx}>
                  <td style={{ fontWeight: 600 }}>{ing.name}</td>
                  <td style={{ textAlign: 'right' }}>{ing.recipe_qty} {ing.unit}</td>
                  <td style={{ textAlign: 'center' }}>
                    <span style={{ fontSize: 10.5, padding: '1px 6px', borderRadius: 4, background: ing.yield_pct < 100 ? '#fef3c7' : '#f1f5f9', color: ing.yield_pct < 100 ? '#b45309' : '#475569' }}>
                      {ing.yield_pct}%
                    </span>
                  </td>
                  <td style={{ textAlign: 'right', fontWeight: 600 }}>{ing.effective_qty.toFixed(1)} {ing.unit}</td>
                  <td style={{ textAlign: 'right', color: 'var(--text-sub)' }}>{formatRupiah(ing.cost_per_unit)} / {ing.unit}</td>
                  <td style={{ textAlign: 'right', fontWeight: 700, color: 'var(--text-main)' }}>{formatRupiah(Math.round(ing.subtotal_cost))}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}

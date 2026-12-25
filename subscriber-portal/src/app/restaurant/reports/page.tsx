'use client';

import React, { useState } from 'react';
import Link from 'next/link';
import {
  BarChart2, Calendar, Download, Filter, ArrowUpRight,
  TrendingUp, DollarSign, UserCheck, AlertCircle, ShoppingBag,
  Clock, ShieldAlert, Award, FileSpreadsheet
} from 'lucide-react';
import RestaurantNavTabs from '@/components/restaurant/RestaurantNavTabs';

interface TopProduct {
  name: string;
  category: string;
  qty_sold: number;
  gross_sales: number;
  food_cost_pct: number;
}

interface ServerPerformance {
  server_name: string;
  order_count: number;
  total_sales: number;
  avg_ticket: number;
  tip_share: number;
}

const MOCK_TOP_PRODUCTS: TopProduct[] = [
  { name: 'Nasi Goreng Kampung Spesial', category: 'Main Course', qty_sold: 142, gross_sales: 7810000, food_cost_pct: 26.4 },
  { name: 'Sop Buntut Bakar Madu', category: 'Main Course', qty_sold: 98, gross_sales: 9310000, food_cost_pct: 32.1 },
  { name: 'Iced Lychee Tea', category: 'Beverages', qty_sold: 210, gross_sales: 5880000, food_cost_pct: 18.2 },
  { name: 'Tahu Cabe Garam', category: 'Appetizer', qty_sold: 115, gross_sales: 3220000, food_cost_pct: 21.0 },
  { name: 'Pisang Goreng Keju Aren', category: 'Dessert', qty_sold: 84, gross_sales: 2352000, food_cost_pct: 24.5 }
];

const MOCK_SERVERS: ServerPerformance[] = [
  { server_name: 'Dedi Kurniawan', order_count: 54, total_sales: 9850000, avg_ticket: 182400, tip_share: 195000 },
  { server_name: 'Dewi Lestari', order_count: 48, total_sales: 8420000, avg_ticket: 175400, tip_share: 168000 },
  { server_name: 'Siti Rahma', order_count: 42, total_sales: 7120000, avg_ticket: 169500, tip_share: 142000 },
  { server_name: 'Budi Santoso', order_count: 28, total_sales: 4610000, avg_ticket: 164600, tip_share: 92000 }
];

export default function RestaurantReportsPage() {
  const [activeTab, setActiveTab] = useState<'sales' | 'servers' | 'foodcost'>('sales');
  const [dateRange, setDateRange] = useState('Bulan Ini (November 2026)');

  return (
    <div style={{ minHeight: '100vh', background: 'var(--bg-app, #f8fafc)', display: 'flex', flexDirection: 'column' }}>
      <RestaurantNavTabs />

      <main style={{ padding: '24px', maxWidth: 1400, margin: '0 auto', width: '100%', flex: 1 }}>
        {/* Header Bar */}
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', marginBottom: 24, flexWrap: 'wrap', gap: 16 }}>
          <div>
            <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
              <div style={{ width: 40, height: 40, borderRadius: 10, background: 'rgba(2, 132, 199, 0.1)', display: 'flex', alignItems: 'center', justifyContent: 'center', color: '#0284c7' }}>
                <BarChart2 size={22} />
              </div>
              <div>
                <h1 style={{ fontSize: 20, fontWeight: 700, margin: 0, color: 'var(--text-main, #0f172a)' }}>
                  Laporan Operasional &amp; Analisis Penjualan Resto
                </h1>
                <p style={{ margin: '3px 0 0', fontSize: 13, color: 'var(--text-sub, #64748b)' }}>
                  Analisis performa menu makanan, produktivitas pramusaji (waiter), dan monitoring Food Cost %.
                </p>
              </div>
            </div>
          </div>

          <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
            <div style={{ display: 'flex', alignItems: 'center', gap: 8, background: 'var(--surface, #ffffff)', padding: '6px 12px', borderRadius: 8, border: '1px solid var(--border, #e2e8f0)', fontSize: 13, fontWeight: 600 }}>
              <Calendar size={15} color="#64748b" />
              <span>{dateRange}</span>
            </div>

            <button
              onClick={() => alert('Mengekspor laporan F&B ke spreadsheet XLS/CSV...')}
              style={{
                display: 'inline-flex',
                alignItems: 'center',
                gap: 6,
                padding: '8px 14px',
                borderRadius: 8,
                border: '1px solid var(--border, #e2e8f0)',
                background: 'var(--surface, #ffffff)',
                fontSize: 13,
                fontWeight: 600,
                color: 'var(--text-main, #0f172a)',
                cursor: 'pointer'
              }}
            >
              <Download size={15} />
              <span>Export Excel</span>
            </button>
          </div>
        </div>

        {/* Centralized Accounting & HR Notice Banner */}
        <div style={{
          background: 'linear-gradient(90deg, #eff6ff 0%, #faf5ff 100%)',
          border: '1px solid #c7d2fe',
          borderRadius: 12,
          padding: '14px 18px',
          marginBottom: 20,
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'space-between',
          flexWrap: 'wrap',
          gap: 12
        }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: 12 }}>
            <div style={{ width: 34, height: 34, borderRadius: 8, background: '#6366f1', display: 'flex', alignItems: 'center', justifyContent: 'center', color: '#ffffff' }}>
              <TrendingUp size={18} />
            </div>
            <div>
              <div style={{ fontSize: 13, fontWeight: 700, color: '#312e81' }}>
                Akses Terpusat Laporan Keuangan ERP &amp; Penggajian Staf
              </div>
              <div style={{ fontSize: 12, color: '#4338ca' }}>
                Laporan Laba Rugi F&amp;B komprehensif, Neraca, serta Kehadiran &amp; Gaji Staf Resto terintegrasi di modul master Anvieo.
              </div>
            </div>
          </div>

          <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
            <Link
              href="/finance/reports"
              style={{
                fontSize: 12,
                fontWeight: 700,
                padding: '6px 12px',
                borderRadius: 8,
                background: '#0284c7',
                color: '#ffffff',
                textDecoration: 'none',
                display: 'inline-flex',
                alignItems: 'center',
                gap: 4
              }}
            >
              <span>Laporan Keuangan ERP</span>
              <ArrowUpRight size={13} />
            </Link>
            <Link
              href="/hrm/reports"
              style={{
                fontSize: 12,
                fontWeight: 700,
                padding: '6px 12px',
                borderRadius: 8,
                background: '#059669',
                color: '#ffffff',
                textDecoration: 'none',
                display: 'inline-flex',
                alignItems: 'center',
                gap: 4
              }}
            >
              <span>Laporan Absensi &amp; HR</span>
              <ArrowUpRight size={13} />
            </Link>
          </div>
        </div>

        {/* Tab Navigation */}
        <div style={{ display: 'flex', gap: 8, borderBottom: '1px solid var(--border, #e2e8f0)', marginBottom: 20 }}>
          <button
            onClick={() => setActiveTab('sales')}
            style={{
              padding: '10px 16px',
              borderBottom: activeTab === 'sales' ? '2px solid #0284c7' : '2px solid transparent',
              background: 'none',
              borderTop: 'none',
              borderLeft: 'none',
              borderRight: 'none',
              fontSize: 13,
              fontWeight: activeTab === 'sales' ? 700 : 500,
              color: activeTab === 'sales' ? '#0284c7' : '#64748b',
              cursor: 'pointer'
            }}
          >
            1. Performa Menu &amp; Produk Terlaris
          </button>
          <button
            onClick={() => setActiveTab('servers')}
            style={{
              padding: '10px 16px',
              borderBottom: activeTab === 'servers' ? '2px solid #0284c7' : '2px solid transparent',
              background: 'none',
              borderTop: 'none',
              borderLeft: 'none',
              borderRight: 'none',
              fontSize: 13,
              fontWeight: activeTab === 'servers' ? 700 : 500,
              color: activeTab === 'servers' ? '#0284c7' : '#64748b',
              cursor: 'pointer'
            }}
          >
            2. Produktivitas Waiter / Server
          </button>
          <button
            onClick={() => setActiveTab('foodcost')}
            style={{
              padding: '10px 16px',
              borderBottom: activeTab === 'foodcost' ? '2px solid #0284c7' : '2px solid transparent',
              background: 'none',
              borderTop: 'none',
              borderLeft: 'none',
              borderRight: 'none',
              fontSize: 13,
              fontWeight: activeTab === 'foodcost' ? 700 : 500,
              color: activeTab === 'foodcost' ? '#0284c7' : '#64748b',
              cursor: 'pointer'
            }}
          >
            3. Analisis Food Cost % &amp; Variansi BOM
          </button>
        </div>

        {/* Tab 1: Top Products */}
        {activeTab === 'sales' && (
          <div style={{ background: 'var(--surface, #ffffff)', borderRadius: 12, border: '1px solid var(--border, #e2e8f0)', overflow: 'hidden' }}>
            <table style={{ width: '100%', borderCollapse: 'collapse', fontSize: 13 }}>
              <thead>
                <tr style={{ background: 'var(--bg-app, #f8fafc)', borderBottom: '1px solid var(--border, #e2e8f0)', textAlign: 'left' }}>
                  <th style={{ padding: '12px 20px', fontWeight: 600, color: 'var(--text-sub, #64748b)' }}>Peringkat &amp; Nama Menu</th>
                  <th style={{ padding: '12px 20px', fontWeight: 600, color: 'var(--text-sub, #64748b)' }}>Kategori</th>
                  <th style={{ padding: '12px 20px', fontWeight: 600, color: 'var(--text-sub, #64748b)', textAlign: 'center' }}>Porsi Terjual</th>
                  <th style={{ padding: '12px 20px', fontWeight: 600, color: 'var(--text-sub, #64748b)', textAlign: 'right' }}>Total Penjualan</th>
                  <th style={{ padding: '12px 20px', fontWeight: 600, color: 'var(--text-sub, #64748b)', textAlign: 'center' }}>HPP / Food Cost</th>
                </tr>
              </thead>
              <tbody>
                {MOCK_TOP_PRODUCTS.map((prod, idx) => (
                  <tr key={idx} style={{ borderBottom: '1px solid var(--border, #e2e8f0)' }}>
                    <td style={{ padding: '14px 20px' }}>
                      <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
                        <span style={{
                          width: 24,
                          height: 24,
                          borderRadius: '50%',
                          background: idx === 0 ? '#fef08a' : idx === 1 ? '#e2e8f0' : '#f1f5f9',
                          color: idx === 0 ? '#854d0e' : '#475569',
                          display: 'flex',
                          alignItems: 'center',
                          justifyContent: 'center',
                          fontSize: 12,
                          fontWeight: 700
                        }}>
                          {idx + 1}
                        </span>
                        <strong style={{ color: 'var(--text-main, #0f172a)' }}>{prod.name}</strong>
                      </div>
                    </td>
                    <td style={{ padding: '14px 20px', color: 'var(--text-sub, #64748b)' }}>{prod.category}</td>
                    <td style={{ padding: '14px 20px', textAlign: 'center', fontWeight: 700 }}>{prod.qty_sold} porsi</td>
                    <td style={{ padding: '14px 20px', textAlign: 'right', fontWeight: 700, color: '#0284c7' }}>
                      Rp {prod.gross_sales.toLocaleString('id-ID')}
                    </td>
                    <td style={{ padding: '14px 20px', textAlign: 'center' }}>
                      <span style={{
                        padding: '3px 8px',
                        borderRadius: 6,
                        fontSize: 11,
                        fontWeight: 700,
                        background: prod.food_cost_pct <= 25 ? 'rgba(16, 185, 129, 0.1)' : 'rgba(234, 88, 12, 0.1)',
                        color: prod.food_cost_pct <= 25 ? '#059669' : '#ea580c'
                      }}>
                        {prod.food_cost_pct}%
                      </span>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}

        {/* Tab 2: Server Performance */}
        {activeTab === 'servers' && (
          <div style={{ background: 'var(--surface, #ffffff)', borderRadius: 12, border: '1px solid var(--border, #e2e8f0)', overflow: 'hidden' }}>
            <table style={{ width: '100%', borderCollapse: 'collapse', fontSize: 13 }}>
              <thead>
                <tr style={{ background: 'var(--bg-app, #f8fafc)', borderBottom: '1px solid var(--border, #e2e8f0)', textAlign: 'left' }}>
                  <th style={{ padding: '12px 20px', fontWeight: 600, color: 'var(--text-sub, #64748b)' }}>Nama Waiter / Server</th>
                  <th style={{ padding: '12px 20px', fontWeight: 600, color: 'var(--text-sub, #64748b)', textAlign: 'center' }}>Pesanan Dilayani</th>
                  <th style={{ padding: '12px 20px', fontWeight: 600, color: 'var(--text-sub, #64748b)', textAlign: 'right' }}>Total Penjualan Tiket</th>
                  <th style={{ padding: '12px 20px', fontWeight: 600, color: 'var(--text-sub, #64748b)', textAlign: 'right' }}>Rata-rata per Bill</th>
                  <th style={{ padding: '12px 20px', fontWeight: 600, color: 'var(--text-sub, #64748b)', textAlign: 'right' }}>Estimasi Alokasi Tip</th>
                </tr>
              </thead>
              <tbody>
                {MOCK_SERVERS.map((srv, idx) => (
                  <tr key={idx} style={{ borderBottom: '1px solid var(--border, #e2e8f0)' }}>
                    <td style={{ padding: '14px 20px', fontWeight: 700, color: 'var(--text-main, #0f172a)' }}>
                      {srv.server_name}
                    </td>
                    <td style={{ padding: '14px 20px', textAlign: 'center', fontWeight: 600 }}>{srv.order_count} meja</td>
                    <td style={{ padding: '14px 20px', textAlign: 'right', fontWeight: 700, color: '#0284c7' }}>
                      Rp {srv.total_sales.toLocaleString('id-ID')}
                    </td>
                    <td style={{ padding: '14px 20px', textAlign: 'right', color: 'var(--text-sub, #64748b)' }}>
                      Rp {srv.avg_ticket.toLocaleString('id-ID')}
                    </td>
                    <td style={{ padding: '14px 20px', textAlign: 'right', fontWeight: 700, color: '#059669' }}>
                      Rp {srv.tip_share.toLocaleString('id-ID')}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}

        {/* Tab 3: Food Cost Variance */}
        {activeTab === 'foodcost' && (
          <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 20 }}>
            <div style={{ background: 'var(--surface, #ffffff)', padding: '20px', borderRadius: 12, border: '1px solid var(--border, #e2e8f0)' }}>
              <h3 style={{ fontSize: 15, fontWeight: 700, margin: '0 0 12px', color: 'var(--text-main, #0f172a)' }}>
                Target vs Aktual Food Cost Resto
              </h3>
              <div style={{ display: 'flex', flexDirection: 'column', gap: 14 }}>
                <div>
                  <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: 13, marginBottom: 4 }}>
                    <span>Target Food Cost Standar:</span>
                    <strong>28.0%</strong>
                  </div>
                  <div style={{ width: '100%', height: 8, background: '#e2e8f0', borderRadius: 4, overflow: 'hidden' }}>
                    <div style={{ width: '28%', height: '100%', background: '#64748b' }} />
                  </div>
                </div>

                <div>
                  <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: 13, marginBottom: 4 }}>
                    <span>Aktual Food Cost Bulan Ini:</span>
                    <strong style={{ color: '#059669' }}>26.8% (Efisien)</strong>
                  </div>
                  <div style={{ width: '100%', height: 8, background: '#e2e8f0', borderRadius: 4, overflow: 'hidden' }}>
                    <div style={{ width: '26.8%', height: '100%', background: '#059669' }} />
                  </div>
                </div>
              </div>
            </div>

            <div style={{ background: 'var(--surface, #ffffff)', padding: '20px', borderRadius: 12, border: '1px solid var(--border, #e2e8f0)' }}>
              <h3 style={{ fontSize: 15, fontWeight: 700, margin: '0 0 12px', color: 'var(--text-main, #0f172a)' }}>
                Efisiensi Resep &amp; Depletion Otomatis
              </h3>
              <p style={{ fontSize: 13, color: 'var(--text-sub, #64748b)', lineHeight: 1.5 }}>
                Depletion bahan baku otomatis mengurangi stok secara akurat saat pesanan kasir berstatus <em>PAID</em> berdasarkan formula BOM:
                <br />
                <code style={{ background: 'var(--bg-app, #f8fafc)', padding: '4px 8px', borderRadius: 4, display: 'inline-block', marginTop: 6, color: '#0284c7' }}>
                  Effective Qty = Recipe Qty / (Yield % / 100)
                </code>
              </p>
            </div>
          </div>
        )}
      </main>
    </div>
  );
}

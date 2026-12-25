'use client';
import React, { useState, useEffect, useCallback } from 'react';
import { Package, DollarSign, AlertTriangle, XCircle, CheckCircle, AlertCircle, ArrowDown, ArrowUp, TrendingDown, Check } from 'lucide-react';
import { api } from '@/lib/api';
import { usePerm } from '@/components/PermissionGate';
import LoadingOverlay from '@/components/LoadingOverlay';
import DashboardSliderDrawer from '@/components/dashboard/DashboardSliderDrawer';

const fmt = (n: number) => new Intl.NumberFormat('id-ID', { minimumFractionDigits: 0 }).format(n);
const fmtRp = (n: number) => `Rp ${new Intl.NumberFormat('id-ID', { minimumFractionDigits: 0 }).format(n)}`;

const MOVEMENT_COLORS: Record<string, { bg: string; color: string }> = {
  purchase: { bg: '#dcfce7', color: '#16a34a' },
  sale: { bg: '#fee2e2', color: '#dc2626' },
  adjustment: { bg: '#fef3c7', color: '#d97706' },
  transfer: { bg: '#dbeafe', color: '#2563eb' },
  return: { bg: '#f3e8ff', color: '#7c3aed' },
};

export default function InventoryDashboardPage() {
  const { canRead } = usePerm('/inventory/dashboard');
  const [data, setData] = useState<any>(null);
  const [loading, setLoading] = useState(true);
  const [timeFilter, setTimeFilter] = useState<'today' | '7d' | 'mtd' | 'all' | 'custom'>('mtd');
  const [customStartDate, setCustomStartDate] = useState('2026-11-01');
  const [customEndDate, setCustomEndDate] = useState('2026-11-23');
  const [expandedSection, setExpandedSection] = useState<'movements' | 'critical' | null>(null);
  const [toast, setToast] = useState<{ msg: string; ok: boolean } | null>(null);

  const notify = (msg: string, ok = true) => { setToast({ msg, ok }); setTimeout(() => setToast(null), 3500); };

  const fetchData = useCallback(async () => {
    setLoading(true);
    try {
      const res = await api.get('/inventory/dashboard');
      setData(res.success ? res.data : res);
    } catch (e: any) { notify(e?.message || 'Gagal memuat data', false); } finally { setLoading(false); }
  }, []);

  useEffect(() => { fetchData(); }, [fetchData]);

  const summary = data?.summary || {};
  const movements = data?.recent_movements || [];
  const criticalItems = data?.critical_items || [];

  const cards = [
    { label: 'Total Items', value: fmt(summary.total_items || 0), icon: Package, color: '#2563eb', bg: '#eff6ff' },
    { label: 'Total Value', value: fmtRp(summary.total_value || 0), icon: DollarSign, color: '#16a34a', bg: '#f0fdf4' },
    { label: 'Below Minimum', value: fmt(summary.below_minimum || 0), icon: AlertTriangle, color: '#d97706', bg: '#fffbeb' },
    { label: 'Out of Stock', value: fmt(summary.out_of_stock || 0), icon: XCircle, color: '#dc2626', bg: '#fef2f2' },
  ];

  return (
    <div className="erp-page">
      <LoadingOverlay loading={loading} text="Memuat dashboard inventory..." />
      {toast && <div className={`erp-toast ${toast.ok ? 'success' : 'error'}`} style={{ position: 'fixed', top: 20, right: 20, zIndex: 9999 }}>{toast.ok ? <CheckCircle size={14} /> : <AlertCircle size={14} />} {toast.msg}</div>}

      <div className="erp-topbar">
        <div>
          <div className="erp-topbar-title">Inventory Dashboard</div>
          <div className="erp-topbar-sub">Ringkasan Status & Mutasi Persediaan</div>
        </div>
        <div style={{ display: 'flex', gap: 10, alignItems: 'center', flexWrap: 'wrap' }}>
          {/* Time View Filter Buttons */}
          <div className="erp-time-filter-group">
            <button
              type="button"
              className={`erp-time-filter-btn ${timeFilter === 'today' ? 'active' : ''}`}
              onClick={() => { setTimeFilter('today'); fetchData(); }}
            >
              Hari Ini
            </button>
            <button
              type="button"
              className={`erp-time-filter-btn ${timeFilter === '7d' ? 'active' : ''}`}
              onClick={() => { setTimeFilter('7d'); fetchData(); }}
            >
              7 Hari
            </button>
            <button
              type="button"
              className={`erp-time-filter-btn ${timeFilter === 'mtd' ? 'active' : ''}`}
              onClick={() => { setTimeFilter('mtd'); fetchData(); }}
            >
              Bulan Ini
            </button>
            <button
              type="button"
              className={`erp-time-filter-btn ${timeFilter === 'all' ? 'active' : ''}`}
              onClick={() => { setTimeFilter('all'); notify('Filter waktu: Semua Periode'); fetchData(); }}
            >
              Semua
            </button>
          </div>

          <div className="erp-filter-separator" />

          <div style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
            <input
              className="erp-input"
              type="date"
              value={customStartDate}
              onChange={e => setCustomStartDate(e.target.value)}
              style={{ height: 28, fontSize: 11 }}
              title="Tanggal Mulai"
            />
            <span style={{ fontSize: 11, color: 'var(--text-sub)' }}>–</span>
            <input
              className="erp-input"
              type="date"
              value={customEndDate}
              onChange={e => setCustomEndDate(e.target.value)}
              style={{ height: 28, fontSize: 11 }}
              title="Tanggal Akhir"
            />
            <button
              type="button"
              className="erp-btn-icon-apply"
              style={{ height: 28, width: 28 }}
              onClick={() => {
                setTimeFilter('custom');
                fetchData();
                notify(`Filter rentang diterapkan: ${customStartDate} s/d ${customEndDate}`);
              }}
              title="Terapkan Rentang Tanggal"
            >
              <Check size={14} />
            </button>
          </div>
          <button type="button" className="erp-btn" onClick={fetchData} title="Refresh data">
            Refresh
          </button>
        </div>
      </div>

      <div className="erp-scroll">
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(4, 1fr)', gap: 16, marginBottom: 24 }}>
          {cards.map((card, idx) => {
            const Icon = card.icon;
            return (
              <div key={idx} className="erp-card" style={{ padding: 20, display: 'flex', alignItems: 'center', gap: 16 }}>
                <div style={{ width: 48, height: 48, borderRadius: 12, background: card.bg, display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
                  <Icon size={24} color={card.color} />
                </div>
                <div>
                  <div style={{ fontSize: 22, fontWeight: 800, color: card.color, fontFamily: 'monospace' }}>{card.value}</div>
                  <div style={{ fontSize: 12, color: 'var(--text-faint)', marginTop: 2 }}>{card.label}</div>
                </div>
              </div>
            );
          })}
        </div>

        <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 16 }}>
          <div className="erp-card">
            <div style={{ padding: '12px 16px', borderBottom: '1px solid var(--border)', fontWeight: 700, fontSize: 13, display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
              <span>Recent Movements</span>
              <button
                type="button"
                className="erp-btn"
                onClick={() => setExpandedSection('movements')}
                style={{ height: 24, fontSize: 11, padding: '0 8px', fontWeight: 600 }}
                title="Perbesar Pergerakan Stok (Slider 95%)"
              >
                Perbesar 95%
              </button>
            </div>
            <table className="erp-table">
              <thead>
                <tr>
                  <th>Date</th>
                  <th>Type</th>
                  <th>Reference</th>
                  <th style={{ textAlign: 'right' }}>Qty In</th>
                  <th style={{ textAlign: 'right' }}>Qty Out</th>
                </tr>
              </thead>
              <tbody>
                {movements.length === 0 ? (
                  <tr><td colSpan={5} style={{ textAlign: 'center', padding: 30, color: 'var(--text-faint)', fontSize: 12 }}>Belum ada pergerakan stok</td></tr>
                ) : movements.map((m: any, i: number) => {
                  const mc = MOVEMENT_COLORS[m.movement_type] || MOVEMENT_COLORS.adjustment;
                  return (
                    <tr key={i}>
                      <td style={{ fontSize: 11, fontFamily: 'monospace' }}>{m.date || m.movement_date || '-'}</td>
                      <td><span style={{ padding: '2px 8px', borderRadius: 10, fontSize: 10, fontWeight: 700, background: mc.bg, color: mc.color }}>{m.movement_type || '-'}</span></td>
                      <td style={{ fontSize: 11, fontFamily: 'monospace' }}>{m.reference_no || '-'}</td>
                      <td style={{ textAlign: 'right', fontFamily: 'monospace', fontSize: 12, color: '#16a34a' }}>{m.qty_in ? <><ArrowUp size={10} /> {fmt(m.qty_in)}</> : '-'}</td>
                      <td style={{ textAlign: 'right', fontFamily: 'monospace', fontSize: 12, color: '#dc2626' }}>{m.qty_out ? <><ArrowDown size={10} /> {fmt(m.qty_out)}</> : '-'}</td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>

          <div className="erp-card">
            <div style={{ padding: '12px 16px', borderBottom: '1px solid var(--border)', fontWeight: 700, fontSize: 13, display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
              <span>Critical Items</span>
              <button
                type="button"
                className="erp-btn"
                onClick={() => setExpandedSection('critical')}
                style={{ height: 24, fontSize: 11, padding: '0 8px', fontWeight: 600 }}
                title="Perbesar Stok Kritis (Slider 95%)"
              >
                Perbesar 95%
              </button>
            </div>
            <table className="erp-table">
              <thead>
                <tr>
                  <th>Product ID</th>
                  <th>Warehouse</th>
                  <th style={{ textAlign: 'right' }}>Qty</th>
                  <th style={{ textAlign: 'right' }}>Min Stock</th>
                  <th style={{ textAlign: 'center' }}>Status</th>
                </tr>
              </thead>
              <tbody>
                {criticalItems.length === 0 ? (
                  <tr><td colSpan={5} style={{ textAlign: 'center', padding: 30, color: 'var(--text-faint)', fontSize: 12 }}>Semua stok dalam kondisi aman</td></tr>
                ) : criticalItems.map((item: any, i: number) => {
                  const isOut = item.status === 'out_of_stock';
                  return (
                    <tr key={i}>
                      <td style={{ fontSize: 11, fontFamily: 'monospace', fontWeight: 600 }}>{item.product_id}</td>
                      <td style={{ fontSize: 11 }}>{item.warehouse_id || '-'}</td>
                      <td style={{ textAlign: 'right', fontFamily: 'monospace', fontSize: 12, fontWeight: 600, color: isOut ? '#dc2626' : '#d97706' }}>{fmt(item.qty_on_hand || 0)}</td>
                      <td style={{ textAlign: 'right', fontFamily: 'monospace', fontSize: 12 }}>{fmt(item.min_stock || 0)}</td>
                      <td style={{ textAlign: 'center' }}>
                        <span style={{ padding: '2px 8px', borderRadius: 10, fontSize: 10, fontWeight: 700, background: isOut ? '#fee2e2' : '#fef3c7', color: isOut ? '#dc2626' : '#d97706' }}>
                          {isOut ? 'Out of Stock' : 'Low'}
                        </span>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </div>
      </div>

      {/* 95% Slider Drawer for Inventory Dashboard */}
      <DashboardSliderDrawer
        isOpen={Boolean(expandedSection)}
        onClose={() => setExpandedSection(null)}
        title={expandedSection === 'movements' ? 'Riwayat Pergerakan Stok (Recent Movements)' : 'Daftar Barang Stok Kritis (Critical Items)'}
        subtitle="Data inventori ditampilkan secara lengkap pada slider kanan 95%"
      >
        <div className="erp-card" style={{ padding: 20 }}>
          {expandedSection === 'movements' && (
            <table className="erp-table">
              <thead>
                <tr>
                  <th>Tanggal</th>
                  <th>Tipe Mutasi</th>
                  <th>No. Referensi</th>
                  <th style={{ textAlign: 'right' }}>Qty Masuk</th>
                  <th style={{ textAlign: 'right' }}>Qty Keluar</th>
                </tr>
              </thead>
              <tbody>
                {movements.length === 0 ? (
                  <tr><td colSpan={5} style={{ textAlign: 'center', padding: 40, color: 'var(--text-faint)' }}>Belum ada pergerakan stok</td></tr>
                ) : movements.map((m: any, i: number) => {
                  const mc = MOVEMENT_COLORS[m.movement_type] || MOVEMENT_COLORS.adjustment;
                  return (
                    <tr key={i}>
                      <td style={{ fontSize: 12, fontFamily: 'monospace' }}>{m.date || m.movement_date || '-'}</td>
                      <td><span style={{ padding: '4px 10px', borderRadius: 10, fontSize: 11, fontWeight: 700, background: mc.bg, color: mc.color }}>{m.movement_type || '-'}</span></td>
                      <td style={{ fontSize: 12, fontFamily: 'monospace', fontWeight: 600 }}>{m.reference_no || '-'}</td>
                      <td style={{ textAlign: 'right', fontFamily: 'monospace', fontSize: 13, color: '#16a34a', fontWeight: 700 }}>{m.qty_in ? `+${fmt(m.qty_in)}` : '-'}</td>
                      <td style={{ textAlign: 'right', fontFamily: 'monospace', fontSize: 13, color: '#dc2626', fontWeight: 700 }}>{m.qty_out ? `-${fmt(m.qty_out)}` : '-'}</td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          )}

          {expandedSection === 'critical' && (
            <table className="erp-table">
              <thead>
                <tr>
                  <th>Product ID / Nama Barang</th>
                  <th>Gudang / Lokasi</th>
                  <th style={{ textAlign: 'right' }}>Stok Fisik</th>
                  <th style={{ textAlign: 'right' }}>Batas Minimum</th>
                  <th style={{ textAlign: 'center' }}>Status Persediaan</th>
                </tr>
              </thead>
              <tbody>
                {criticalItems.length === 0 ? (
                  <tr><td colSpan={5} style={{ textAlign: 'center', padding: 40, color: 'var(--text-faint)' }}>Semua stok dalam kondisi aman</td></tr>
                ) : criticalItems.map((item: any, i: number) => {
                  const isOut = item.status === 'out_of_stock';
                  return (
                    <tr key={i}>
                      <td style={{ fontSize: 13, fontFamily: 'monospace', fontWeight: 700 }}>{item.product_id}</td>
                      <td style={{ fontSize: 12 }}>{item.warehouse_id || 'Gudang Utama'}</td>
                      <td style={{ textAlign: 'right', fontFamily: 'monospace', fontSize: 14, fontWeight: 700, color: isOut ? '#dc2626' : '#d97706' }}>{fmt(item.qty_on_hand || 0)}</td>
                      <td style={{ textAlign: 'right', fontFamily: 'monospace', fontSize: 13 }}>{fmt(item.min_stock || 0)}</td>
                      <td style={{ textAlign: 'center' }}>
                        <span style={{ padding: '4px 12px', borderRadius: 10, fontSize: 11, fontWeight: 700, background: isOut ? '#fee2e2' : '#fef3c7', color: isOut ? '#dc2626' : '#d97706' }}>
                          {isOut ? 'Habis (Out of Stock)' : 'Stok Menipis (Low)'}
                        </span>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          )}
        </div>
      </DashboardSliderDrawer>
    </div>
  );
}

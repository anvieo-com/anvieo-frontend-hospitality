'use client';

import React, { useState, useEffect, useCallback } from 'react';
import { 
  Warehouse, Grid, Package, TrendingUp, AlertTriangle, 
  ArrowDownLeft, ArrowUpRight, CheckCircle, RefreshCw, Layers, ShieldCheck, MapPin, Check
} from 'lucide-react';
import { api } from '@/lib/api';
import LoadingOverlay from '@/components/LoadingOverlay';

const fmtRp = (n: number) => `Rp ${new Intl.NumberFormat('id-ID', { minimumFractionDigits: 0 }).format(n)}`;
const fmt = (n: number) => new Intl.NumberFormat('id-ID', { minimumFractionDigits: 0 }).format(n);

export default function WarehouseDashboardPage() {
  const [data, setData] = useState<any>(null);
  const [warehouses, setWarehouses] = useState<any[]>([]);
  const [selectedWarehouseId, setSelectedWarehouseId] = useState<string>('');
  const [loading, setLoading] = useState(true);
  const [timeFilter, setTimeFilter] = useState<'today' | '7d' | 'mtd' | 'custom'>('today');
  const [customStartDate, setCustomStartDate] = useState('2026-11-01');
  const [customEndDate, setCustomEndDate] = useState('2026-11-23');

  const loadDashboard = useCallback(async (whId?: string) => {
    setLoading(true);
    try {
      const url = whId ? `/inventory/warehouse-dashboard?warehouse_id=${whId}` : '/inventory/warehouse-dashboard';
      const [dashRes, whRes] = await Promise.all([
        api.get(url),
        api.get('/inventory/warehouses'),
      ]);
      setData(dashRes?.data || dashRes || {});
      setWarehouses(Array.isArray(whRes) ? whRes : whRes?.data || []);
    } catch (err: any) {
      console.error('Error loading warehouse dashboard', err);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadDashboard(selectedWarehouseId);
  }, [loadDashboard, selectedWarehouseId]);

  const summary = data?.summary || {};
  const recentMovements = data?.recent_movements || [];
  const selectedWh = data?.selected_warehouse;

  return (
    <div className="erp-page">
      <LoadingOverlay loading={loading} text="Memuat Dashboard Gudang..." />

      {/* TOPBAR */}
      <div className="erp-topbar">
        <div>
          <div className="erp-topbar-title">Dashboard Operasional Gudang</div>
          <div className="erp-topbar-sub">Okupansi, Stok & Mutasi Gudang</div>
        </div>
        <div style={{ display: 'flex', gap: 10, alignItems: 'center', flexWrap: 'wrap' }}>
          <div className="erp-time-filter-group">
            <button
              type="button"
              className={`erp-time-filter-btn ${timeFilter === 'today' ? 'active' : ''}`}
              onClick={() => { setTimeFilter('today'); loadDashboard(selectedWarehouseId); }}
            >
              Hari Ini
            </button>
            <button
              type="button"
              className={`erp-time-filter-btn ${timeFilter === '7d' ? 'active' : ''}`}
              onClick={() => { setTimeFilter('7d'); loadDashboard(selectedWarehouseId); }}
            >
              7 Hari
            </button>
            <button
              type="button"
              className={`erp-time-filter-btn ${timeFilter === 'mtd' ? 'active' : ''}`}
              onClick={() => { setTimeFilter('mtd'); loadDashboard(selectedWarehouseId); }}
            >
              Bulan Ini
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
                loadDashboard(selectedWarehouseId);
              }}
              title="Terapkan Rentang Tanggal"
            >
              <Check size={14} />
            </button>
          </div>
          <select
            className="erp-input"
            value={selectedWarehouseId}
            onChange={(e) => setSelectedWarehouseId(e.target.value)}
            style={{ width: 220, height: 28, fontSize: 11, fontWeight: 600 }}
          >
            <option value="">Semua Gudang (Konsolidasi)</option>
            {warehouses.map((w) => (
              <option key={w.id} value={w.id}>
                {w.name} ({w.code})
              </option>
            ))}
          </select>

          <button type="button" className="erp-btn" onClick={() => loadDashboard(selectedWarehouseId)} title="Segarkan">
            Refresh
          </button>
        </div>
      </div>

      <div className="erp-scroll">
        {/* SELECTED WAREHOUSE BANNER */}
        {selectedWh && (
          <div className="erp-card" style={{ padding: '12px 18px', marginBottom: 16, background: 'linear-gradient(90deg, #eff6ff 0%, #ffffff 100%)', borderLeft: '4px solid #2563eb' }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: 10 }}>
              <div>
                <div style={{ fontWeight: 800, fontSize: 16, color: '#1e293b', display: 'flex', alignItems: 'center', gap: 8 }}>
                  <Warehouse size={18} color="#2563eb" />
                  {selectedWh.name} ({selectedWh.code})
                </div>
                <div style={{ fontSize: 12, color: '#64748b', display: 'flex', alignItems: 'center', gap: 6, marginTop: 3 }}>
                  <MapPin size={12} /> {selectedWh.address || 'Alamat belum diatur'} • PIC: <strong>{selectedWh.manager_name || '-'}</strong> ({selectedWh.phone || '-'})
                </div>
              </div>
              <div style={{ textAlign: 'right' }}>
                <span style={{
                  padding: '4px 10px',
                  borderRadius: 12,
                  fontSize: 11,
                  fontWeight: 700,
                  background: '#dbeafe',
                  color: '#1d4ed8',
                }}>
                  Tipe: {selectedWh.type} Gudang
                </span>
                <div style={{ fontSize: 11, color: '#64748b', marginTop: 4 }}>
                  Kapasitas: {selectedWh.capacity_cbm ? `${selectedWh.capacity_cbm.toLocaleString()} m³` : '-'}
                </div>
              </div>
            </div>
          </div>
        )}

        {/* METRICS ROW */}
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(4, 1fr)', gap: 16, marginBottom: 20 }}>
          <div className="erp-card" style={{ padding: 18, display: 'flex', alignItems: 'center', gap: 14 }}>
            <div style={{ width: 46, height: 46, borderRadius: 10, background: '#eff6ff', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
              <Package size={22} color="#2563eb" />
            </div>
            <div>
              <div style={{ fontSize: 22, fontWeight: 800, color: '#1e293b' }}>
                {fmt(summary.total_stock_on_hand || 0)}
              </div>
              <div style={{ fontSize: 11, color: 'var(--text-faint)' }}>Total Unit Fisik Tersedia</div>
            </div>
          </div>

          <div className="erp-card" style={{ padding: 18, display: 'flex', alignItems: 'center', gap: 14 }}>
            <div style={{ width: 46, height: 46, borderRadius: 10, background: '#f0fdf4', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
              <TrendingUp size={22} color="#16a34a" />
            </div>
            <div>
              <div style={{ fontSize: 18, fontWeight: 800, color: '#16a34a' }}>
                {fmtRp(summary.total_inventory_value || 0)}
              </div>
              <div style={{ fontSize: 11, color: 'var(--text-faint)' }}>Total Valuasi Aset Stok</div>
            </div>
          </div>

          <div className="erp-card" style={{ padding: 18, display: 'flex', alignItems: 'center', gap: 14 }}>
            <div style={{ width: 46, height: 46, borderRadius: 10, background: '#fef3c7', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
              <ArrowDownLeft size={22} color="#d97706" />
            </div>
            <div>
              <div style={{ fontSize: 22, fontWeight: 800, color: '#d97706' }}>
                {fmt(summary.pending_pos || 0)} PO / {fmt(summary.draft_grs || 0)} GR
              </div>
              <div style={{ fontSize: 11, color: 'var(--text-faint)' }}>Pengadaan & GR Tertunda</div>
            </div>
          </div>

          <div className="erp-card" style={{ padding: 18, display: 'flex', alignItems: 'center', gap: 14 }}>
            <div style={{ width: 46, height: 46, borderRadius: 10, background: '#f5f3ff', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
              <Grid size={22} color="#7c3aed" />
            </div>
            <div>
              <div style={{ fontSize: 22, fontWeight: 800, color: '#7c3aed' }}>
                {fmt(summary.total_bins || 0)} Bin
              </div>
              <div style={{ fontSize: 11, color: 'var(--text-faint)' }}>Titik Rak / Bin Aktif</div>
            </div>
          </div>
        </div>

        {/* RECENT MOVEMENTS & WAREHOUSE CAPACITIES */}
        <div style={{ display: 'grid', gridTemplateColumns: '1.2fr 1fr', gap: 16 }}>
          {/* RECENT MOVEMENTS */}
          <div className="erp-card">
            <div style={{ padding: '14px 18px', borderBottom: '1px solid var(--border)', fontWeight: 700, fontSize: 13, display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
              <span>Pergerakan Stok Terkini (Mutasi Gudang)</span>
              <span style={{ fontSize: 11, color: '#64748b' }}>15 Transaksi Terakhir</span>
            </div>
            <div style={{ overflowX: 'auto' }}>
              <table className="erp-table" style={{ fontSize: 11 }}>
                <thead>
                  <tr>
                    <th>Waktu / Tanggal</th>
                    <th>Tipe</th>
                    <th>Kode / Ref</th>
                    <th style={{ textAlign: 'right' }}>Masuk</th>
                    <th style={{ textAlign: 'right' }}>Keluar</th>
                  </tr>
                </thead>
                <tbody>
                  {recentMovements.length === 0 ? (
                    <tr>
                      <td colSpan={5} style={{ textAlign: 'center', padding: 30, color: '#94a3b8' }}>
                        Belum ada riwayat pergerakan stok
                      </td>
                    </tr>
                  ) : (
                    recentMovements.map((m: any, i: number) => {
                      const isIn = (m.qty_in || 0) > 0;
                      return (
                        <tr key={i}>
                          <td style={{ fontFamily: 'monospace' }}>
                            {m.created_at ? new Date(m.created_at).toLocaleString('id-ID') : m.movement_date || '-'}
                          </td>
                          <td>
                            <span style={{
                              padding: '2px 6px',
                              borderRadius: 4,
                              fontSize: 9,
                              fontWeight: 700,
                              background: isIn ? '#dcfce7' : '#fee2e2',
                              color: isIn ? '#15803d' : '#b91c1c',
                            }}>
                              {m.movement_type}
                            </span>
                          </td>
                          <td style={{ fontFamily: 'monospace' }}>{m.reference_no || '-'}</td>
                          <td style={{ textAlign: 'right', fontWeight: 600, color: '#16a34a' }}>
                            {m.qty_in ? `+${fmt(m.qty_in)}` : '-'}
                          </td>
                          <td style={{ textAlign: 'right', fontWeight: 600, color: '#dc2626' }}>
                            {m.qty_out ? `-${fmt(m.qty_out)}` : '-'}
                          </td>
                        </tr>
                      );
                    })
                  )}
                </tbody>
              </table>
            </div>
          </div>

          {/* RIGHT: LIST OF ALL WAREHOUSES & STATUS */}
          <div className="erp-card" style={{ padding: 18 }}>
            <div style={{ fontWeight: 700, fontSize: 13, marginBottom: 14, borderBottom: '1px solid var(--border)', paddingBottom: 8 }}>
              Kapasitas & Status Antar Gudang
            </div>

            <div style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
              {warehouses.map((w) => {
                const isCurrent = selectedWarehouseId === w.id;
                return (
                  <div
                    key={w.id}
                    onClick={() => setSelectedWarehouseId(w.id)}
                    style={{
                      padding: 12,
                      borderRadius: 8,
                      border: isCurrent ? '2px solid #2563eb' : '1px solid var(--border)',
                      background: isCurrent ? '#f8fafc' : '#ffffff',
                      cursor: 'pointer',
                      transition: 'all 0.2s',
                    }}
                  >
                    <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                      <div style={{ fontWeight: 700, fontSize: 13, color: '#1e293b' }}>
                        {w.name}
                      </div>
                      <span style={{
                        fontSize: 10,
                        fontWeight: 700,
                        padding: '2px 6px',
                        borderRadius: 4,
                        background: w.type === 'Central' ? '#dbeafe' : '#f1f5f9',
                        color: w.type === 'Central' ? '#1d4ed8' : '#475569',
                      }}>
                        {w.code}
                      </span>
                    </div>

                    <div style={{ fontSize: 11, color: '#64748b', marginTop: 4 }}>
                      {w.address || 'Alamat belum diatur'}
                    </div>

                    <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginTop: 8, fontSize: 11 }}>
                      <div>Kapasitas: <strong>{w.capacity_cbm ? `${w.capacity_cbm.toLocaleString()} m³` : '-'}</strong></div>
                      <div>Rak: <strong>{w.bins_count || 0} Bin</strong></div>
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}

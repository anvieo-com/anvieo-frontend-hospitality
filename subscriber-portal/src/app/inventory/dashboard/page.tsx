'use client';
import React, { useState, useEffect, useCallback } from 'react';
import { Package, DollarSign, AlertTriangle, XCircle, CheckCircle, AlertCircle, ArrowDown, ArrowUp, TrendingDown } from 'lucide-react';
import { api } from '@/lib/api';
import { usePerm } from '@/components/PermissionGate';
import LoadingOverlay from '@/components/LoadingOverlay';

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
          <div className="erp-topbar-sub">Ringkasan status persediaan</div>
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
            <div style={{ padding: '12px 16px', borderBottom: '1px solid var(--border)', fontWeight: 700, fontSize: 13 }}>Recent Movements</div>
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
            <div style={{ padding: '12px 16px', borderBottom: '1px solid var(--border)', fontWeight: 700, fontSize: 13 }}>Critical Items</div>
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
    </div>
  );
}

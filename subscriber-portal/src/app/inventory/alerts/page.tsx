'use client';

import React, { useState, useEffect, useCallback } from 'react';
import { AlertTriangle, Package, ChevronLeft, ChevronRight, Loader2 } from 'lucide-react';
import { api } from '@/lib/api';
import { usePerm } from '@/components/PermissionGate';
import LoadingOverlay from '@/components/LoadingOverlay';

const fmt = (n: number | string) => new Intl.NumberFormat('id-ID', { minimumFractionDigits: 0 }).format(Number(n));

const STATUS_BADGES: Record<string, { bg: string; color: string; label: string }> = {
  low: { bg: '#fef3c7', color: '#d97706', label: 'Stok Rendah' },
  out_of_stock: { bg: '#fee2e2', color: '#dc2626', label: 'Habis' },
};

export default function AlertsPage() {
  const { canRead } = usePerm('/inventory/alerts');
  const [items, setItems] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [page, setPage] = useState(1);
  const [totalPages, setTotalPages] = useState(1);
  const [toast, setToast] = useState<{ msg: string; ok: boolean } | null>(null);
  const notify = (msg: string, ok = true) => { setToast({ msg, ok }); setTimeout(() => setToast(null), 3500); };

  const fetchData = useCallback(async () => {
    setLoading(true);
    try {
      const params = new URLSearchParams();
      params.set('page', String(page));
      params.set('limit', '50');
      const res = await api.get(`/inventory/alerts?${params}`);
      setItems(res.data || []);
      setTotalPages(res.total_pages || 1);
    } catch (e: any) { notify(e?.message || 'Gagal memuat data', false); }
    finally { setLoading(false); }
  }, [page]);

  useEffect(() => { fetchData(); }, [fetchData]);

  return (
    <div className="erp-page">
      <LoadingOverlay loading={loading} text="Memuat alert stok..." />
      {toast && <div className={`erp-toast ${toast.ok ? 'success' : 'error'}`} style={{ position: 'fixed', top: 20, right: 20, zIndex: 9999 }}>{toast.msg}</div>}

      <div className="erp-topbar">
        <div>
          <div className="erp-topbar-title">Alert Stok</div>
          <div className="erp-topbar-sub">Item di bawah minimum stock</div>
        </div>
      </div>

      <div className="erp-scroll">
        <div className="erp-card">
          <table className="erp-table">
            <thead>
              <tr>
                <th>Product ID</th>
                <th>Warehouse ID</th>
                <th style={{ textAlign: 'right' }}>Qty On Hand</th>
                <th style={{ textAlign: 'right' }}>Min Stock</th>
                <th style={{ textAlign: 'right' }}>Reorder Point</th>
                <th>Status</th>
              </tr>
            </thead>
            <tbody>
              {items.length === 0 ? (
                <tr><td colSpan={6} style={{ textAlign: 'center', padding: 40, color: 'var(--text-faint)' }}>
                  <Package size={32} style={{ opacity: 0.3, marginBottom: 8 }} />
                  <p>Semua stok dalam kondisi aman</p>
                </td></tr>
              ) : items.map((item, idx) => {
                const st = STATUS_BADGES[item.status] || STATUS_BADGES.low;
                return (
                  <tr key={idx}>
                    <td style={{ fontSize: 12, fontFamily: 'monospace' }}>{item.product_id}</td>
                    <td style={{ fontSize: 12, fontFamily: 'monospace' }}>{item.warehouse_id}</td>
                    <td style={{ textAlign: 'right', fontWeight: 600, color: Number(item.qty_on_hand) <= 0 ? '#dc2626' : '#d97706' }}>{fmt(item.qty_on_hand)}</td>
                    <td style={{ textAlign: 'right' }}>{fmt(item.min_stock)}</td>
                    <td style={{ textAlign: 'right' }}>{fmt(item.reorder_point)}</td>
                    <td><span style={{ padding: '2px 8px', borderRadius: 10, fontSize: 10, fontWeight: 700, background: st.bg, color: st.color }}>{st.label}</span></td>
                  </tr>
                );
              })}
            </tbody>
          </table>
          {items.length > 0 && (
            <div style={{ padding: '10px 16px', borderTop: '1px solid var(--border)', background: '#fcfcfd', display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
              <span style={{ fontSize: 11, color: 'var(--text-faint)' }}>Halaman {page} dari {totalPages}</span>
              <div style={{ display: 'flex', gap: 4 }}>
                <button className="erp-btn-icon" disabled={page <= 1} onClick={() => setPage(p => p - 1)}><ChevronLeft size={14} /></button>
                <button className="erp-btn-icon" disabled={page >= totalPages} onClick={() => setPage(p => p + 1)}><ChevronRight size={14} /></button>
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}

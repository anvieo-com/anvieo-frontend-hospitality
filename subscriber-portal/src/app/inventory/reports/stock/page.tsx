'use client';

import React, { useState, useEffect, useCallback } from 'react';
import { FileText, Search, Loader2, ChevronLeft, ChevronRight, Download } from 'lucide-react';
import { api } from '@/lib/api';
import { usePerm } from '@/components/PermissionGate';
import LoadingOverlay from '@/components/LoadingOverlay';

const fmt = (n: number | string) => new Intl.NumberFormat('id-ID', { minimumFractionDigits: 0 }).format(Number(n));

const STATUS_BADGES: Record<string, { bg: string; color: string; label: string }> = {
  normal: { bg: '#d1fae5', color: '#059669', label: 'Normal' },
  low: { bg: '#fef3c7', color: '#d97706', label: 'Rendah' },
  out_of_stock: { bg: '#fee2e2', color: '#dc2626', label: 'Habis' },
};

export default function StockReportPage() {
  const { canRead, canExport } = usePerm('/inventory/reports/stock');
  const [items, setItems] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [warehouseFilter, setWarehouseFilter] = useState('');
  const [page, setPage] = useState(1);
  const [totalPages, setTotalPages] = useState(1);
  const [total, setTotal] = useState(0);
  const [toast, setToast] = useState<{ msg: string; ok: boolean } | null>(null);
  const notify = (msg: string, ok = true) => { setToast({ msg, ok }); setTimeout(() => setToast(null), 3500); };

  const fetchData = useCallback(async () => {
    setLoading(true);
    try {
      const params = new URLSearchParams();
      params.set('page', String(page));
      params.set('limit', '50');
      if (warehouseFilter) params.set('warehouse_id', warehouseFilter);
      const res = await api.get(`/inventory/reports/stock?${params}`);
      setItems(res.data || []);
      setTotal(res.total || 0);
      setTotalPages(res.total_pages || 1);
    } catch (e: any) { notify(e?.message || 'Gagal memuat data', false); }
    finally { setLoading(false); }
  }, [page, warehouseFilter]);

  useEffect(() => { fetchData(); }, [fetchData]);

  const totalValue = items.reduce((sum, item) => sum + Number(item.total_value || 0), 0);

  return (
    <div className="erp-page">
      <LoadingOverlay loading={loading} text="Memuat laporan stok..." />
      {toast && <div className={`erp-toast ${toast.ok ? 'success' : 'error'}`} style={{ position: 'fixed', top: 20, right: 20, zIndex: 9999 }}>{toast.msg}</div>}

      <div className="erp-topbar">
        <div>
          <div className="erp-topbar-title">Laporan Stok</div>
          <div className="erp-topbar-sub">Daftar persediaan per item per gudang</div>
        </div>
      </div>

      <div className="erp-scroll">
        <div style={{ display: 'flex', gap: 10, marginBottom: 16 }}>
          <div style={{ flex: 1, position: 'relative' }}>
            <Search size={14} style={{ position: 'absolute', left: 10, top: '50%', transform: 'translateY(-50%)', color: 'var(--text-faint)' }} />
            <input className="erp-input" style={{ paddingLeft: 32 }} placeholder="Filter Warehouse ID..." value={warehouseFilter} onChange={e => { setWarehouseFilter(e.target.value); setPage(1); }} />
          </div>
        </div>

        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(2, 1fr)', gap: 16, marginBottom: 16 }}>
          <div className="erp-card" style={{ padding: 16 }}>
            <div style={{ fontSize: 11, color: 'var(--text-faint)' }}>Total Item</div>
            <div style={{ fontSize: 20, fontWeight: 700 }}>{total}</div>
          </div>
          <div className="erp-card" style={{ padding: 16 }}>
            <div style={{ fontSize: 11, color: 'var(--text-faint)' }}>Total Nilai Persediaan</div>
            <div style={{ fontSize: 20, fontWeight: 700 }}>Rp {fmt(totalValue)}</div>
          </div>
        </div>

        <div className="erp-card">
          <table className="erp-table">
            <thead>
              <tr><th>Product ID</th><th>Warehouse ID</th><th style={{ textAlign: 'right' }}>Qty On Hand</th><th style={{ textAlign: 'right' }}>Qty Available</th><th style={{ textAlign: 'right' }}>Unit Cost</th><th style={{ textAlign: 'right' }}>Total Value</th><th style={{ textAlign: 'right' }}>Min Stock</th><th>Status</th></tr>
            </thead>
            <tbody>
              {items.length === 0 ? (
                <tr><td colSpan={8} style={{ textAlign: 'center', padding: 40, color: 'var(--text-faint)' }}><FileText size={32} style={{ opacity: 0.3, marginBottom: 8 }} /><p>Tidak ada data stok</p></td></tr>
              ) : items.map((item, idx) => {
                const st = STATUS_BADGES[item.status] || STATUS_BADGES.normal;
                return (
                  <tr key={idx}>
                    <td style={{ fontSize: 12, fontFamily: 'monospace' }}>{item.product_id}</td>
                    <td style={{ fontSize: 12, fontFamily: 'monospace' }}>{item.warehouse_id}</td>
                    <td style={{ textAlign: 'right', fontWeight: 600 }}>{fmt(item.qty_on_hand)}</td>
                    <td style={{ textAlign: 'right' }}>{fmt(item.qty_available)}</td>
                    <td style={{ textAlign: 'right' }}>Rp {fmt(item.unit_cost)}</td>
                    <td style={{ textAlign: 'right', fontWeight: 600 }}>Rp {fmt(item.total_value)}</td>
                    <td style={{ textAlign: 'right' }}>{fmt(item.min_stock)}</td>
                    <td><span style={{ padding: '2px 8px', borderRadius: 10, fontSize: 10, fontWeight: 700, background: st.bg, color: st.color }}>{st.label}</span></td>
                  </tr>
                );
              })}
            </tbody>
            {items.length > 0 && (
              <tfoot>
                <tr style={{ fontWeight: 700, background: '#f9fafb' }}>
                  <td colSpan={5} style={{ textAlign: 'right' }}>Grand Total</td>
                  <td style={{ textAlign: 'right' }}>Rp {fmt(totalValue)}</td>
                  <td colSpan={2}></td>
                </tr>
              </tfoot>
            )}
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

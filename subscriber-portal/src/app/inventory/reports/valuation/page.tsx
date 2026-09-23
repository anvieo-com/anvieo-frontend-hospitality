'use client';

import React, { useState, useCallback } from 'react';
import { Search, Loader2, CheckCircle, AlertCircle, DollarSign, Package, Boxes } from 'lucide-react';
import { api } from '@/lib/api';
import { usePerm } from '@/components/PermissionGate';
import LoadingOverlay from '@/components/LoadingOverlay';

interface ValuationRow {
  product_id: string;
  warehouse_id: string;
  qty_on_hand: number;
  unit_cost: number;
  total_value: number;
}

interface ValuationData {
  data: ValuationRow[];
  grand_total: number;
  total_items: number;
}

const fmt = (n: number) => new Intl.NumberFormat('id-ID', { minimumFractionDigits: 0 }).format(n);

export default function ValuationReportPage() {
  const { canRead } = usePerm('/inventory/reports/valuation');
  const [loading, setLoading] = useState(false);
  const [groupBy, setGroupBy] = useState('warehouse');
  const [data, setData] = useState<ValuationData | null>(null);
  const [toast, setToast] = useState<{ msg: string; ok: boolean } | null>(null);

  const notify = (msg: string, ok = true) => { setToast({ msg, ok }); setTimeout(() => setToast(null), 3500); };

  const fetchReport = useCallback(async () => {
    setLoading(true);
    try {
      const res = await api.get(`/inventory/reports/valuation?group_by=${groupBy}`);
      const result = res.data || res;
      setData(result);
    } catch (e: any) { notify(e?.message || 'Gagal memuat laporan', false); } finally { setLoading(false); }
  }, [groupBy]);

  return (
    <div className="erp-page">
      <LoadingOverlay loading={loading} text="Memuat laporan valuasi..." />
      {toast && <div className={`erp-toast ${toast.ok ? 'success' : 'error'}`} style={{ position: 'fixed', top: 20, right: 20, zIndex: 9999 }}>{toast.ok ? <CheckCircle size={14} /> : <AlertCircle size={14} />} {toast.msg}</div>}

      <div className="erp-topbar">
        <div>
          <div className="erp-topbar-title">Laporan Valuasi Persediaan</div>
          <div className="erp-topbar-sub">Inventory Valuation Report</div>
        </div>
      </div>

      <div className="erp-scroll">
        <div className="erp-card" style={{ marginBottom: 16 }}>
          <div style={{ display: 'flex', gap: 10, alignItems: 'flex-end' }}>
            <div className="erp-field" style={{ minWidth: 180 }}>
              <label className="erp-label">Group By</label>
              <select className="erp-select" value={groupBy} onChange={e => setGroupBy(e.target.value)}>
                <option value="warehouse">Warehouse</option>
                <option value="category">Category</option>
                <option value="product">Product</option>
              </select>
            </div>
            <button className="erp-btn erp-btn-primary" onClick={fetchReport} disabled={loading} style={{ height: 34 }}>
              {loading ? <Loader2 size={14} className="erp-spin" /> : <Search size={14} />} Tampilkan
            </button>
          </div>
        </div>

        {data && (
          <div style={{ display: 'flex', flexDirection: 'column', gap: 16 }}>
            <div style={{ display: 'flex', gap: 12 }}>
              <div className="erp-card" style={{ flex: 1, padding: 16 }}>
                <div style={{ display: 'flex', alignItems: 'center', gap: 8, marginBottom: 4 }}>
                  <Package size={16} color="#2563eb" />
                  <span style={{ fontSize: 12, color: 'var(--text-faint)' }}>Total Items</span>
                </div>
                <div style={{ fontSize: 20, fontWeight: 800, color: '#2563eb' }}>{fmt(data.total_items || 0)}</div>
              </div>
              <div className="erp-card" style={{ flex: 1, padding: 16 }}>
                <div style={{ display: 'flex', alignItems: 'center', gap: 8, marginBottom: 4 }}>
                  <DollarSign size={16} color="#16a34a" />
                  <span style={{ fontSize: 12, color: 'var(--text-faint)' }}>Total Value</span>
                </div>
                <div style={{ fontSize: 20, fontWeight: 800, color: '#16a34a' }}>{fmt(data.grand_total || 0)}</div>
              </div>
            </div>

            <div className="erp-card">
              <table className="erp-table">
                <thead>
                  <tr>
                    <th>Product ID</th>
                    <th>Warehouse ID</th>
                    <th style={{ textAlign: 'right' }}>Qty On Hand</th>
                    <th style={{ textAlign: 'right' }}>Unit Cost</th>
                    <th style={{ textAlign: 'right' }}>Total Value</th>
                  </tr>
                </thead>
                <tbody>
                  {(!data.data || data.data.length === 0) ? (
                    <tr><td colSpan={5} style={{ textAlign: 'center', padding: 30, color: 'var(--text-faint)', fontSize: 12 }}>Tidak ada data valuasi</td></tr>
                  ) : data.data.map((row, idx) => (
                    <tr key={idx}>
                      <td style={{ fontFamily: 'monospace', fontSize: 12, color: '#2563eb' }}>{row.product_id}</td>
                      <td style={{ fontFamily: 'monospace', fontSize: 12 }}>{row.warehouse_id}</td>
                      <td style={{ textAlign: 'right', fontFamily: 'monospace', fontSize: 12 }}>{fmt(row.qty_on_hand)}</td>
                      <td style={{ textAlign: 'right', fontFamily: 'monospace', fontSize: 12 }}>{fmt(row.unit_cost)}</td>
                      <td style={{ textAlign: 'right', fontFamily: 'monospace', fontSize: 12, fontWeight: 600 }}>{fmt(row.total_value)}</td>
                    </tr>
                  ))}
                </tbody>
                <tfoot>
                  <tr style={{ fontWeight: 700, background: '#f0fdf4' }}>
                    <td colSpan={4} style={{ padding: '8px 10px', borderTop: '2px solid #16a34a', textAlign: 'right', fontSize: 12, color: '#16a34a' }}>Grand Total</td>
                    <td style={{ padding: '8px 10px', borderTop: '2px solid #16a34a', textAlign: 'right', fontFamily: 'monospace', fontSize: 13, color: '#16a34a' }}>{fmt(data.grand_total || 0)}</td>
                  </tr>
                </tfoot>
              </table>
            </div>
          </div>
        )}

        {!data && !loading && (
          <div className="erp-card" style={{ textAlign: 'center', padding: 60, color: 'var(--text-faint)' }}>
            <Boxes size={40} style={{ opacity: 0.1, marginBottom: 8 }} />
            <p>Pilih group by dan klik &quot;Tampilkan&quot; untuk melihat laporan valuasi persediaan.</p>
          </div>
        )}
      </div>
    </div>
  );
}

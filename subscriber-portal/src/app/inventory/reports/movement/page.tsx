'use client';

import React, { useState, useCallback } from 'react';
import { Search, Loader2, CheckCircle, AlertCircle, ArrowRightLeft, ChevronLeft, ChevronRight } from 'lucide-react';
import { api } from '@/lib/api';
import { usePerm } from '@/components/PermissionGate';
import LoadingOverlay from '@/components/LoadingOverlay';

interface MovementRow {
  date: string;
  movement_type: string;
  reference_no: string;
  qty_in: number;
  qty_out: number;
  running_qty: number;
  running_value: number;
  notes: string;
}

interface MovementData {
  data: MovementRow[];
  page: number;
  limit: number;
  total: number;
  total_pages: number;
}

const fmt = (n: number) => new Intl.NumberFormat('id-ID', { minimumFractionDigits: 0 }).format(n);

const movementBadges: Record<string, { label: string; bg: string; color: string }> = {
  purchase_receipt: { label: 'Penerimaan', bg: '#dcfce7', color: '#16a34a' },
  sales_delivery: { label: 'Pengiriman', bg: '#fef2f2', color: '#dc2626' },
  adjustment: { label: 'Penyesuaian', bg: '#fff7ed', color: '#ea580c' },
  transfer: { label: 'Transfer', bg: '#eff6ff', color: '#2563eb' },
  return: { label: 'Retur', bg: '#f5f3ff', color: '#7c3aed' },
};

export default function MovementReportPage() {
  const { canRead } = usePerm('/inventory/reports/movement');
  const [loading, setLoading] = useState(false);
  const [productId, setProductId] = useState('');
  const [warehouseId, setWarehouseId] = useState('');
  const [startDate, setStartDate] = useState(() => {
    const now = new Date();
    return `${now.getFullYear()}-01-01`;
  });
  const [endDate, setEndDate] = useState(new Date().toISOString().slice(0, 10));
  const [data, setData] = useState<MovementData | null>(null);
  const [page, setPage] = useState(1);
  const [totalPages, setTotalPages] = useState(1);
  const [toast, setToast] = useState<{ msg: string; ok: boolean } | null>(null);

  const notify = (msg: string, ok = true) => { setToast({ msg, ok }); setTimeout(() => setToast(null), 3500); };

  const fetchReport = useCallback(async (p = 1) => {
    if (!productId.trim()) { notify('Masukkan Product ID', false); return; }
    setLoading(true);
    try {
      let url = `/inventory/reports/movement?product_id=${encodeURIComponent(productId)}&page=${p}&limit=20`;
      if (warehouseId.trim()) url += `&warehouse_id=${encodeURIComponent(warehouseId)}`;
      if (startDate) url += `&start_date=${startDate}`;
      if (endDate) url += `&end_date=${endDate}`;
      const res = await api.get(url);
      const result = res.data || res;
      setData(result);
      setPage(result.page || p);
      setTotalPages(result.total_pages || 1);
    } catch (e: any) { notify(e?.message || 'Gagal memuat laporan', false); } finally { setLoading(false); }
  }, [productId, warehouseId, startDate, endDate]);

  return (
    <div className="erp-page">
      <LoadingOverlay loading={loading} text="Memuat laporan pergerakan stok..." />
      {toast && <div className={`erp-toast ${toast.ok ? 'success' : 'error'}`} style={{ position: 'fixed', top: 20, right: 20, zIndex: 9999 }}>{toast.ok ? <CheckCircle size={14} /> : <AlertCircle size={14} />} {toast.msg}</div>}

      <div className="erp-topbar">
        <div>
          <div className="erp-topbar-title">Laporan Pergerakan Stok</div>
          <div className="erp-topbar-sub">Stock Movement Report</div>
        </div>
      </div>

      <div className="erp-scroll">
        <div className="erp-card" style={{ marginBottom: 16 }}>
          <div style={{ display: 'flex', gap: 10, alignItems: 'flex-end', flexWrap: 'wrap' }}>
            <div className="erp-field" style={{ minWidth: 180 }}>
              <label className="erp-label">Product ID *</label>
              <input className="erp-input" value={productId} onChange={e => setProductId(e.target.value)} placeholder="Masukkan Product ID" />
            </div>
            <div className="erp-field" style={{ minWidth: 180 }}>
              <label className="erp-label">Warehouse ID</label>
              <input className="erp-input" value={warehouseId} onChange={e => setWarehouseId(e.target.value)} placeholder="Opsional" />
            </div>
            <div className="erp-field"><label className="erp-label">Dari Tanggal</label><input className="erp-input" type="date" value={startDate} onChange={e => setStartDate(e.target.value)} /></div>
            <div className="erp-field"><label className="erp-label">Sampai Tanggal</label><input className="erp-input" type="date" value={endDate} onChange={e => setEndDate(e.target.value)} /></div>
            <button className="erp-btn erp-btn-primary" onClick={() => fetchReport(1)} disabled={loading} style={{ height: 34 }}>
              {loading ? <Loader2 size={14} className="erp-spin" /> : <Search size={14} />} Tampilkan
            </button>
          </div>
        </div>

        {data && (
          <div className="erp-card">
            <table className="erp-table">
              <thead>
                <tr>
                  <th style={{ width: 100 }}>Tanggal</th>
                  <th style={{ width: 130 }}>Tipe</th>
                  <th style={{ width: 140 }}>No. Referensi</th>
                  <th style={{ textAlign: 'right' }}>Qty Masuk</th>
                  <th style={{ textAlign: 'right' }}>Qty Keluar</th>
                  <th style={{ textAlign: 'right' }}>Running Qty</th>
                  <th style={{ textAlign: 'right' }}>Running Value</th>
                  <th>Catatan</th>
                </tr>
              </thead>
              <tbody>
                {(!data.data || data.data.length === 0) ? (
                  <tr><td colSpan={8} style={{ textAlign: 'center', padding: 30, color: 'var(--text-faint)', fontSize: 12 }}>Tidak ada data pergerakan stok</td></tr>
                ) : data.data.map((row, idx) => {
                  const badge = movementBadges[row.movement_type] || { label: row.movement_type, bg: '#f1f5f9', color: '#475569' };
                  return (
                    <tr key={idx}>
                      <td style={{ fontSize: 12 }}>{row.date}</td>
                      <td>
                        <span style={{ padding: '2px 8px', borderRadius: 10, fontSize: 10, fontWeight: 700, background: badge.bg, color: badge.color }}>{badge.label}</span>
                      </td>
                      <td style={{ fontFamily: 'monospace', fontSize: 11, color: '#2563eb' }}>{row.reference_no || '-'}</td>
                      <td style={{ textAlign: 'right', fontFamily: 'monospace', fontSize: 12, color: row.qty_in > 0 ? '#16a34a' : 'var(--text-faint)' }}>{row.qty_in > 0 ? fmt(row.qty_in) : '-'}</td>
                      <td style={{ textAlign: 'right', fontFamily: 'monospace', fontSize: 12, color: row.qty_out > 0 ? '#dc2626' : 'var(--text-faint)' }}>{row.qty_out > 0 ? fmt(row.qty_out) : '-'}</td>
                      <td style={{ textAlign: 'right', fontFamily: 'monospace', fontSize: 12, fontWeight: 600 }}>{fmt(row.running_qty)}</td>
                      <td style={{ textAlign: 'right', fontFamily: 'monospace', fontSize: 12 }}>{fmt(row.running_value)}</td>
                      <td style={{ fontSize: 12, color: 'var(--text-faint)' }}>{row.notes || '-'}</td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
            {data.data && data.data.length > 0 && (
              <div style={{ padding: '10px 16px', borderTop: '1px solid var(--border)', background: '#fcfcfd', display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                <span style={{ fontSize: 11, color: 'var(--text-faint)' }}>Halaman {page} dari {totalPages}</span>
                <div style={{ display: 'flex', gap: 4 }}>
                  <button className="erp-btn-icon" disabled={page <= 1} onClick={() => fetchReport(page - 1)}><ChevronLeft size={14} /></button>
                  <button className="erp-btn-icon" disabled={page >= totalPages} onClick={() => fetchReport(page + 1)}><ChevronRight size={14} /></button>
                </div>
              </div>
            )}
          </div>
        )}

        {!data && !loading && (
          <div className="erp-card" style={{ textAlign: 'center', padding: 60, color: 'var(--text-faint)' }}>
            <ArrowRightLeft size={40} style={{ opacity: 0.1, marginBottom: 8 }} />
            <p>Masukkan Product ID dan klik &quot;Tampilkan&quot; untuk melihat laporan pergerakan stok.</p>
          </div>
        )}
      </div>
    </div>
  );
}

'use client';

import React, { useState, useCallback } from 'react';
import { Search, Loader2, CheckCircle, AlertCircle, Clock, ChevronLeft, ChevronRight } from 'lucide-react';
import { api } from '@/lib/api';
import { usePerm } from '@/components/PermissionGate';
import LoadingOverlay from '@/components/LoadingOverlay';

interface SlowMovingRow {
  product_id: string;
  warehouse_id: string;
  qty_on_hand: number;
  total_value: number;
  last_issue_date: string;
  days_idle: number;
}

interface SlowMovingData {
  data: SlowMovingRow[];
  page: number;
  limit: number;
  total: number;
  total_pages: number;
}

const fmt = (n: number) => new Intl.NumberFormat('id-ID', { minimumFractionDigits: 0 }).format(n);

export default function SlowMovingPage() {
  const { canRead } = usePerm('/inventory/reports/slow-moving');
  const [loading, setLoading] = useState(false);
  const [days, setDays] = useState(90);
  const [data, setData] = useState<SlowMovingData | null>(null);
  const [page, setPage] = useState(1);
  const [totalPages, setTotalPages] = useState(1);
  const [toast, setToast] = useState<{ msg: string; ok: boolean } | null>(null);

  const notify = (msg: string, ok = true) => { setToast({ msg, ok }); setTimeout(() => setToast(null), 3500); };

  const fetchReport = useCallback(async (p = 1) => {
    setLoading(true);
    try {
      const res = await api.get(`/inventory/reports/slow-moving?days=${days}&page=${p}&limit=20`);
      const result = res.data || res;
      setData(result);
      setPage(result.page || p);
      setTotalPages(result.total_pages || 1);
    } catch (e: any) { notify(e?.message || 'Gagal memuat laporan', false); } finally { setLoading(false); }
  }, [days]);

  const getDaysColor = (d: number) => {
    if (d > 180) return '#dc2626';
    if (d > 90) return '#ca8a04';
    return '#16a34a';
  };

  const getDaysBg = (d: number) => {
    if (d > 180) return '#fef2f2';
    if (d > 90) return '#fefce8';
    return '#dcfce7';
  };

  return (
    <div className="erp-page">
      <LoadingOverlay loading={loading} text="Memuat slow moving items..." />
      {toast && <div className={`erp-toast ${toast.ok ? 'success' : 'error'}`} style={{ position: 'fixed', top: 20, right: 20, zIndex: 9999 }}>{toast.ok ? <CheckCircle size={14} /> : <AlertCircle size={14} />} {toast.msg}</div>}

      <div className="erp-topbar">
        <div>
          <div className="erp-topbar-title">Slow Moving Items</div>
          <div className="erp-topbar-sub">Item persediaan yang jarang bergerak</div>
        </div>
      </div>

      <div className="erp-scroll">
        <div className="erp-card" style={{ marginBottom: 16 }}>
          <div style={{ display: 'flex', gap: 10, alignItems: 'flex-end' }}>
            <div className="erp-field" style={{ minWidth: 140 }}>
              <label className="erp-label">Days Threshold</label>
              <input className="erp-input" type="number" min={1} value={days} onChange={e => setDays(Number(e.target.value) || 90)} />
            </div>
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
                  <th>Product ID</th>
                  <th>Warehouse ID</th>
                  <th style={{ textAlign: 'right' }}>Qty On Hand</th>
                  <th style={{ textAlign: 'right' }}>Total Value</th>
                  <th>Last Issue Date</th>
                  <th style={{ textAlign: 'center' }}>Days Idle</th>
                </tr>
              </thead>
              <tbody>
                {(!data.data || data.data.length === 0) ? (
                  <tr><td colSpan={6} style={{ textAlign: 'center', padding: 30, color: 'var(--text-faint)', fontSize: 12 }}>Tidak ada item slow moving</td></tr>
                ) : data.data.map((row, idx) => {
                  const color = getDaysColor(row.days_idle);
                  const bg = getDaysBg(row.days_idle);
                  return (
                    <tr key={idx}>
                      <td style={{ fontFamily: 'monospace', fontSize: 12, color: '#2563eb' }}>{row.product_id}</td>
                      <td style={{ fontFamily: 'monospace', fontSize: 12 }}>{row.warehouse_id}</td>
                      <td style={{ textAlign: 'right', fontFamily: 'monospace', fontSize: 12 }}>{fmt(row.qty_on_hand)}</td>
                      <td style={{ textAlign: 'right', fontFamily: 'monospace', fontSize: 12, fontWeight: 600 }}>{fmt(row.total_value)}</td>
                      <td style={{ fontSize: 12 }}>{row.last_issue_date || '-'}</td>
                      <td style={{ textAlign: 'center' }}>
                        <span style={{ padding: '2px 10px', borderRadius: 10, fontSize: 11, fontWeight: 700, background: bg, color }}>{row.days_idle} hari</span>
                      </td>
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
            <Clock size={40} style={{ opacity: 0.1, marginBottom: 8 }} />
            <p>Atur hari threshold dan klik &quot;Tampilkan&quot; untuk melihat item slow moving.</p>
          </div>
        )}
      </div>
    </div>
  );
}

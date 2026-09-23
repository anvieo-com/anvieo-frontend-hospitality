'use client';
import React, { useState, useEffect, useCallback } from 'react';
import { Search, FileText, CheckCircle, AlertCircle, ArrowLeftRight } from 'lucide-react';
import { api } from '@/lib/api';
import LoadingOverlay from '@/components/LoadingOverlay';

const typeLabels: Record<string, string> = { sold: 'Dijual', scrapped: 'Dihapus', donated: 'Disumbangkan' };
const catLabels: Record<string, string> = { tanah: 'Tanah', bangunan: 'Bangunan', kendaraan: 'Kendaraan', mesin: 'Mesin', inventaris: 'Inventaris', komputer_it: 'Komputer/IT' };

export default function DisposalPage() {
  const [items, setItems] = useState<any[]>([]);
  const [total, setTotal] = useState(0);
  const [loading, setLoading] = useState(true);
  const [page, setPage] = useState(1);
  const [toast, setToast] = useState<{ msg: string; ok: boolean } | null>(null);

  const notify = (msg: string, ok = true) => { setToast({ msg, ok }); setTimeout(() => setToast(null), 3500); };
  const fmt = (n: number) => n?.toLocaleString('id-ID', { maximumFractionDigits: 0 }) || '0';

  const fetchData = useCallback(async () => {
    setLoading(true);
    try {
      const res = await api.get(`/fixed-asset/disposal?page=${page}&limit=50`);
      if (res.success) { setItems(res.data || []); setTotal(res.total || 0); }
    } catch {} finally { setLoading(false); }
  }, [page]);

  useEffect(() => { fetchData(); }, [fetchData]);

  return (
    <div className="erp-page">
      <LoadingOverlay loading={loading} text="Memuat data pelepasan..." />
      {toast && <div className={`erp-toast ${toast.ok ? 'success' : 'error'}`} style={{ position: 'fixed', top: 20, right: 20, zIndex: 9999 }}>{toast.ok ? <CheckCircle size={14} /> : <AlertCircle size={14} />} {toast.msg}</div>}

      <div className="erp-topbar">
        <div>
          <div className="erp-topbar-title">Pelepasan Aset</div>
          <div className="erp-topbar-sub">Daftar aset yang sudah di-dispose (dijual, dihapus, disumbangkan)</div>
        </div>
      </div>

      <div className="erp-scroll">
        <div className="erp-card">
          <table className="erp-table">
            <thead>
              <tr>
                <th style={{ width: 100 }}>Kode</th>
                <th>Deskripsi</th>
                <th style={{ width: 100, textAlign: 'center' }}>Kategori</th>
                <th style={{ width: 100, textAlign: 'center' }}>Tipe</th>
                <th style={{ width: 130, textAlign: 'right' }}>Biaya Asal</th>
                <th style={{ width: 130, textAlign: 'right' }}>Akum Depr</th>
                <th style={{ width: 130, textAlign: 'right' }}>Harga Jual</th>
                <th style={{ width: 130, textAlign: 'right' }}>Gain/Loss</th>
                <th style={{ width: 100 }}>Tanggal</th>
              </tr>
            </thead>
            <tbody>
              {items.length === 0 ? (
                <tr><td colSpan={9} style={{ textAlign: 'center', padding: 40, color: 'var(--text-faint)' }}><ArrowLeftRight size={32} style={{ opacity: 0.1, marginBottom: 8 }} /><p>Belum ada aset yang di-dispose.</p></td></tr>
              ) : items.map((item: any) => {
                const gl = item.disposal_gain_loss || 0;
                const isGain = gl < 0;
                return (
                  <tr key={item.id}>
                    <td><span style={{ fontFamily: 'monospace', fontWeight: 700, fontSize: 12, color: '#2563eb' }}>{item.asset_code}</span></td>
                    <td style={{ fontWeight: 500, fontSize: 12 }}>{item.description}</td>
                    <td style={{ textAlign: 'center', fontSize: 11 }}>{catLabels[item.category] || item.category}</td>
                    <td style={{ textAlign: 'center' }}><span style={{ padding: '2px 6px', borderRadius: 8, fontSize: 10, fontWeight: 600, background: '#fef3c7', color: '#92400e' }}>{typeLabels[item.disposal_type] || item.disposal_type}</span></td>
                    <td style={{ textAlign: 'right', fontFamily: 'monospace', fontSize: 12 }}>{fmt(item.acquisition_cost)}</td>
                    <td style={{ textAlign: 'right', fontFamily: 'monospace', fontSize: 12 }}>{fmt(item.accumulated_depreciation)}</td>
                    <td style={{ textAlign: 'right', fontFamily: 'monospace', fontSize: 12 }}>{fmt(item.disposal_price)}</td>
                    <td style={{ textAlign: 'right', fontFamily: 'monospace', fontSize: 12, fontWeight: 700, color: isGain ? '#16a34a' : gl > 0 ? '#dc2626' : 'inherit' }}>
                      {gl !== 0 ? `${isGain ? '+' : '-'} ${fmt(Math.abs(gl))}` : '-'}
                    </td>
                    <td style={{ fontSize: 11 }}>{item.disposal_date}</td>
                  </tr>
                );
              })}
            </tbody>
          </table>
          <div style={{ padding: '10px 16px', borderTop: '1px solid var(--border)', background: '#fcfcfd', fontSize: 11, color: 'var(--text-faint)', display: 'flex', justifyContent: 'space-between' }}>
            <span>Total: {total} pelepasan</span>
            <div style={{ display: 'flex', gap: 8 }}>
              <button className="erp-btn" style={{ padding: '2px 10px', fontSize: 11 }} disabled={page <= 1} onClick={() => setPage(p => p - 1)}>Prev</button>
              <span style={{ lineHeight: '24px' }}>Hal {page}</span>
              <button className="erp-btn" style={{ padding: '2px 10px', fontSize: 11 }} disabled={items.length < 50} onClick={() => setPage(p => p + 1)}>Next</button>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}

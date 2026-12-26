'use client';

import React, { useCallback, useEffect, useState } from 'react';
import { api } from '@/lib/api';
import LoadingOverlay from '@/components/LoadingOverlay';
import {
  EmptyRow, MOVEMENTS, Notice, Pager, ProductSelect, StatusBadge, WarehouseSelect, fmtDate, fmtQty, fmtRp, num, useStockOptions, useToast,
} from '@/components/inventory/shared';

interface Movement {
  id: string; date: string; movement_type: string; reference_no?: string; qty_in: string; qty_out: string;
  running_qty: string; running_value: string; notes?: string; warehouse_name?: string;
}

/** Kartu stok: riwayat masuk, keluar, dan saldo satu barang. */
export default function StockCard({ title, subtitle, url }: { title: string; subtitle: string; url: (productId: string) => string }) {
  const { fail, node } = useToast();
  const { products, warehouses, byId, error } = useStockOptions();
  const [productId, setProductId] = useState('');
  const [warehouseId, setWarehouseId] = useState('');
  const [start, setStart] = useState('');
  const [end, setEnd] = useState('');
  const [items, setItems] = useState<Movement[]>([]);
  const [page, setPage] = useState(1);
  const [pages, setPages] = useState(1);
  const [total, setTotal] = useState(0);
  const [loading, setLoading] = useState(false);

  const load = useCallback(async () => {
    if (!productId) { setItems([]); setTotal(0); return; }
    setLoading(true);
    try {
      const q = new URLSearchParams({ page: String(page), limit: '50' });
      if (warehouseId) q.set('warehouse_id', warehouseId);
      if (start) q.set('start_date', start);
      if (end) q.set('end_date', end);
      const base = url(productId);
      const res = await api.get(`${base}${base.includes('?') ? '&' : '?'}${q}`);
      setItems(res.data || []);
      setTotal(res.total || 0);
      setPages(res.total_pages || 1);
    } catch (e) { setItems([]); fail(e, 'Gagal memuat kartu stok'); } finally { setLoading(false); }
  }, [productId, warehouseId, start, end, page, url, fail]);
  useEffect(() => { load(); }, [load]);

  const change = (set: (v: string) => void) => (v: string) => { set(v); setPage(1); };
  const product = byId.get(productId);

  return (
    <div className="erp-page">
      <LoadingOverlay loading={loading} text="Memuat kartu stok..." />
      {node}
      <div className="erp-topbar">
        <div>
          <div className="erp-topbar-title">{title}</div>
          <div className="erp-topbar-sub">{subtitle}</div>
        </div>
      </div>
      <div className="erp-scroll">
        <div className="erp-card" style={{ padding: 16, marginBottom: 16, overflow: 'visible' }}>
          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(170px, 1fr))', gap: 12 }}>
            <div className="erp-field" style={{ gridColumn: 'span 2' }}><label className="erp-label">Barang</label><ProductSelect products={products} value={productId} onChange={change(setProductId)} /></div>
            <div className="erp-field"><label className="erp-label">Gudang</label><WarehouseSelect warehouses={warehouses} value={warehouseId} onChange={change(setWarehouseId)} all="Semua gudang" system /></div>
            <div className="erp-field"><label className="erp-label" htmlFor="card-start">Dari tanggal</label><input id="card-start" className="erp-input" type="date" value={start} onChange={e => change(setStart)(e.target.value)} /></div>
            <div className="erp-field"><label className="erp-label" htmlFor="card-end">Sampai tanggal</label><input id="card-end" className="erp-input" type="date" value={end} onChange={e => change(setEnd)(e.target.value)} /></div>
          </div>
          {error && <div style={{ marginTop: 12 }}><Notice tone="red">{error}</Notice></div>}
        </div>
        <div className="erp-card" style={{ overflowX: 'auto' }}>
          <table className="erp-table erp-table-compact">
            <thead><tr>
              <th>Tanggal</th><th>Mutasi</th><th>Dokumen</th>{!warehouseId && <th>Gudang</th>}<th style={num}>Masuk</th><th style={num}>Keluar</th>
              <th style={num}>Saldo{product?.uom ? ` (${product.uom})` : ''}</th><th style={num}>Nilai saldo</th><th>Keterangan</th>
            </tr></thead>
            <tbody>
              {!productId ? <EmptyRow span={9}>Pilih barang untuk melihat kartu stoknya.</EmptyRow>
                : !items.length && !loading ? <EmptyRow span={9}>Belum ada mutasi pada rentang ini.</EmptyRow>
                : items.map(m => (
                  <tr key={m.id}>
                    <td style={{ whiteSpace: 'nowrap' }}>{fmtDate(m.date)}</td>
                    <td><StatusBadge map={MOVEMENTS} value={m.movement_type} /></td>
                    <td style={{ fontFamily: 'monospace', fontSize: 11.5, whiteSpace: 'nowrap' }}>{m.reference_no || '-'}</td>
                    {!warehouseId && <td>{m.warehouse_name || '-'}</td>}
                    <td style={{ ...num, color: '#15803d' }}>{Number(m.qty_in) ? fmtQty(m.qty_in) : ''}</td>
                    <td style={{ ...num, color: '#b91c1c' }}>{Number(m.qty_out) ? fmtQty(m.qty_out) : ''}</td>
                    <td style={{ ...num, fontWeight: 700 }}>{fmtQty(m.running_qty)}</td>
                    <td style={num}>{fmtRp(m.running_value)}</td>
                    <td style={{ fontSize: 11.5, color: 'var(--text-sub)' }}>{m.notes || '-'}</td>
                  </tr>
                ))}
            </tbody>
          </table>
          {productId && !warehouseId && items.length > 0 && (
            <div style={{ padding: '8px 16px', fontSize: 11, color: 'var(--text-faint)' }}>Saldo dihitung per gudang. Pilih satu gudang untuk membaca saldonya berurutan.</div>
          )}
          <Pager page={page} pages={pages} total={total} onPage={setPage} />
        </div>
      </div>
    </div>
  );
}

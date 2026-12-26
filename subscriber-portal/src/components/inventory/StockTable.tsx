'use client';

import React, { useCallback, useEffect, useState } from 'react';
import { Search } from 'lucide-react';
import { api } from '@/lib/api';
import LoadingOverlay from '@/components/LoadingOverlay';
import {
  EmptyRow, ItemCell, Pager, STOCK_STATUS, StatusBadge, WarehouseSelect, fmtQty, fmtRp, num, useStockOptions, useToast,
} from '@/components/inventory/shared';

interface StockRow {
  id: string; product_name: string; product_sku?: string; uom?: string; warehouse_name: string; qty_on_hand: string;
  qty_available: string; unit_cost: string; total_value: string; min_stock: string; status: string;
}

/** Stok per barang per gudang. Mode laporan memuat semua baris sekaligus beserta totalnya. */
export default function StockTable({ title, subtitle, endpoint, report = false }: {
  title: string; subtitle: string; endpoint: string; report?: boolean;
}) {
  const { fail, node } = useToast();
  const { warehouses } = useStockOptions();
  const [items, setItems] = useState<StockRow[]>([]);
  const [loading, setLoading] = useState(true);
  const [warehouseId, setWarehouseId] = useState('');
  const [status, setStatus] = useState('');
  const [typed, setTyped] = useState('');
  const [search, setSearch] = useState('');
  const [page, setPage] = useState(1);
  const [pages, setPages] = useState(1);
  const [total, setTotal] = useState(0);

  useEffect(() => {
    const t = setTimeout(() => { setSearch(typed.trim()); setPage(1); }, 300);
    return () => clearTimeout(t);
  }, [typed]);

  const load = useCallback(async () => {
    setLoading(true);
    try {
      const q = new URLSearchParams();
      if (!report) { q.set('page', String(page)); q.set('limit', '25'); }
      if (warehouseId) q.set('warehouse_id', warehouseId);
      if (status) q.set('status', status);
      if (search) q.set('search', search);
      const res = await api.get(`${endpoint}?${q}`);
      setItems(res.data || []);
      setTotal(res.total || 0);
      setPages(res.total_pages || 1);
    } catch (e) { fail(e, 'Gagal memuat stok'); } finally { setLoading(false); }
  }, [endpoint, report, page, warehouseId, status, search, fail]);
  useEffect(() => { load(); }, [load]);

  const value = items.reduce((sum, i) => sum + Number(i.total_value), 0);

  return (
    <div className="erp-page">
      <LoadingOverlay loading={loading} text="Memuat stok..." />
      {node}
      <div className="erp-topbar">
        <div>
          <div className="erp-topbar-title">{title}</div>
          <div className="erp-topbar-sub">{subtitle}</div>
        </div>
      </div>
      <div className="erp-scroll">
        <div style={{ display: 'flex', gap: 10, marginBottom: 16, flexWrap: 'wrap' }}>
          <div style={{ flex: '1 1 240px', position: 'relative' }}>
            <Search size={14} style={{ position: 'absolute', left: 10, top: '50%', transform: 'translateY(-50%)', color: 'var(--text-faint)', pointerEvents: 'none' }} />
            <input className="erp-input" style={{ paddingLeft: 32, width: '100%' }} placeholder="Cari nama barang, SKU, atau barcode..." value={typed} onChange={e => setTyped(e.target.value)} />
          </div>
          <div style={{ width: 260 }}><WarehouseSelect warehouses={warehouses} value={warehouseId} onChange={v => { setWarehouseId(v); setPage(1); }} all="Semua gudang" system /></div>
          <select className="erp-select" aria-label="Status stok" style={{ width: 160 }} value={status} onChange={e => { setStatus(e.target.value); setPage(1); }}>
            <option value="">Semua status</option>
            {Object.entries(STOCK_STATUS).map(([k, [, label]]) => <option key={k} value={k}>{label}</option>)}
          </select>
        </div>
        <div className="erp-card" style={{ overflowX: 'auto' }}>
          <table className="erp-table erp-table-compact">
            <thead><tr>
              <th>Barang</th><th>Gudang</th><th style={num}>Stok</th><th style={num}>Tersedia</th><th style={num}>Minimum</th>
              <th style={num}>Harga rata-rata</th><th style={num}>Nilai</th><th>Status</th>
            </tr></thead>
            <tbody>
              {!items.length && !loading ? <EmptyRow span={8}>Tidak ada stok yang cocok dengan saringan ini.</EmptyRow> : items.map(i => (
                <tr key={i.id}>
                  <ItemCell name={i.product_name} sku={i.product_sku} />
                  <td>{i.warehouse_name}</td>
                  <td style={{ ...num, fontWeight: 700 }}>{fmtQty(i.qty_on_hand)} <span style={{ fontSize: 11, color: 'var(--text-faint)', fontWeight: 400 }}>{i.uom}</span></td>
                  <td style={num}>{fmtQty(i.qty_available)}</td>
                  <td style={num}>{Number(i.min_stock) ? fmtQty(i.min_stock) : '-'}</td>
                  <td style={num}>{fmtRp(i.unit_cost)}</td>
                  <td style={{ ...num, fontWeight: 600 }}>{fmtRp(i.total_value)}</td>
                  <td><StatusBadge map={STOCK_STATUS} value={i.status} /></td>
                </tr>
              ))}
            </tbody>
            {report && items.length > 0 && (
              <tfoot><tr style={{ fontWeight: 700 }}><td colSpan={6} style={num}>Total {fmtQty(total)} baris</td><td style={num}>{fmtRp(value)}</td><td /></tr></tfoot>
            )}
          </table>
          {!report && <Pager page={page} pages={pages} total={total} onPage={setPage} />}
        </div>
      </div>
    </div>
  );
}

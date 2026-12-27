'use client';

import React, { useCallback, useEffect, useState } from 'react';
import { api } from '@/lib/api';
import LoadingOverlay from '@/components/LoadingOverlay';
import { Badge, EmptyRow, ItemCell, Pager, fmtDate, fmtQty, fmtRp, num, useToast } from '@/components/inventory/shared';

interface Row {
  id: string; product_name: string; product_sku?: string; uom?: string; warehouse_name: string; qty_on_hand: string;
  total_value: string; last_issue_date?: string; last_receipt_date?: string; days_idle: number | null;
}

export default function SlowMovingPage() {
  const { fail, node } = useToast();
  const [days, setDays] = useState(90);
  const [items, setItems] = useState<Row[]>([]);
  const [page, setPage] = useState(1);
  const [pages, setPages] = useState(1);
  const [total, setTotal] = useState(0);
  const [loading, setLoading] = useState(true);

  const load = useCallback(async () => {
    setLoading(true);
    try {
      const res = await api.get(`/inventory/reports/slow-moving?days=${days}&page=${page}&limit=25`);
      setItems(res.data || []);
      setPages(res.total_pages || 1);
      setTotal(res.total || 0);
    } catch (e) { fail(e, 'Gagal memuat laporan'); } finally { setLoading(false); }
  }, [days, page, fail]);
  useEffect(() => { load(); }, [load]);

  return (
    <div className="erp-page">
      <LoadingOverlay loading={loading} text="Memuat barang mengendap..." />
      {node}
      <div className="erp-topbar">
        <div>
          <div className="erp-topbar-title">Barang Mengendap</div>
          <div className="erp-topbar-sub">Stok yang lama tidak keluar dari gudang</div>
        </div>
      </div>
      <div className="erp-scroll">
        <select className="erp-select" aria-label="Lama tidak bergerak" style={{ width: 240, marginBottom: 16 }} value={days} onChange={e => { setDays(Number(e.target.value)); setPage(1); }}>
          {[30, 60, 90, 180, 365].map(d => <option key={d} value={d}>Tidak keluar lebih dari {d} hari</option>)}
        </select>
        <div className="erp-card" style={{ overflowX: 'auto' }}>
          <table className="erp-table erp-table-compact">
            <thead><tr><th>Barang</th><th>Gudang</th><th style={num}>Stok</th><th style={num}>Nilai</th><th>Terakhir keluar</th><th>Terakhir masuk</th><th style={num}>Mengendap</th></tr></thead>
            <tbody>
              {!items.length && !loading ? <EmptyRow span={7}>Tidak ada barang yang mengendap selama itu.</EmptyRow> : items.map(i => (
                <tr key={i.id}>
                  <ItemCell name={i.product_name} sku={i.product_sku} />
                  <td>{i.warehouse_name}</td>
                  <td style={num}>{fmtQty(i.qty_on_hand)} {i.uom}</td>
                  <td style={{ ...num, fontWeight: 600 }}>{fmtRp(i.total_value)}</td>
                  <td>{i.last_issue_date ? fmtDate(i.last_issue_date) : 'Belum pernah'}</td>
                  <td>{fmtDate(i.last_receipt_date)}</td>
                  <td style={num}>{i.days_idle === null ? <Badge tone="grey">Tanpa riwayat</Badge> : <Badge tone={i.days_idle > 180 ? 'red' : 'amber'}>{i.days_idle} hari</Badge>}</td>
                </tr>
              ))}
            </tbody>
          </table>
          <Pager page={page} pages={pages} total={total} onPage={setPage} />
        </div>
      </div>
    </div>
  );
}

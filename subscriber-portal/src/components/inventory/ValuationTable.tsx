'use client';

import React, { useCallback, useEffect, useState } from 'react';
import { api } from '@/lib/api';
import LoadingOverlay from '@/components/LoadingOverlay';
import { Badge, EmptyRow, fmtQty, fmtRp, num, useToast } from '@/components/inventory/shared';

interface Row { id: string | null; name: string; items: number; qty_on_hand: number | null; unit_cost: number | null; total_value: number }
const GROUPS = { warehouse: 'Gudang', category: 'Kategori', product: 'Barang' } as const;
type Group = keyof typeof GROUPS;

export default function ValuationTable({ title, endpoint }: { title: string; endpoint: string }) {
  const { fail, node } = useToast();
  const [group, setGroup] = useState<Group>('warehouse');
  const [data, setData] = useState<{ group: Group; rows: Row[] }>({ group: 'warehouse', rows: [] });
  const [loading, setLoading] = useState(true);

  const load = useCallback(async () => {
    setLoading(true);
    try {
      const res = await api.get(`${endpoint}?group_by=${group}`);
      setData({ group, rows: Array.isArray(res.data) ? res.data : res.data?.data || [] });
    } catch (e) { fail(e, 'Gagal memuat nilai persediaan'); } finally { setLoading(false); }
  }, [endpoint, group, fail]);
  useEffect(() => { load(); }, [load]);

  const { rows } = data;
  const byProduct = data.group === 'product';
  const total = rows.reduce((sum, r) => sum + Number(r.total_value || 0), 0);

  return (
    <div className="erp-page">
      <LoadingOverlay loading={loading} text="Memuat nilai persediaan..." />
      {node}
      <div className="erp-topbar">
        <div>
          <div className="erp-topbar-title">{title}</div>
          <div className="erp-topbar-sub">Nilai stok yang tercatat di akun persediaan</div>
        </div>
        <Badge tone="blue">Metode: rata-rata bergerak</Badge>
      </div>
      <div className="erp-scroll">
        <select className="erp-select" aria-label="Kelompokkan menurut" style={{ width: 220, marginBottom: 16 }} value={group} onChange={e => setGroup(e.target.value as Group)}>
          {Object.entries(GROUPS).map(([k, label]) => <option key={k} value={k}>Per {label.toLowerCase()}</option>)}
        </select>
        <div className="erp-card" style={{ overflowX: 'auto' }}>
          <table className="erp-table erp-table-compact">
            <thead><tr>
              <th>{GROUPS[data.group]}</th>
              {byProduct ? <><th style={num}>Stok</th><th style={num}>Harga rata-rata</th></> : <th style={num}>Jumlah barang</th>}
              <th style={num}>Nilai</th><th style={num}>Porsi</th>
            </tr></thead>
            <tbody>
              {!rows.length && !loading ? <EmptyRow span={5}>Belum ada persediaan.</EmptyRow> : rows.map((r, i) => (
                <tr key={r.id || i}>
                  <td style={{ fontWeight: 600 }}>{r.name}</td>
                  {byProduct ? <><td style={num}>{fmtQty(r.qty_on_hand)}</td><td style={num}>{fmtRp(r.unit_cost)}</td></> : <td style={num}>{fmtQty(r.items)}</td>}
                  <td style={{ ...num, fontWeight: 600 }}>{fmtRp(r.total_value)}</td>
                  <td style={num}>{total ? `${((Number(r.total_value) / total) * 100).toFixed(1).replace('.', ',')}%` : '-'}</td>
                </tr>
              ))}
            </tbody>
            {rows.length > 0 && <tfoot><tr style={{ fontWeight: 700 }}><td colSpan={byProduct ? 3 : 2} style={num}>Total</td><td style={num}>{fmtRp(total)}</td><td /></tr></tfoot>}
          </table>
        </div>
      </div>
    </div>
  );
}

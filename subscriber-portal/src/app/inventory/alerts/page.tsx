'use client';

import React, { useCallback, useEffect, useMemo, useState } from 'react';
import { Loader2, Send, SlidersHorizontal } from 'lucide-react';
import { api } from '@/lib/api';
import { usePerm } from '@/components/PermissionGate';
import LoadingOverlay from '@/components/LoadingOverlay';
import {
  Badge, Drawer, EmptyRow, ItemCell, Notice, ProductSelect, WarehouseSelect, fmtQty, fmtRp, num, useStockOptions, useToast,
} from '@/components/inventory/shared';

interface Suggestion {
  product_id: string; product_name: string; product_sku?: string; uom?: string; warehouse_id: string; warehouse_name: string;
  qty_on_hand: number; qty_incoming: number; min_stock: number; reorder_point: number; suggested_qty: number; estimated_value: number;
  unit_cost: number; days_left: number | null; action: 'transfer' | 'purchase'; source_warehouse_id: string | null;
  source_warehouse_name: string | null; urgent: boolean;
}
interface Levels { warehouse_id: string; product_id: string; min_stock: string; reorder_point: string }
const keyOf = (s: Suggestion) => `${s.warehouse_id}|${s.product_id}`;

export default function AlertsPage() {
  const { canUpdate } = usePerm('/inventory/alerts');
  const pr = usePerm('/inventory/purchase-requests');
  const mr = usePerm('/inventory/material-requests');
  const { notify, fail, node } = useToast();
  const { products, warehouses } = useStockOptions();
  const [items, setItems] = useState<Suggestion[]>([]);
  const [loading, setLoading] = useState(true);
  const [busy, setBusy] = useState(false);
  const [warehouseId, setWarehouseId] = useState('');
  const [picked, setPicked] = useState<Record<string, string>>({});
  const [levels, setLevels] = useState<Levels | null>(null);

  const load = useCallback(async () => {
    setLoading(true);
    try {
      const res = await api.get(`/inventory/replenishment${warehouseId ? `?warehouse_id=${warehouseId}` : ''}`);
      setItems(res.data || []);
      setPicked({});
    } catch (e) { fail(e, 'Gagal memuat saran pengadaan'); } finally { setLoading(false); }
  }, [warehouseId, fail]);
  useEffect(() => { load(); }, [load]);

  const allowed = useCallback((s: Suggestion) => (s.action === 'purchase' ? pr.canCreate : mr.canCreate), [pr.canCreate, mr.canCreate]);
  const selectable = useMemo(() => items.filter(allowed), [items, allowed]);
  const chosen = items.filter(i => picked[keyOf(i)] !== undefined);
  const cost = chosen.filter(i => i.action === 'purchase').reduce((sum, i) => sum + Number(picked[keyOf(i)] || 0) * i.unit_cost, 0);

  const create = async () => {
    if (chosen.some(i => !(Number(picked[keyOf(i)]) > 0))) { notify('Jumlah setiap barang harus lebih dari nol.', false); return; }
    setBusy(true);
    try {
      const res = await api.post('/inventory/replenishment', {
        lines: chosen.map(i => ({ product_id: i.product_id, warehouse_id: i.warehouse_id, qty: Number(picked[keyOf(i)]), source_warehouse_id: i.source_warehouse_id })),
      });
      notify(`Draft dibuat: ${(res.data || []).map((d: { number: string }) => d.number).join(', ')}`);
      load();
    } catch (e) { fail(e, 'Gagal membuat permintaan'); } finally { setBusy(false); }
  };

  const saveLevels = async () => {
    if (!levels?.warehouse_id || !levels.product_id) { notify('Pilih gudang dan barangnya.', false); return; }
    setBusy(true);
    try {
      await api.put(`/inventory/stock-levels/${levels.warehouse_id}/${levels.product_id}`, { min_stock: Number(levels.min_stock || 0), reorder_point: Number(levels.reorder_point || 0) });
      setLevels(null);
      notify('Batas stok disimpan');
      load();
    } catch (e) { fail(e, 'Gagal menyimpan batas stok'); } finally { setBusy(false); }
  };

  return (
    <div className="erp-page">
      <LoadingOverlay loading={loading} text="Memuat saran pengadaan..." />
      {node}
      <div className="erp-topbar">
        <div>
          <div className="erp-topbar-title">Stok Minimum & Saran Pengadaan</div>
          <div className="erp-topbar-sub">Barang yang sudah menyentuh batas pesan ulang di tiap gudang</div>
        </div>
        <div style={{ display: 'flex', gap: 8 }}>
          {canUpdate && <button className="erp-btn erp-btn-secondary" onClick={() => setLevels({ warehouse_id: warehouseId, product_id: '', min_stock: '', reorder_point: '' })}><SlidersHorizontal size={14} /> Atur Batas</button>}
          <button className="erp-btn erp-btn-primary" disabled={!chosen.length || busy} onClick={create}>{busy ? <Loader2 size={14} className="erp-spin" /> : <Send size={14} />} Buat Permintaan{chosen.length ? ` (${chosen.length})` : ''}</button>
        </div>
      </div>
      <div className="erp-scroll">
        <div style={{ display: 'flex', gap: 16, marginBottom: 16, alignItems: 'center', flexWrap: 'wrap' }}>
          <div style={{ width: 280 }}><WarehouseSelect warehouses={warehouses} value={warehouseId} onChange={setWarehouseId} all="Semua gudang" /></div>
          <span style={{ fontSize: 12.5 }}><strong>{items.filter(i => i.urgent).length}</strong> di bawah minimum · <strong>{items.length}</strong> perlu diisi ulang{cost > 0 ? <> · perkiraan beli <strong>{fmtRp(cost)}</strong></> : null}</span>
        </div>
        {!loading && selectable.length < items.length && (
          <div style={{ marginBottom: 16 }}><Notice>Sebagian saran tidak bisa dipilih karena akun Anda belum punya izin membuat {[!pr.canCreate && 'Purchase Request', !mr.canCreate && 'Material Request'].filter(Boolean).join(' atau ')}.</Notice></div>
        )}
        <div className="erp-card" style={{ overflowX: 'auto' }}>
          <table className="erp-table erp-table-compact">
            <thead><tr>
              <th style={{ width: 36 }}><input type="checkbox" aria-label="Pilih semua" disabled={!selectable.length} checked={!!selectable.length && chosen.length === selectable.length} onChange={e => setPicked(e.target.checked ? Object.fromEntries(selectable.map(i => [keyOf(i), String(i.suggested_qty)])) : {})} /></th>
              <th>Barang</th><th>Gudang</th><th style={num}>Stok</th><th style={num}>Akan datang</th><th style={num}>Min / pesan ulang</th><th style={num}>Cukup untuk</th><th>Saran</th><th style={{ ...num, width: 120 }}>Jumlah</th>
            </tr></thead>
            <tbody>
              {!items.length && !loading ? <EmptyRow span={9}>Semua stok masih di atas batas pesan ulang.</EmptyRow> : items.map(i => {
                const k = keyOf(i);
                return (
                  <tr key={k}>
                    <td><input type="checkbox" aria-label={`Pilih ${i.product_name}`} disabled={!allowed(i)} checked={picked[k] !== undefined} onChange={e => setPicked(p => { const next = { ...p }; if (e.target.checked) next[k] = String(i.suggested_qty); else delete next[k]; return next; })} /></td>
                    <ItemCell name={i.product_name} sku={i.product_sku} />
                    <td>{i.warehouse_name}</td>
                    <td style={{ ...num, fontWeight: 700, color: i.urgent ? '#b91c1c' : '#b45309' }}>{fmtQty(i.qty_on_hand)} {i.uom}</td>
                    <td style={num}>{i.qty_incoming ? fmtQty(i.qty_incoming) : '-'}</td>
                    <td style={num}>{fmtQty(i.min_stock)} / {fmtQty(i.reorder_point)}</td>
                    <td style={num}>{i.days_left === null ? '-' : `${i.days_left} hari`}</td>
                    <td>{i.action === 'transfer' ? <><Badge tone="blue">Pindahkan</Badge><div style={{ fontSize: 11, color: 'var(--text-faint)', marginTop: 3 }}>dari {i.source_warehouse_name}</div></> : <Badge tone="violet">Beli</Badge>}</td>
                    <td style={num}><input className="erp-input" type="number" min={0} step="any" aria-label={`Jumlah ${i.product_name}`} style={{ width: 96, textAlign: 'right' }} disabled={picked[k] === undefined} value={picked[k] ?? String(i.suggested_qty)} onChange={e => setPicked(p => ({ ...p, [k]: e.target.value }))} /></td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </div>

      {levels && (
        <Drawer title="Atur Batas Stok" width={460} onClose={() => setLevels(null)} footer={<>
          <button className="erp-btn erp-btn-secondary" onClick={() => setLevels(null)}>Batal</button>
          <button className="erp-btn erp-btn-primary" disabled={busy} onClick={saveLevels}>Simpan</button>
        </>}>
          <div className="erp-field"><label className="erp-label">Gudang</label><WarehouseSelect warehouses={warehouses} value={levels.warehouse_id} onChange={v => setLevels({ ...levels, warehouse_id: v })} /></div>
          <div className="erp-field"><label className="erp-label">Barang</label><ProductSelect products={products} value={levels.product_id} onChange={v => setLevels({ ...levels, product_id: v })} /></div>
          <div className="erp-form-row">
            <div className="erp-field"><label className="erp-label" htmlFor="lv-min">Stok minimum</label><input id="lv-min" className="erp-input" type="number" min={0} step="any" value={levels.min_stock} onChange={e => setLevels({ ...levels, min_stock: e.target.value })} /></div>
            <div className="erp-field"><label className="erp-label" htmlFor="lv-re">Batas pesan ulang</label><input id="lv-re" className="erp-input" type="number" min={0} step="any" value={levels.reorder_point} onChange={e => setLevels({ ...levels, reorder_point: e.target.value })} /></div>
          </div>
          <Notice tone="blue">Batas ini berlaku untuk satu gudang. Gudang utama memakai batas di master barang bila di sini kosong.</Notice>
        </Drawer>
      )}
    </div>
  );
}

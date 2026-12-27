'use client';

import React, { useCallback, useEffect, useState } from 'react';
import { CheckCircle, Eye, Loader2, PackageCheck, Plus, Save, Search, Trash2, Truck, X } from 'lucide-react';
import { api } from '@/lib/api';
import { usePerm } from '@/components/PermissionGate';
import LoadingOverlay from '@/components/LoadingOverlay';
import {
  Drawer, EmptyRow, ItemCell, Notice, Pager, ProductSelect, StatusBadge, WarehouseSelect, fmtDate, fmtQty, fmtRp, num, today,
  useStockOptions, useToast,
} from '@/components/inventory/shared';
import { usePickList } from '@/components/inventory/racks';

const STATUS: React.ComponentProps<typeof StatusBadge>['map'] = {
  Draft: ['grey', 'Draft'], InTransit: ['amber', 'Di perjalanan'], Confirmed: ['green', 'Selesai'], Cancelled: ['red', 'Dibatalkan'],
};

interface Transfer {
  id: string; transfer_number: string; transfer_date: string; warehouse_from_name: string; warehouse_to_name: string; status: string; two_step: boolean;
}
interface Line { id: string; product_id: string; product_name: string; product_sku?: string; uom?: string; qty: string; qty_received: string | null; unit_cost: string }
interface Detail extends Transfer { notes?: string; lines: Line[] }
interface Form { transfer_date: string; warehouse_from_id: string; warehouse_to_id: string; notes: string; lines: { product_id: string; qty: string }[] }

const blank = (): Form => ({ transfer_date: today(), warehouse_from_id: '', warehouse_to_id: '', notes: '', lines: [{ product_id: '', qty: '' }] });

export default function TransfersPage() {
  const { canCreate, canApprove, canUpdate, canDelete } = usePerm('/inventory/transfers');
  const { notify, fail, node } = useToast();
  const [items, setItems] = useState<Transfer[]>([]);
  const [loading, setLoading] = useState(true);
  const [busy, setBusy] = useState(false);
  const [search, setSearch] = useState('');
  const [status, setStatus] = useState('');
  const [page, setPage] = useState(1);
  const [pages, setPages] = useState(1);
  const [form, setForm] = useState<Form | null>(null);
  const [detail, setDetail] = useState<Detail | null>(null);
  const [received, setReceived] = useState<Record<string, string>>({});
  const { products, warehouses, byId } = useStockOptions(form?.warehouse_from_id);

  const places = usePickList(detail?.status === 'Draft' ? `/inventory/transfers/${detail.id}/pick-list` : null);

  const load = useCallback(async () => {
    setLoading(true);
    try {
      const q = new URLSearchParams({ page: String(page), limit: '20' });
      if (status) q.set('status', status);
      if (search.trim()) q.set('search', search.trim());
      const res = await api.get(`/inventory/transfers?${q}`);
      setItems(res.data || []);
      setPages(res.total_pages || 1);
    } catch (e) { fail(e, 'Gagal memuat transfer'); } finally { setLoading(false); }
  }, [page, status, search, fail]);
  useEffect(() => { load(); }, [load]);

  const open = async (id: string) => {
    try {
      const res = await api.get(`/inventory/transfers/${id}`);
      setDetail(res.data);
      setReceived(Object.fromEntries(res.data.lines.map((l: Line) => [l.id, String(Number(l.qty_received ?? l.qty))])));
    } catch (e) { fail(e, 'Gagal memuat rincian transfer'); }
  };

  const act = async (work: () => Promise<unknown>, done: string, fallback: string) => {
    setBusy(true);
    try { await work(); setDetail(null); setForm(null); notify(done); load(); } catch (e) { fail(e, fallback); } finally { setBusy(false); }
  };

  const save = () => {
    if (!form) return;
    const lines = form.lines.filter(l => l.product_id && Number(l.qty) > 0);
    if (!form.warehouse_from_id || !form.warehouse_to_id) { notify('Pilih gudang asal dan tujuan.', false); return; }
    if (!lines.length) { notify('Isi minimal satu barang beserta jumlahnya.', false); return; }
    act(() => api.post('/inventory/transfers', { ...form, lines: lines.map(l => ({ product_id: l.product_id, qty: Number(l.qty) })) }), 'Transfer dibuat sebagai draft', 'Gagal menyimpan transfer');
  };

  const canReceive = canUpdate;
  const setLine = (i: number, patch: Partial<Form['lines'][number]>) => form && setForm({ ...form, lines: form.lines.map((l, x) => (x === i ? { ...l, ...patch } : l)) });
  const from = warehouses.find(w => w.id === form?.warehouse_from_id);
  const to = warehouses.find(w => w.id === form?.warehouse_to_id);
  const apart = !!from && !!to && !!from.branch_id && !!to.branch_id && from.branch_id !== to.branch_id;
  const short = (detail?.lines || []).some(l => Number(received[l.id] || 0) < Number(l.qty));

  return (
    <div className="erp-page">
      <LoadingOverlay loading={loading} text="Memuat transfer..." />
      {node}
      <div className="erp-topbar">
        <div>
          <div className="erp-topbar-title">Transfer Antar Gudang</div>
          <div className="erp-topbar-sub">Gudang selokasi langsung berpindah; gudang beda lokasi dikirim lalu diterima</div>
        </div>
        {canCreate && <button className="erp-btn erp-btn-primary" onClick={() => setForm(blank())}><Plus size={14} /> Buat Transfer</button>}
      </div>

      <div className="erp-scroll">
        <div style={{ display: 'flex', gap: 10, marginBottom: 16, flexWrap: 'wrap' }}>
          <div style={{ flex: '1 1 240px', position: 'relative' }}>
            <Search size={14} style={{ position: 'absolute', left: 10, top: '50%', transform: 'translateY(-50%)', color: 'var(--text-faint)', pointerEvents: 'none' }} />
            <input className="erp-input" style={{ paddingLeft: 32, width: '100%' }} placeholder="Cari nomor transfer..." value={search} onChange={e => { setSearch(e.target.value); setPage(1); }} />
          </div>
          <select className="erp-select" aria-label="Status" style={{ width: 170 }} value={status} onChange={e => { setStatus(e.target.value); setPage(1); }}>
            <option value="">Semua status</option>
            {Object.entries(STATUS).map(([k, [, label]]) => <option key={k} value={k}>{label}</option>)}
          </select>
        </div>
        <div className="erp-card" style={{ overflowX: 'auto' }}>
          <table className="erp-table">
            <thead><tr><th>Nomor</th><th>Tanggal</th><th>Dari</th><th>Ke</th><th>Status</th><th style={{ width: 190 }}>Aksi</th></tr></thead>
            <tbody>
              {!items.length && !loading ? <EmptyRow span={6}>Belum ada transfer.</EmptyRow> : items.map(i => (
                <tr key={i.id}>
                  <td style={{ fontWeight: 600 }}>{i.transfer_number}</td>
                  <td>{fmtDate(i.transfer_date)}</td>
                  <td>{i.warehouse_from_name}</td>
                  <td>{i.warehouse_to_name}</td>
                  <td><StatusBadge map={STATUS} value={i.status} /></td>
                  <td>
                    <div style={{ display: 'flex', gap: 4 }}>
                      <button className="erp-btn-icon" title="Rincian" aria-label={`Rincian ${i.transfer_number}`} onClick={() => open(i.id)}><Eye size={14} /></button>
                      {canApprove && i.status === 'Draft' && (i.two_step
                        ? <button className="erp-btn erp-btn-secondary erp-btn-sm" disabled={busy} onClick={() => confirm(`Kirim ${i.transfer_number}? Stok keluar dari gudang asal dan berstatus di perjalanan.`) && act(() => api.post(`/inventory/transfers/${i.id}/send`), 'Barang dikirim', 'Gagal mengirim')}><Truck size={13} /> Kirim</button>
                        : <button className="erp-btn erp-btn-secondary erp-btn-sm" disabled={busy} onClick={() => confirm(`Pindahkan stok ${i.transfer_number} sekarang?`) && act(() => api.post(`/inventory/transfers/${i.id}/confirm`), 'Stok sudah dipindahkan', 'Gagal memindahkan stok')}><CheckCircle size={13} /> Pindahkan</button>)}
                      {canReceive && i.status === 'InTransit' && <button className="erp-btn erp-btn-secondary erp-btn-sm" onClick={() => open(i.id)}><PackageCheck size={13} /> Terima</button>}
                      {canDelete && i.status === 'Draft' && <button className="erp-btn-icon" title="Hapus" aria-label={`Hapus ${i.transfer_number}`} onClick={() => confirm(`Hapus draft ${i.transfer_number}?`) && act(() => api.delete(`/inventory/transfers/${i.id}`), 'Transfer dihapus', 'Gagal menghapus')}><Trash2 size={13} color="#dc2626" /></button>}
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
          <Pager page={page} pages={pages} onPage={setPage} />
        </div>
      </div>

      {form && (
        <Drawer title="Buat Transfer" width={760} onClose={() => setForm(null)} footer={<>
          <button className="erp-btn erp-btn-secondary" onClick={() => setForm(null)}>Batal</button>
          <button className="erp-btn erp-btn-primary" onClick={save} disabled={busy}>{busy ? <Loader2 size={14} className="erp-spin" /> : <Save size={14} />} Simpan Draft</button>
        </>}>
          <div className="erp-form-row">
            <div className="erp-field"><label className="erp-label">Dari gudang</label><WarehouseSelect warehouses={warehouses} value={form.warehouse_from_id} exclude={form.warehouse_to_id} onChange={v => setForm({ ...form, warehouse_from_id: v })} /></div>
            <div className="erp-field"><label className="erp-label">Ke gudang</label><WarehouseSelect warehouses={warehouses} value={form.warehouse_to_id} exclude={form.warehouse_from_id} onChange={v => setForm({ ...form, warehouse_to_id: v })} /></div>
            <div className="erp-field"><label className="erp-label" htmlFor="tr-date">Tanggal</label><input id="tr-date" className="erp-input" type="date" value={form.transfer_date} onChange={e => setForm({ ...form, transfer_date: e.target.value })} /></div>
          </div>
          {apart && <Notice tone="blue">Kedua gudang berada di lokasi berbeda. Barang harus dikirim dulu, lalu diterima dan dihitung di gudang tujuan.</Notice>}
          <div>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 8 }}>
              <span className="erp-label">Barang</span>
              <button className="erp-btn erp-btn-secondary erp-btn-sm" onClick={() => setForm({ ...form, lines: [...form.lines, { product_id: '', qty: '' }] })}><Plus size={12} /> Tambah barang</button>
            </div>
            {form.lines.map((line, i) => {
              const product = byId.get(line.product_id);
              const over = !!product && product.qty_on_hand !== null && Number(line.qty) > product.qty_on_hand;
              return (
                <div key={i} style={{ display: 'flex', gap: 8, marginBottom: 8, alignItems: 'center' }}>
                  <div style={{ flex: 1, minWidth: 0 }}><ProductSelect products={products} value={line.product_id} showStock={!!form.warehouse_from_id} disabled={!form.warehouse_from_id} placeholder={form.warehouse_from_id ? 'Pilih barang' : 'Pilih gudang asal dulu'} exclude={form.lines.map(l => l.product_id)} onChange={v => setLine(i, { product_id: v })} /></div>
                  <input className="erp-input" type="number" min={0} step="any" aria-label={`Jumlah baris ${i + 1}`} style={{ width: 110, textAlign: 'right', borderColor: over ? '#dc2626' : undefined }} placeholder="Jumlah" value={line.qty} onChange={e => setLine(i, { qty: e.target.value })} />
                  <span style={{ width: 130, fontSize: 11, color: over ? '#dc2626' : 'var(--text-faint)' }}>{product ? `${product.uom || ''} · stok ${fmtQty(product.qty_on_hand)}` : ''}</span>
                  <button className="erp-btn-icon" aria-label={`Hapus baris ${i + 1}`} disabled={form.lines.length === 1} onClick={() => setForm({ ...form, lines: form.lines.filter((_, x) => x !== i) })}><X size={14} /></button>
                </div>
              );
            })}
          </div>
          <div className="erp-field"><label className="erp-label" htmlFor="tr-notes">Catatan</label><textarea id="tr-notes" className="erp-textarea" rows={2} value={form.notes} onChange={e => setForm({ ...form, notes: e.target.value })} /></div>
        </Drawer>
      )}

      {detail && (() => {
        const receiving = detail.status === 'InTransit' && canReceive;
        const arrived = detail.status === 'Confirmed' && detail.lines.some(l => l.qty_received !== null);
        return (
          <Drawer title={detail.transfer_number} width={760} onClose={() => setDetail(null)} footer={<>
            <button className="erp-btn erp-btn-secondary" onClick={() => setDetail(null)}>Tutup</button>
            {receiving && <button className="erp-btn erp-btn-primary" disabled={busy} onClick={() => (!short || confirm('Jumlah yang diterima kurang dari yang dikirim. Kekurangannya dicatat sebagai kehilangan. Lanjutkan?')) && act(() => api.post(`/inventory/transfers/${detail.id}/receive`, { lines: detail.lines.map(l => ({ id: l.id, qty_received: Number(received[l.id] || 0) })) }), 'Barang diterima', 'Gagal menerima barang')}><PackageCheck size={14} /> Terima Barang</button>}
          </>}>
            <div style={{ display: 'flex', gap: 20, flexWrap: 'wrap', alignItems: 'center', fontSize: 12.5 }}>
              <StatusBadge map={STATUS} value={detail.status} />
              <span>{fmtDate(detail.transfer_date)}</span>
              <span><strong>{detail.warehouse_from_name}</strong> ke <strong>{detail.warehouse_to_name}</strong></span>
            </div>
            {detail.notes && <div style={{ fontSize: 12.5 }}>{detail.notes}</div>}
            <table className="erp-table erp-table-compact">
              <thead><tr><th>Barang</th><th style={num}>{detail.two_step ? 'Dikirim' : 'Jumlah'}</th>{places && <th>Ambil dari</th>}{(receiving || arrived) && <th style={num}>Diterima</th>}<th style={num}>Harga rata-rata</th></tr></thead>
              <tbody>{detail.lines.map(l => (
                <tr key={l.id}>
                  <ItemCell name={l.product_name} sku={l.product_sku} />
                  <td style={num}>{fmtQty(l.qty)} {l.uom}</td>
                  {places && <td>{places[l.product_id] || '-'}</td>}
                  {receiving && <td style={num}><input className="erp-input" type="number" min={0} max={Number(l.qty)} step="any" aria-label={`Diterima ${l.product_name}`} style={{ width: 100, textAlign: 'right' }} value={received[l.id] ?? ''} onChange={e => setReceived(r => ({ ...r, [l.id]: e.target.value }))} /></td>}
                  {arrived && <td style={{ ...num, color: Number(l.qty_received ?? l.qty) < Number(l.qty) ? '#b91c1c' : undefined }}>{fmtQty(l.qty_received ?? l.qty)}</td>}
                  <td style={num}>{Number(l.unit_cost) ? fmtRp(l.unit_cost) : '-'}</td>
                </tr>
              ))}</tbody>
            </table>
          </Drawer>
        );
      })()}
    </div>
  );
}

'use client';

import React, { useCallback, useEffect, useMemo, useState } from 'react';
import Link from 'next/link';
import { Loader2, RefreshCw, Search } from 'lucide-react';
import { api } from '@/lib/api';
import { usePerm } from '@/components/PermissionGate';
import LoadingOverlay from '@/components/LoadingOverlay';
import {
  Badge, Drawer, EmptyRow, Notice, Pager, ProductSelect, StatusBadge, WarehouseSelect, fmtDate, fmtQty, fmtRp, num,
  useStockOptions, useToast,
} from '@/components/inventory/shared';

interface Outlet {
  outlet: string; label: string; item_type: string | null; warehouse_id: string | null; linked: number; total: number; pending: number; gaps: string[];
}
interface OutletItem {
  id: string; code: string; name: string; unit: string; outlet_stock: number | null; product_id: string | null; units_per_stock: number | null; suggested_units: number | null;
  product_name: string | null; product_uom: string | null;
}
interface Usage {
  id: string; usage_date: string; source_label: string; source_number?: string; location?: string; item_name: string; product_name: string;
  qty_used: number; unit?: string; qty_stock: number; warehouse_name: string; to_warehouse_name?: string | null; total_value: number; status: string; error?: string | null;
}
const STATUS: React.ComponentProps<typeof StatusBadge>['map'] = { posted: ['green', 'Terpotong'], pending: ['red', 'Tertunda'], void: ['grey', 'Dibatalkan'] };
// Barang outlet yang punya stok sendiri; stok lamanya harus diputuskan saat ditautkan.
const OLD_STOCK: Record<string, string> = { RESTAURANT_INGREDIENT: 'Stok dapur', SPA_ITEM: 'Stok spa' };
// Outlet yang barangnya diatur di layar masternya sendiri.
const MASTERS: Record<string, { counted: string; links: [string, string][] }> = {
  HOUSEKEEPING: { counted: 'amenity sudah ditautkan ke barang gudang', links: [['/hotel/housekeeping/task-assignments', 'Atur amenity per tipe kamar']] },
  LAUNDRY: { counted: 'jasa dan kemasan sudah punya takaran bahan', links: [['/hotel/laundry/services', 'Takaran jasa'], ['/hotel/laundry/packaging', 'Takaran kemasan'], ['/hotel/laundry/items', 'Berat barang']] },
};
const TABS = [['setup', 'Sambungan'], ['usage', 'Riwayat Pemakaian']] as const;

export default function IntegrationsPage() {
  const { canUpdate } = usePerm('/inventory/integrations');
  const { notify, fail, node } = useToast();
  const { products, warehouses, byId } = useStockOptions();
  const [tab, setTab] = useState<'setup' | 'usage'>('setup');
  const [outlets, setOutlets] = useState<Outlet[]>([]);
  const [loading, setLoading] = useState(true);
  const [busy, setBusy] = useState(false);

  // Tautan barang
  const [linking, setLinking] = useState<Outlet | null>(null);
  const [items, setItems] = useState<OutletItem[]>([]);
  const [draft, setDraft] = useState<Record<string, { product_id: string; units: string; old: '' | 'move' | 'discard' }>>({});
  const [find, setFind] = useState('');

  // Riwayat
  const [usages, setUsages] = useState<Usage[]>([]);
  const [summary, setSummary] = useState<{ source_type: string; label: string; status: string; count: number; value: number }[]>([]);
  const [filter, setFilter] = useState({ status: '', outlet: '', start: '', end: '', search: '' });
  const [page, setPage] = useState(1);
  const [pages, setPages] = useState(1);

  const loadOutlets = useCallback(async () => {
    try { setOutlets((await api.get('/inventory/integrations')).data || []); } catch (e) { fail(e, 'Gagal memuat sambungan outlet'); } finally { setLoading(false); }
  }, [fail]);
  useEffect(() => { loadOutlets(); }, [loadOutlets]);

  const loadUsages = useCallback(async () => {
    if (tab !== 'usage') return;
    setLoading(true);
    try {
      const q = new URLSearchParams({ page: String(page), limit: '50' });
      if (filter.status) q.set('status', filter.status);
      if (filter.outlet) q.set('outlet', filter.outlet);
      if (filter.start) q.set('start_date', filter.start);
      if (filter.end) q.set('end_date', filter.end);
      if (filter.search.trim()) q.set('search', filter.search.trim());
      const res = await api.get(`/inventory/usages?${q}`);
      setUsages(res.data || []);
      setSummary(res.summary || []);
      setPages(res.total_pages || 1);
    } catch (e) { fail(e, 'Gagal memuat riwayat pemakaian'); } finally { setLoading(false); }
  }, [tab, page, filter, fail]);
  useEffect(() => { loadUsages(); }, [loadUsages]);

  const setWarehouse = async (o: Outlet, warehouse_id: string) => {
    if (warehouse_id === (o.warehouse_id || '')) return;
    if (!warehouse_id && !confirm(`Putuskan ${o.label} dari gudang? Pemakaiannya tidak lagi memotong stok.`)) return;
    setBusy(true);
    try {
      await api.put(`/inventory/integrations/outlets/${o.outlet}`, { warehouse_id: warehouse_id || null });
      notify(warehouse_id ? `${o.label} kini mengambil barang dari gudang itu` : `${o.label} diputus dari gudang`);
      await loadOutlets();
    } catch (e) { fail(e, 'Gagal menyimpan gudang outlet'); } finally { setBusy(false); }
  };

  const openItems = async (o: Outlet) => {
    setBusy(true);
    try {
      const rows: OutletItem[] = (await api.get(`/inventory/integrations/items/${o.item_type}`)).data || [];
      setItems(rows);
      setDraft(Object.fromEntries(rows.map(r => [r.id, { product_id: r.product_id || '', units: String(r.units_per_stock || r.suggested_units || 1), old: '' as const }])));
      setFind('');
      setLinking(o);
    } catch (e) { fail(e, 'Gagal memuat barang outlet'); } finally { setBusy(false); }
  };

  const saveLink = async (item: OutletItem) => {
    if (!linking) return;
    const d = draft[item.id];
    if (d.product_id && !(Number(d.units) > 0)) { notify('Isi per satuan gudang harus lebih dari nol.', false); return; }
    setBusy(true);
    try {
      await api.put(`/inventory/integrations/items/${linking.item_type}/${item.id}`, {
        product_id: d.product_id || null, units_per_stock: Number(d.units) || 1, outlet_stock: d.old || null,
      });
      notify(d.product_id ? `${item.name} ditautkan` : `Tautan ${item.name} dilepas`);
      const rows: OutletItem[] = (await api.get(`/inventory/integrations/items/${linking.item_type}`)).data || [];
      setItems(rows);
      const saved = rows.find(r => r.id === item.id);
      setDraft(all => ({ ...all, [item.id]: { product_id: saved?.product_id || '', units: String(saved?.units_per_stock || saved?.suggested_units || 1), old: '' } }));
      loadOutlets();
    } catch (e) { fail(e, 'Gagal menyimpan tautan'); } finally { setBusy(false); }
  };

  const retry = async (id?: string) => {
    setBusy(true);
    try {
      const { data } = await api.post(`/inventory/usages/retry${id ? `?usage_id=${id}` : ''}`);
      notify(data.pending ? `${data.posted} terpotong, ${data.pending} masih tertunda` : `${data.posted} pemakaian terpotong`, !data.pending);
      loadUsages(); loadOutlets();
    } catch (e) { fail(e, 'Gagal memproses ulang'); } finally { setBusy(false); }
  };

  const oldStock = linking ? OLD_STOCK[linking.item_type || ''] : '';
  const pending = outlets.reduce((sum, o) => sum + o.pending, 0);
  const shown = useMemo(() => items.filter(i => `${i.code} ${i.name}`.toLowerCase().includes(find.trim().toLowerCase())), [items, find]);
  const totals = useMemo(() => {
    const map = new Map<string, { label: string; count: number; value: number }>();
    summary.filter(s => s.status === 'posted').forEach(s => map.set(s.source_type, { label: s.label, count: s.count, value: s.value }));
    return [...map.values()];
  }, [summary]);
  const patch = (id: string, change: Partial<{ product_id: string; units: string; old: '' | 'move' | 'discard' }>) => setDraft(all => ({ ...all, [id]: { ...all[id], ...change } }));

  return (
    <div className="erp-page">
      <LoadingOverlay loading={loading} text="Memuat pemakaian outlet..." />
      {node}
      <div className="erp-topbar">
        <div>
          <div className="erp-topbar-title">Pemakaian Outlet</div>
          <div className="erp-topbar-sub">Kamar, minibar, restoran, spa, laundry, dan engineering mengambil barang dari gudang</div>
        </div>
        {pending > 0 && canUpdate && <button className="erp-btn erp-btn-primary" disabled={busy} onClick={() => retry()}>{busy ? <Loader2 size={14} className="erp-spin" /> : <RefreshCw size={14} />} Proses Ulang {pending} Tertunda</button>}
      </div>

      <div className="erp-scroll">
        <div role="tablist" style={{ display: 'flex', gap: 8, marginBottom: 16 }}>
          {TABS.map(([k, label]) => <button key={k} role="tab" aria-selected={tab === k} className={`erp-btn ${tab === k ? 'erp-btn-primary' : 'erp-btn-secondary'}`} onClick={() => setTab(k)}>{label}</button>)}
        </div>

        {tab === 'setup' && (
          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(330px, 1fr))', gap: 16 }}>
            {outlets.map(o => (
              <section key={o.outlet} className="erp-card" style={{ padding: 18, display: 'flex', flexDirection: 'column', gap: 12, overflow: 'visible' }}>
                <div style={{ display: 'flex', justifyContent: 'space-between', gap: 8, alignItems: 'center' }}>
                  <h2 style={{ fontSize: 14, fontWeight: 700 }}>{o.label}</h2>
                  {!o.warehouse_id ? <Badge tone="grey">Belum tersambung</Badge> : o.pending ? <Badge tone="red">{o.pending} tertunda</Badge> : <Badge tone="green">Tersambung</Badge>}
                </div>
                <div className="erp-field"><label className="erp-label">Ambil barang dari gudang</label><WarehouseSelect warehouses={warehouses} value={o.warehouse_id || ''} onChange={v => setWarehouse(o, v)} all="Belum dipilih" disabled={!canUpdate || busy} /></div>
                <div style={{ fontSize: 12.5 }}><strong>{o.linked}</strong> dari {o.total} {MASTERS[o.outlet]?.counted || 'barang sudah ditautkan ke barang gudang'}</div>
                {MASTERS[o.outlet] ? (
                  <>
                    {o.gaps.length > 0 && <Notice>Belum memotong stok: {o.gaps.slice(0, 5).join('; ')}{o.gaps.length > 5 ? `; dan ${o.gaps.length - 5} lainnya` : ''}.</Notice>}
                    <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap' }}>{MASTERS[o.outlet].links.map(([href, label]) => <Link key={href} href={href} className="erp-btn erp-btn-secondary" style={{ textDecoration: 'none' }}>{label}</Link>)}</div>
                  </>
                ) : (
                  <button className="erp-btn erp-btn-secondary" style={{ alignSelf: 'flex-start' }} disabled={busy || !o.warehouse_id} onClick={() => openItems(o)}>Tautkan barang</button>
                )}
              </section>
            ))}
          </div>
        )}

        {tab === 'usage' && (
          <>
            {totals.length > 0 && (
              <div style={{ display: 'flex', gap: 24, flexWrap: 'wrap', marginBottom: 16, fontSize: 12.5 }}>
                {totals.map(t => <div key={t.label}><div style={{ color: 'var(--text-sub)' }}>{t.label}</div><strong style={{ fontSize: 15 }}>{fmtRp(t.value)}</strong></div>)}
              </div>
            )}
            <div style={{ display: 'flex', gap: 10, marginBottom: 16, flexWrap: 'wrap' }}>
              <div style={{ flex: '1 1 220px', position: 'relative' }}>
                <Search size={14} style={{ position: 'absolute', left: 10, top: '50%', transform: 'translateY(-50%)', color: 'var(--text-faint)', pointerEvents: 'none' }} />
                <input className="erp-input" style={{ paddingLeft: 32, width: '100%' }} placeholder="Cari barang, kamar, atau nomor dokumen..." value={filter.search} onChange={e => { setFilter({ ...filter, search: e.target.value }); setPage(1); }} />
              </div>
              <select className="erp-select" aria-label="Outlet" style={{ width: 210 }} value={filter.outlet} onChange={e => { setFilter({ ...filter, outlet: e.target.value }); setPage(1); }}>
                <option value="">Semua outlet</option>{outlets.map(o => <option key={o.outlet} value={o.outlet}>{o.label}</option>)}
              </select>
              <select className="erp-select" aria-label="Status" style={{ width: 150 }} value={filter.status} onChange={e => { setFilter({ ...filter, status: e.target.value }); setPage(1); }}>
                <option value="">Semua status</option>{Object.entries(STATUS).map(([k, [, label]]) => <option key={k} value={k}>{label}</option>)}
              </select>
              <input className="erp-input" type="date" aria-label="Dari tanggal" style={{ width: 150 }} value={filter.start} onChange={e => { setFilter({ ...filter, start: e.target.value }); setPage(1); }} />
              <input className="erp-input" type="date" aria-label="Sampai tanggal" style={{ width: 150 }} value={filter.end} onChange={e => { setFilter({ ...filter, end: e.target.value }); setPage(1); }} />
            </div>
            <div className="erp-card" style={{ overflowX: 'auto' }}>
              <table className="erp-table erp-table-compact">
                <thead><tr><th>Tanggal</th><th>Pemakaian</th><th>Barang</th><th style={num}>Dipakai</th><th style={num}>Dari stok</th><th>Gudang</th><th style={num}>Nilai</th><th>Status</th></tr></thead>
                <tbody>
                  {!usages.length && !loading ? <EmptyRow span={8}>Belum ada pemakaian. Riwayat terisi setelah outlet tersambung ke gudang.</EmptyRow> : usages.map(u => (
                    <tr key={u.id}>
                      <td style={{ whiteSpace: 'nowrap' }}>{fmtDate(u.usage_date)}</td>
                      <td><div style={{ fontWeight: 600 }}>{u.source_label}</div><div style={{ fontSize: 11, color: 'var(--text-faint)' }}>{[u.source_number, u.location].filter(Boolean).join(' · ')}</div></td>
                      <td><div>{u.item_name}</div>{u.product_name !== u.item_name && <div style={{ fontSize: 11, color: 'var(--text-faint)' }}>{u.product_name}</div>}</td>
                      <td style={num}>{fmtQty(u.qty_used)} {u.unit}</td>
                      <td style={num}>{fmtQty(u.qty_stock)}</td>
                      <td>{u.warehouse_name}{u.to_warehouse_name ? ` ke ${u.to_warehouse_name}` : ''}</td>
                      <td style={num}>{fmtRp(u.total_value)}</td>
                      <td><StatusBadge map={STATUS} value={u.status} />{u.status === 'pending' && <div style={{ fontSize: 11, color: '#b91c1c', maxWidth: 230 }}>{u.error} {canUpdate && <button style={{ textDecoration: 'underline', background: 'none', border: 0, color: 'inherit', cursor: 'pointer', font: 'inherit' }} disabled={busy} onClick={() => retry(u.id)}>Coba lagi</button>}</div>}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
              <Pager page={page} pages={pages} onPage={setPage} />
            </div>
          </>
        )}
      </div>

      {linking && (
        <Drawer title={`Tautkan barang · ${linking.label}`} width={980} onClose={() => setLinking(null)} footer={<button className="erp-btn erp-btn-secondary" onClick={() => setLinking(null)}>Selesai</button>}>
          <Notice tone="blue">Pilih barang gudang untuk tiap barang outlet, lalu isi berapa satuan outlet dalam satu satuan gudang. Contoh: satu krat berisi 24 kaleng, isi 24.</Notice>
          <input className="erp-input" aria-label="Cari barang outlet" placeholder="Cari barang..." value={find} onChange={e => setFind(e.target.value)} />
          <table className="erp-table erp-table-compact">
            <thead><tr><th>Barang outlet</th><th style={{ width: 330 }}>Barang gudang</th><th style={{ width: 200 }}>Isi per satuan gudang</th><th style={{ width: 100 }} /></tr></thead>
            <tbody>{!shown.length ? <EmptyRow span={4}>Tidak ada barang.</EmptyRow> : shown.map(i => {
              const d = draft[i.id];
              const dirty = d.product_id !== (i.product_id || '') || (!!d.product_id && Number(d.units) !== Number(i.units_per_stock || 1)) ;
              const ask = !!oldStock && !i.product_id && !!d.product_id && Number(i.outlet_stock) > 0;
              return (
                <tr key={i.id}>
                  <td><div style={{ fontWeight: 600 }}>{i.name}</div><div style={{ fontSize: 11, color: 'var(--text-faint)' }}>{i.code}{i.outlet_stock !== null ? ` · stok ${fmtQty(i.outlet_stock)} ${i.unit || ''}` : ''}</div></td>
                  <td>
                    <div style={{ display: 'flex', gap: 6, alignItems: 'center' }}>
                      <div style={{ flex: 1, minWidth: 0 }}><ProductSelect products={products} value={d.product_id} onChange={v => patch(i.id, { product_id: v, old: '' })} disabled={!canUpdate} placeholder="Belum ditautkan" /></div>
                      {d.product_id && canUpdate && <button className="erp-btn erp-btn-secondary erp-btn-sm" onClick={() => patch(i.id, { product_id: '', old: '' })}>Lepas</button>}
                    </div>
                    {ask && (
                      <select className="erp-select" aria-label={`${oldStock} ${i.name}`} style={{ marginTop: 6, width: '100%' }} value={d.old} onChange={e => patch(i.id, { old: e.target.value as '' | 'move' | 'discard' })}>
                        <option value="">{oldStock} {fmtQty(i.outlet_stock)} {i.unit} diapakan?</option>
                        <option value="move">Pindahkan ke stok gudang</option>
                        <option value="discard">Hapus, sudah terhitung di gudang</option>
                      </select>
                    )}
                  </td>
                  <td>{d.product_id ? <div style={{ display: 'flex', gap: 6, alignItems: 'center', fontSize: 12 }}><span>1 {byId.get(d.product_id)?.uom || 'satuan'} =</span><input className="erp-input" type="number" min={0} step="any" aria-label={`Isi per satuan ${i.name}`} style={{ width: 80, textAlign: 'right' }} disabled={!canUpdate} value={d.units} onChange={e => patch(i.id, { units: e.target.value })} /><span>{i.unit}</span></div> : '-'}</td>
                  <td>{canUpdate && dirty ? <button className="erp-btn erp-btn-primary erp-btn-sm" disabled={busy || (ask && !d.old)} onClick={() => saveLink(i)}>Simpan</button> : i.product_id ? <Badge tone="green">Tertaut</Badge> : null}</td>
                </tr>
              );
            })}</tbody>
          </table>
        </Drawer>
      )}
    </div>
  );
}

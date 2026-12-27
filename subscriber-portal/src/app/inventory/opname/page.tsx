'use client';

import React, { useCallback, useEffect, useMemo, useState } from 'react';
import { Ban, Calculator, CheckCircle, ClipboardCheck, Loader2, Plus, Save, Search, Trash2 } from 'lucide-react';
import { api } from '@/lib/api';
import { usePerm } from '@/components/PermissionGate';
import LoadingOverlay from '@/components/LoadingOverlay';
import {
  Drawer, EmptyRow, ItemCell, Notice, Pager, ProductSelect, StatusBadge, WarehouseSelect, fmtDate, fmtQty, fmtRp, num, today,
  useStockOptions, useToast,
} from '@/components/inventory/shared';
import { BinSelect, useBins } from '@/components/inventory/racks';

const STATUS: React.ComponentProps<typeof StatusBadge>['map'] = {
  Draft: ['grey', 'Belum dihitung'], InProgress: ['amber', 'Sedang dihitung'], Calculated: ['blue', 'Menunggu posting'], Posted: ['green', 'Selesai'],
  Cancelled: ['red', 'Dibatalkan'],
};

interface Opname { id: string; opname_number: string; opname_date: string; warehouse_name: string; status: string; total_selisih_value: string }
interface Line { id: string; product_id: string; bin_id: string | null; bin_code: string | null; rack_id: string | null; rack_name: string | null; product_name: string; product_sku?: string; uom?: string; qty_system: string; qty_current: string; qty_physical: string | null; unit_cost: string; notes?: string | null }
interface Detail extends Opname { warehouse_id: string; notes?: string; lines: Line[] }
type Counts = Record<string, { qty: string; notes: string }>;

const countsOf = (d: Detail): Counts => Object.fromEntries(d.lines.map(l => [l.id, { qty: l.qty_physical === null ? '' : String(Number(l.qty_physical)), notes: l.notes || '' }]));

const isOpen = (status: string) => ['Draft', 'InProgress', 'Calculated'].includes(status);

const NOTHING = { product_id: '', bin_id: '', qty: '' };
const UNPLACED = 'unplaced';

export default function OpnamePage() {
  const { canCreate, canUpdate, canApprove, canDelete } = usePerm('/inventory/opname');
  const { notify, fail, node } = useToast();
  const { products, warehouses } = useStockOptions();
  const [items, setItems] = useState<Opname[]>([]);
  const [loading, setLoading] = useState(true);
  const [busy, setBusy] = useState(false);
  const [search, setSearch] = useState('');
  const [status, setStatus] = useState('');
  const [page, setPage] = useState(1);
  const [pages, setPages] = useState(1);
  const [form, setForm] = useState<{ opname_date: string; warehouse_id: string; notes: string } | null>(null);
  const [detail, setDetail] = useState<Detail | null>(null);
  const [counts, setCounts] = useState<Counts>({});
  const [found, setFound] = useState(NOTHING);
  const [onlyDiff, setOnlyDiff] = useState(false);
  const [rackFilter, setRackFilter] = useState('');
  const bins = useBins(detail?.warehouse_id || '');

  const load = useCallback(async () => {
    setLoading(true);
    try {
      const q = new URLSearchParams({ page: String(page), limit: '20' });
      if (status) q.set('status', status);
      if (search.trim()) q.set('search', search.trim());
      const res = await api.get(`/inventory/opname?${q}`);
      setItems(res.data || []);
      setPages(res.total_pages || 1);
    } catch (e) { fail(e, 'Gagal memuat stok opname'); } finally { setLoading(false); }
  }, [page, status, search, fail]);
  useEffect(() => { load(); }, [load]);

  const open = useCallback(async (id: string) => {
    try {
      const res = await api.get(`/inventory/opname/${id}`);
      setDetail(res.data);
      setCounts(countsOf(res.data));
      setFound(NOTHING);
      setRackFilter('');
    } catch (e) { fail(e, 'Gagal memuat rincian opname'); }
  }, [fail]);

  const act = async (work: () => Promise<unknown>, fallback: string) => {
    setBusy(true);
    try { await work(); load(); } catch (e) { fail(e, fallback); } finally { setBusy(false); }
  };

  const create = () => {
    if (!form?.warehouse_id || !form.opname_date) { notify('Pilih gudang dan tanggalnya.', false); return; }
    act(async () => {
      const res = await api.post('/inventory/opname', { ...form, lines: [] });
      setForm(null);
      await open(res.data.id);
    }, 'Gagal membuat opname');
  };

  const changed = useMemo(() => {
    if (!detail) return [];
    const saved = countsOf(detail);
    return detail.lines.filter(l => counts[l.id] && (counts[l.id].qty !== saved[l.id].qty || counts[l.id].notes !== saved[l.id].notes));
  }, [detail, counts]);

  const saveCounts = async () => {
    if (!detail) return;
    await api.put(`/inventory/opname/${detail.id}`, {
      lines: changed.map(l => ({ id: l.id, qty_physical: counts[l.id].qty === '' ? null : Number(counts[l.id].qty), notes: counts[l.id].notes || null })),
    });
  };

  const addFound = () => {
    if (!detail || !found.product_id || !(Number(found.qty) > 0)) { notify('Pilih barang dan isi jumlah fisiknya.', false); return; }
    act(async () => {
      if (changed.length) await saveCounts();
      await api.put(`/inventory/opname/${detail.id}`, { lines: [{ product_id: found.product_id, bin_id: found.bin_id || null, qty_physical: Number(found.qty), notes: 'Ditemukan saat opname' }] });
      await open(detail.id);
    }, 'Gagal menambah barang');
  };

  const calculate = () => detail && act(async () => {
    if (changed.length) await saveCounts();
    await api.post(`/inventory/opname/${detail.id}/calculate`);
    await open(detail.id);
    notify('Selisih sudah dihitung. Periksa, lalu posting.');
  }, 'Gagal menghitung selisih');

  const post = () => {
    if (!detail || !confirm('Posting opname ini? Stok disesuaikan dengan hitungan fisik dan selisihnya dijurnal.')) return;
    act(async () => {
      const res = await api.post(`/inventory/opname/${detail.id}/post`);
      notify(res.data?.message || 'Stok opname selesai');
      setDetail(null);
    }, 'Gagal memposting opname');
  };

  const cancel = () => {
    if (!detail || !confirm(`Batalkan ${detail.opname_number}? Stok tidak berubah dan hitungannya tidak bisa dilanjutkan.`)) return;
    act(async () => {
      const res = await api.post(`/inventory/opname/${detail.id}/cancel`);
      notify(res.data?.message || 'Opname dibatalkan');
      setDetail(null);
    }, 'Gagal membatalkan opname');
  };

  const editable = !!detail && isOpen(detail.status) && canUpdate;
  const moved = (l: Line) => editable && l.qty_physical !== null && Number(l.qty_current) !== Number(l.qty_system);
  const diffOf = (l: Line) => (counts[l.id]?.qty === '' || !counts[l.id] ? null : Number(counts[l.id].qty) - Number(l.qty_system));
  const placed = (detail?.lines || []).some(l => l.bin_id);
  const racks = [...new Map((detail?.lines || []).filter(l => l.rack_id).map(l => [l.rack_id as string, l.rack_name || '-']))];
  const lines = (detail?.lines || []).filter(l => (!onlyDiff || !!diffOf(l)) && (!rackFilter || (rackFilter === UNPLACED ? !l.bin_id : l.rack_id === rackFilter)));
  const counted = (detail?.lines || []).filter(l => diffOf(l) !== null).length;
  const diffValue = (detail?.lines || []).reduce((sum, l) => sum + (diffOf(l) || 0) * Number(l.unit_cost), 0);

  return (
    <div className="erp-page">
      <LoadingOverlay loading={loading} text="Memuat stok opname..." />
      {node}
      <div className="erp-topbar">
        <div>
          <div className="erp-topbar-title">Stok Opname</div>
          <div className="erp-topbar-sub">Cocokkan stok sistem dengan hitungan fisik di gudang</div>
        </div>
        {canCreate && <button className="erp-btn erp-btn-primary" onClick={() => setForm({ opname_date: today(), warehouse_id: '', notes: '' })}><Plus size={14} /> Mulai Opname</button>}
      </div>

      <div className="erp-scroll">
        <div style={{ display: 'flex', gap: 10, marginBottom: 16, flexWrap: 'wrap' }}>
          <div style={{ flex: '1 1 240px', position: 'relative' }}>
            <Search size={14} style={{ position: 'absolute', left: 10, top: '50%', transform: 'translateY(-50%)', color: 'var(--text-faint)', pointerEvents: 'none' }} />
            <input className="erp-input" style={{ paddingLeft: 32, width: '100%' }} placeholder="Cari nomor opname..." value={search} onChange={e => { setSearch(e.target.value); setPage(1); }} />
          </div>
          <select className="erp-select" aria-label="Status" style={{ width: 180 }} value={status} onChange={e => { setStatus(e.target.value); setPage(1); }}>
            <option value="">Semua status</option>
            {Object.entries(STATUS).map(([k, [, label]]) => <option key={k} value={k}>{label}</option>)}
          </select>
        </div>
        <div className="erp-card" style={{ overflowX: 'auto' }}>
          <table className="erp-table">
            <thead><tr><th>Nomor</th><th>Tanggal</th><th>Gudang</th><th style={num}>Nilai selisih</th><th>Status</th><th style={{ width: 110 }}>Aksi</th></tr></thead>
            <tbody>
              {!items.length && !loading ? <EmptyRow span={6}>Belum ada stok opname.</EmptyRow> : items.map(i => (
                <tr key={i.id}>
                  <td style={{ fontWeight: 600 }}>{i.opname_number}</td>
                  <td>{fmtDate(i.opname_date)}</td>
                  <td>{i.warehouse_name}</td>
                  <td style={num}>{fmtRp(i.total_selisih_value)}</td>
                  <td><StatusBadge map={STATUS} value={i.status} /></td>
                  <td>
                    <div style={{ display: 'flex', gap: 4 }}>
                      <button className="erp-btn erp-btn-secondary erp-btn-sm" onClick={() => open(i.id)}><ClipboardCheck size={13} /> {isOpen(i.status) ? 'Hitung' : 'Lihat'}</button>
                      {canDelete && i.status === 'Draft' && (
                        <button className="erp-btn-icon" aria-label={`Hapus ${i.opname_number}`} onClick={() => confirm(`Hapus ${i.opname_number}?`) && act(() => api.delete(`/inventory/opname/${i.id}`), 'Gagal menghapus opname')}><Trash2 size={13} color="#dc2626" /></button>
                      )}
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
        <Drawer title="Mulai Stok Opname" width={480} onClose={() => setForm(null)} footer={<>
          <button className="erp-btn erp-btn-secondary" onClick={() => setForm(null)}>Batal</button>
          <button className="erp-btn erp-btn-primary" disabled={busy} onClick={create}>{busy ? <Loader2 size={14} className="erp-spin" /> : <Plus size={14} />} Buat Daftar Hitung</button>
        </>}>
          <div className="erp-field"><label className="erp-label">Gudang</label><WarehouseSelect warehouses={warehouses} value={form.warehouse_id} onChange={v => setForm({ ...form, warehouse_id: v })} system="count" /></div>
          <div className="erp-field"><label className="erp-label" htmlFor="op-date">Tanggal opname</label><input id="op-date" className="erp-input" type="date" value={form.opname_date} onChange={e => setForm({ ...form, opname_date: e.target.value })} /></div>
          <div className="erp-field"><label className="erp-label" htmlFor="op-notes">Catatan</label><textarea id="op-notes" className="erp-textarea" rows={2} value={form.notes} onChange={e => setForm({ ...form, notes: e.target.value })} /></div>
          <Notice tone="blue">Daftar hitung berisi semua barang yang stoknya ada di gudang ini. Stok sistem dicatat saat hitungan tiap barang disimpan, jadi isi hitungannya langsung di gudang. Satu gudang hanya bisa punya satu opname terbuka.</Notice>
        </Drawer>
      )}

      {detail && (
        <Drawer title={`${detail.opname_number} · ${detail.warehouse_name}`} width={920} onClose={() => (!changed.length || confirm('Hitungan yang belum disimpan akan hilang. Tutup?')) && setDetail(null)} footer={<>
          <button className="erp-btn erp-btn-secondary" onClick={() => (!changed.length || confirm('Hitungan yang belum disimpan akan hilang. Tutup?')) && setDetail(null)}>Tutup</button>
          {canApprove && isOpen(detail.status) && <button className="erp-btn erp-btn-secondary" disabled={busy} onClick={cancel}><Ban size={14} /> Batalkan Opname</button>}
          {editable && <button className="erp-btn erp-btn-secondary" disabled={busy || !changed.length} onClick={() => act(async () => { await saveCounts(); await open(detail.id); notify('Hitungan disimpan'); }, 'Gagal menyimpan hitungan')}><Save size={14} /> Simpan Hitungan</button>}
          {editable && (detail.status !== 'Calculated' || changed.length > 0) && <button className="erp-btn erp-btn-primary" disabled={busy || !counted} onClick={calculate}><Calculator size={14} /> Hitung Selisih</button>}
          {canApprove && detail.status === 'Calculated' && !changed.length && <button className="erp-btn erp-btn-primary" disabled={busy} onClick={post}><CheckCircle size={14} /> Posting</button>}
        </>}>
          <div style={{ display: 'flex', gap: 24, flexWrap: 'wrap', alignItems: 'center', fontSize: 12.5 }}>
            <StatusBadge map={STATUS} value={detail.status} />
            <span>{fmtDate(detail.opname_date)}</span>
            <span><strong>{counted}</strong> dari {detail.lines.length} {placed ? 'baris' : 'barang'} dihitung</span>
            <span>Nilai selisih <strong style={{ color: diffValue < 0 ? '#b91c1c' : diffValue > 0 ? '#15803d' : undefined }}>{fmtRp(diffValue)}</strong></span>
            {placed && <select className="erp-select" aria-label="Rak" style={{ width: 200, marginLeft: 'auto' }} value={rackFilter} onChange={e => setRackFilter(e.target.value)}>
              <option value="">Semua rak</option>
              {racks.map(([id, name]) => <option key={id} value={id}>{name}</option>)}
              <option value={UNPLACED}>Belum ditempatkan</option>
            </select>}
            <label style={{ display: 'flex', alignItems: 'center', gap: 6, marginLeft: placed ? undefined : 'auto', cursor: 'pointer' }}><input type="checkbox" checked={onlyDiff} onChange={e => setOnlyDiff(e.target.checked)} /> Hanya yang selisih</label>
          </div>
          <div style={{ overflowX: 'auto' }}>
            <table className="erp-table erp-table-compact">
              <thead><tr><th>Barang</th>{placed && <th>Kotak</th>}<th style={num}>Stok sistem</th><th style={{ ...num, width: 130 }}>Hitungan fisik</th><th style={num}>Selisih</th><th style={{ width: 200 }}>Catatan</th></tr></thead>
              <tbody>
                {!lines.length ? <EmptyRow span={placed ? 6 : 5}>{onlyDiff ? 'Tidak ada selisih.' : rackFilter ? 'Tidak ada barang di rak ini.' : 'Gudang ini belum punya stok. Tambahkan barang yang ditemukan di bawah.'}</EmptyRow> : lines.map(l => {
                  const diff = diffOf(l);
                  return (
                    <tr key={l.id}>
                      <ItemCell name={l.product_name} sku={l.product_sku} />
                      {placed && <td style={{ whiteSpace: 'nowrap' }}>{l.bin_code || 'Belum ditempatkan'}</td>}
                      <td style={num}>
                        {fmtQty(l.qty_system)} {l.uom}
                        {moved(l) && <div style={{ fontSize: 11, color: '#b45309' }}>sekarang {fmtQty(l.qty_current)}</div>}
                      </td>
                      <td style={num}>
                        {editable ? <input className="erp-input" type="number" min={0} step="any" aria-label={`Hitungan fisik ${l.product_name}${l.bin_code ? ` di ${l.bin_code}` : ''}`} style={{ textAlign: 'right', width: 110 }} value={counts[l.id]?.qty ?? ''} onChange={e => setCounts(c => ({ ...c, [l.id]: { ...c[l.id], qty: e.target.value } }))} />
                          : l.qty_physical === null ? 'Tidak dihitung' : fmtQty(l.qty_physical)}
                      </td>
                      <td style={{ ...num, fontWeight: 700, color: !diff ? undefined : diff > 0 ? '#15803d' : '#b91c1c' }}>{diff === null ? '-' : `${diff > 0 ? '+' : ''}${fmtQty(diff)}`}</td>
                      <td>{editable ? <input className="erp-input" aria-label={`Catatan ${l.product_name}`} style={{ width: '100%' }} value={counts[l.id]?.notes ?? ''} onChange={e => setCounts(c => ({ ...c, [l.id]: { ...c[l.id], notes: e.target.value } }))} /> : l.notes || '-'}</td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
          {editable && (
            <div style={{ display: 'flex', gap: 8, alignItems: 'flex-end', flexWrap: 'wrap' }}>
              <div className="erp-field" style={{ flex: '1 1 260px' }}><label className="erp-label">Barang ditemukan, tetapi tidak ada di daftar</label><ProductSelect products={products} value={found.product_id} onChange={v => setFound({ ...found, product_id: v })} exclude={detail.lines.filter(l => (l.bin_id || '') === found.bin_id).map(l => l.product_id)} /></div>
              {bins.length > 0 && <div className="erp-field" style={{ width: 200 }}><label className="erp-label">Ditemukan di kotak</label><BinSelect bins={bins} value={found.bin_id} onChange={v => setFound({ ...found, bin_id: v })} /></div>}
              <div className="erp-field" style={{ width: 120 }}><label className="erp-label" htmlFor="found-qty">Jumlah</label><input id="found-qty" className="erp-input" type="number" min={0} step="any" value={found.qty} onChange={e => setFound({ ...found, qty: e.target.value })} /></div>
              <button className="erp-btn erp-btn-secondary" disabled={busy} onClick={addFound}><Plus size={14} /> Tambah</button>
            </div>
          )}
          {detail.lines.some(moved) && <Notice tone="blue">Ada barang yang keluar atau masuk setelah dihitung. Pergerakan itu tetap dihitung saat posting. Bila barangnya dihitung ulang, kosongkan dulu hitungan lamanya dan simpan, lalu isi yang baru.</Notice>}
          {editable && counted < detail.lines.length && <Notice>Barang yang hitungannya kosong tidak diubah stoknya. Isi 0 bila barangnya memang habis.{placed && ' Satu barang bisa muncul di beberapa kotak; hitung tiap kotak sendiri-sendiri.'}</Notice>}
        </Drawer>
      )}
    </div>
  );
}

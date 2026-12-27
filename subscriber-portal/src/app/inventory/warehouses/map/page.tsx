'use client';

import React, { Suspense, useCallback, useEffect, useMemo, useState } from 'react';
import { useSearchParams } from 'next/navigation';
import { ArrowRightLeft, History, LayoutGrid, Loader2, Pencil, Plus, Save, Search, Trash2, X } from 'lucide-react';
import { api } from '@/lib/api';
import { usePerm } from '@/components/PermissionGate';
import LoadingOverlay from '@/components/LoadingOverlay';
import { Drawer, MOVEMENTS, Notice, WarehouseSelect, fmtQty, num, useStockOptions, useToast } from '@/components/inventory/shared';
import { BIN_STATES, Bin, BinDrawer, BinItem, BinSelect, BinState, Rack, WarehouseMap, binState, rackName } from '@/components/inventory/racks';
import WarehouseCanvas, { Place } from './WarehouseCanvas';

type Move = { item: BinItem; from: Bin | null; qty: string; to: string };
type RackForm = { id?: string; kind: 'rack' | 'area'; zone: string; code: string; description: string; levels: string; slots: string; prefix: string; max_weight_kg: string };
interface Trail { id: string; product_name: string; qty: number; reason: string; reference_no: string | null; from_code: string | null; to_code: string | null; user_name: string | null; created_at: string | null }

const newRack = (kind: RackForm['kind']): RackForm => ({ kind, zone: '', code: '', description: '', levels: '3', slots: '4', prefix: '', max_weight_kg: '' });
const LEAVE = 'Susunan denah yang belum disimpan akan hilang. Lanjutkan?';
const note: React.CSSProperties = { fontSize: 11.5, color: 'var(--text-sub)', lineHeight: 1.5 };

const Items = ({ items, onMove, action }: { items: BinItem[]; onMove?: (item: BinItem) => void; action: string }) => (
  <table className="erp-table erp-table-compact">
    <tbody>{items.map(i => (
      <tr key={i.product_id}>
        <td><div style={{ fontSize: 12.5, fontWeight: 600 }}>{i.name}</div>{i.sku && <div style={{ fontSize: 11, color: 'var(--text-faint)', fontFamily: 'monospace' }}>{i.sku}</div>}</td>
        <td style={num}>{fmtQty(i.qty)} {i.uom}</td>
        {onMove && <td style={{ width: 1 }}><button className="erp-btn erp-btn-secondary erp-btn-sm" aria-label={`${action} ${i.name}`} onClick={() => onMove(i)}>{action}</button></td>}
      </tr>
    ))}</tbody>
  </table>
);

function MapView() {
  const wanted = useSearchParams().get('warehouse') || '';
  const master = usePerm('/inventory/warehouses');
  const receiving = usePerm('/inventory/goods-receipts');
  const transfers = usePerm('/inventory/transfers');
  const canMove = [master, receiving, transfers].some(p => p.canCreate || p.canUpdate);
  const { notify, fail, node } = useToast();
  const { warehouses, error } = useStockOptions();
  const [picked, setPicked] = useState(wanted);
  const warehouseId = picked || warehouses.find(w => !w.is_system)?.id || '';
  const [map, setMap] = useState<WarehouseMap | null>(null);
  const [loading, setLoading] = useState(true);
  const [busy, setBusy] = useState(false);
  const [editing, setEditing] = useState(false);
  const [places, setPlaces] = useState<Record<string, Place>>({});
  const [rackId, setRackId] = useState<string | null>(null);
  const [binId, setBinId] = useState<string | null>(null);
  const [search, setSearch] = useState('');
  const [move, setMove] = useState<Move | null>(null);
  const [rackForm, setRackForm] = useState<RackForm | null>(null);
  const [binForm, setBinForm] = useState<{ bin?: Bin; start?: { rack_id: string; level?: number; slot?: number } } | null>(null);
  const [trail, setTrail] = useState<{ title: string; rows: Trail[] } | null>(null);
  const url = `/inventory/warehouses/${warehouseId}`;

  const load = useCallback(async () => {
    if (!warehouseId) return;
    setLoading(true);
    try { setMap((await api.get(`/inventory/warehouses/${warehouseId}/map`)).data); } catch (e) { setMap(null); fail(e, 'Gagal memuat denah gudang'); } finally { setLoading(false); }
  }, [warehouseId, fail]);
  useEffect(() => { load(); }, [load]);

  const dirty = Object.keys(places).length > 0;
  useEffect(() => {
    if (!dirty) return;
    const warn = (e: BeforeUnloadEvent) => e.preventDefault();
    window.addEventListener('beforeunload', warn);
    return () => window.removeEventListener('beforeunload', warn);
  }, [dirty]);

  const place = useCallback((id: string, p: Place) => setPlaces(all => ({ ...all, [id]: p })), []);
  const select = useCallback((id: string | null) => { setRackId(id); setBinId(null); }, []);
  const stopEditing = () => { if (!dirty || confirm(LEAVE)) { setPlaces({}); setEditing(false); } };
  const pickWarehouse = (id: string) => {
    if (dirty && !confirm(LEAVE)) return;
    setPlaces({}); setEditing(false); select(null); setSearch(''); setMap(null); setPicked(id);
  };
  const act = async (work: () => Promise<string>, fallback: string) => {
    setBusy(true);
    try { notify(await work()); await load(); } catch (e) { fail(e, fallback); } finally { setBusy(false); }
  };

  const racks = useMemo(() => map?.racks || [], [map]);
  const rack = racks.find(r => r.id === rackId) || null;
  const bin = rack?.bins.find(b => b.id === binId) || null;
  const allBins = useMemo(() => racks.flatMap(r => r.bins.map(b => ({ ...b, zone: r.zone, rack: r.code }))), [racks]);

  const term = search.trim().toLowerCase();
  const hits = useMemo(() => {
    if (!term) return null;
    const match = (i: BinItem) => i.name.toLowerCase().includes(term) || !!i.sku?.toLowerCase().includes(term);
    return {
      bins: racks.flatMap(r => r.bins.filter(b => b.code.toLowerCase().includes(term) || b.items.some(match)).map(b => ({ rack: r, bin: b, items: b.code.toLowerCase().includes(term) ? b.items : b.items.filter(match) }))),
      unplaced: (map?.unplaced || []).filter(match),
    };
  }, [term, racks, map]);
  const matches = useMemo(() => (hits ? new Set(hits.bins.map(h => h.bin.id)) : null), [hits]);

  const saveLayout = () => act(async () => {
    await api.put(`${url}/layout`, { racks: Object.entries(places).map(([id, p]) => ({ id, ...p })) });
    setPlaces({}); setEditing(false);
    return 'Denah disimpan';
  }, 'Gagal menyimpan denah');

  const saveRack = () => {
    if (!rackForm) return;
    if (!rackForm.code.trim()) { notify('Isi namanya dulu.', false); return; }
    const base = { zone: rackForm.zone.trim(), code: rackForm.code.trim(), description: rackForm.description.trim() || null };
    act(async () => {
      if (rackForm.id) await api.put(`${url}/racks/${rackForm.id}`, base);
      else {
        // Di bawah semua rak menurut susunan di layar, termasuk yang belum disimpan.
        const bottom = Math.max(0, ...racks.map(r => places[r.id] || r).map(p => p.y + p.height));
        const res = await api.post(`${url}/racks`, {
          ...base, kind: rackForm.kind, x: 40, y: bottom + 40, ...(rackForm.kind === 'area' ? { width: 160, height: 60 } : {
            levels: Number(rackForm.levels) || 0, slots: Number(rackForm.slots) || 0, bin_prefix: rackForm.prefix.trim() || null,
            max_weight_kg: rackForm.max_weight_kg ? Number(rackForm.max_weight_kg) : null,
            width: Math.min(400, Math.max(160, (Number(rackForm.slots) || 1) * 40)), height: Math.min(300, Math.max(100, 40 + (Number(rackForm.levels) || 1) * 25)),
          }),
        });
        setRackId(res.data.id);
      }
      setRackForm(null);
      return rackForm.kind === 'area' ? 'Area disimpan' : 'Rak disimpan';
    }, 'Gagal menyimpan rak');
  };

  const removeRack = (r: Rack) => confirm(`Hapus ${rackName(r)}${r.bins.length ? ` beserta ${r.bins.length} kotaknya` : ''}?`) && act(async () => {
    const res = await api.delete(`${url}/racks/${r.id}`);
    setPlaces(all => Object.fromEntries(Object.entries(all).filter(([id]) => id !== r.id)));
    select(null);
    return res.message;
  }, 'Gagal menghapus rak');

  const saveMove = () => {
    if (!move) return;
    const qty = Number(move.qty);
    if (!(qty > 0)) { notify('Isi jumlah yang dipindah.', false); return; }
    if (!move.from && !move.to) { notify('Pilih kotak tujuannya.', false); return; }
    act(async () => {
      const res = await api.post(`${url}/bin-moves`, { product_id: move.item.product_id, qty, from_bin_id: move.from?.id || null, to_bin_id: move.to || null });
      setMove(null);
      return res.message;
    }, 'Gagal memindahkan barang');
  };

  const showTrail = async (r: Rack) => {
    try { setTrail({ title: rackName(r), rows: (await api.get(`${url}/bin-moves?rack_id=${r.id}&limit=50`)).data || [] }); } catch (e) { fail(e, 'Gagal memuat riwayat rak'); }
  };

  const startMove = (item: BinItem, from: Bin | null) => setMove({ item, from, qty: String(item.qty), to: '' });
  const target = allBins.find(b => b.id === move?.to);
  const levels = rack ? [...new Set(rack.bins.map(b => b.level))].sort((a, b) => b - a) : [];
  const slots = rack ? Math.max(1, ...rack.bins.map(b => b.slot)) : 1;

  return (
    <div className="erp-page">
      <LoadingOverlay loading={loading && !map} text="Memuat denah gudang..." />
      {node}
      <div className="erp-topbar">
        <div>
          <div className="erp-topbar-title">Denah Gudang</div>
          <div className="erp-topbar-sub">Letak rak dan isi tiap kotaknya</div>
        </div>
        <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap' }}>
          {editing ? <>
            {master.canCreate && <button className="erp-btn erp-btn-secondary" onClick={() => setRackForm(newRack('rack'))}><Plus size={14} /> Rak</button>}
            {master.canCreate && <button className="erp-btn erp-btn-secondary" onClick={() => setRackForm(newRack('area'))}><Plus size={14} /> Area</button>}
            <button className="erp-btn erp-btn-secondary" onClick={stopEditing}>{dirty ? 'Batal' : 'Selesai'}</button>
            {dirty && <button className="erp-btn erp-btn-primary" disabled={busy} onClick={saveLayout}><Save size={14} /> Simpan Denah</button>}
          </> : master.canUpdate && map && <button className="erp-btn erp-btn-primary" onClick={() => setEditing(true)}><Pencil size={14} /> Atur Denah</button>}
        </div>
      </div>

      <div className="erp-scroll" style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
        <div style={{ display: 'flex', gap: 10, flexWrap: 'wrap', alignItems: 'center' }}>
          <div style={{ width: 280 }}><WarehouseSelect warehouses={warehouses} value={warehouseId} onChange={pickWarehouse} /></div>
          <div style={{ flex: '1 1 220px', maxWidth: 380, position: 'relative' }}>
            <Search size={14} style={{ position: 'absolute', left: 10, top: '50%', transform: 'translateY(-50%)', color: 'var(--text-faint)', pointerEvents: 'none' }} />
            <input className="erp-input" style={{ paddingLeft: 32, width: '100%' }} placeholder="Cari barang atau kode kotak..." value={search} onChange={e => setSearch(e.target.value)} />
          </div>
          <div data-keep-color style={{ display: 'flex', gap: 14, flexWrap: 'wrap', fontSize: 11.5, color: 'var(--text-sub)' }}>
            {(['filled', 'empty', 'over', 'off'] as BinState[]).map(s => (
              <span key={s} style={{ display: 'flex', alignItems: 'center', gap: 5 }}><span style={{ width: 12, height: 12, borderRadius: 2, background: BIN_STATES[s].background, border: BIN_STATES[s].border }} />{BIN_STATES[s].label}</span>
            ))}
          </div>
        </div>
        {error && <Notice tone="red">{error}</Notice>}

        <div style={{ display: 'flex', gap: 12, flexWrap: 'wrap', alignItems: 'stretch', flex: 1 }}>
          <div className="erp-card" style={{ flex: '2 1 480px', minWidth: 0, height: 'max(460px, calc(100vh - 230px))', overflow: 'hidden' }}>
            {map && racks.length > 0 && <WarehouseCanvas key={map.warehouse.id} racks={racks} places={places} editing={editing} selectedId={rackId} matches={matches} onSelect={select} onPlace={place} />}
            {map && !racks.length && (
              <div style={{ height: '100%', display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center', gap: 10, padding: 24, textAlign: 'center' }}>
                <LayoutGrid size={28} color="#94a3b8" />
                <div style={{ fontSize: 13 }}>{map.warehouse.name} belum punya rak.</div>
                {master.canCreate && <button className="erp-btn erp-btn-primary" onClick={() => { setEditing(true); setRackForm(newRack('rack')); }}><Plus size={14} /> Tambah Rak</button>}
              </div>
            )}
          </div>

          <aside className="erp-card" style={{ flex: '1 1 340px', maxWidth: 520, padding: 16, display: 'flex', flexDirection: 'column', gap: 12, maxHeight: 'max(460px, calc(100vh - 230px))', overflowY: 'auto' }}>
            {hits ? <>
              <div style={{ fontSize: 14, fontWeight: 700 }}>Hasil pencarian</div>
              {!hits.bins.length && !hits.unplaced.length && <div style={note}>Tidak ada barang atau kotak yang cocok di gudang ini.</div>}
              {hits.bins.map(h => (
                <div key={h.bin.id} style={{ display: 'flex', flexDirection: 'column', gap: 4 }}>
                  <button className="erp-btn erp-btn-secondary erp-btn-sm" style={{ alignSelf: 'flex-start' }} onClick={() => { setSearch(''); setRackId(h.rack.id); setBinId(h.bin.id); }}>{h.bin.code} · {rackName(h.rack)}</button>
                  {h.items.length > 0 && <Items items={h.items} action="Pindah" onMove={canMove ? i => startMove(i, h.bin) : undefined} />}
                </div>
              ))}
              {hits.unplaced.length > 0 && <><div style={{ fontSize: 12.5, fontWeight: 700 }}>Belum ditempatkan</div><Items items={hits.unplaced} action="Tempatkan" onMove={canMove && allBins.length ? i => startMove(i, null) : undefined} /></>}
            </> : rack ? <>
              <div style={{ display: 'flex', gap: 8, alignItems: 'flex-start' }}>
                <div style={{ flex: 1 }}>
                  <div style={{ fontSize: 14, fontWeight: 700 }}>{rackName(rack)}</div>
                  <div style={note}>{rack.kind === 'area' ? 'Area' : `${rack.bins.length} kotak, ${rack.bins.filter(b => b.items.length).length} terisi`}{rack.description ? ` · ${rack.description}` : ''}</div>
                </div>
                {rack.kind === 'rack' && <button className="erp-btn-icon" aria-label="Riwayat rak" title="Riwayat rak" onClick={() => showTrail(rack)}><History size={14} /></button>}
                {master.canUpdate && <button className="erp-btn-icon" aria-label="Ubah nama" title="Ubah nama" onClick={() => setRackForm({ ...newRack(rack.kind), id: rack.id, zone: rack.zone, code: rack.code, description: rack.description || '' })}><Pencil size={14} /></button>}
                {master.canDelete && <button className="erp-btn-icon" aria-label="Hapus rak" title="Hapus" disabled={busy} onClick={() => removeRack(rack)}><Trash2 size={14} color="#dc2626" /></button>}
                <button className="erp-btn-icon" aria-label="Tutup" onClick={() => select(null)}><X size={14} /></button>
              </div>
              {rack.kind === 'rack' && <>
                <div data-keep-color style={{ display: 'flex', flexDirection: 'column', gap: 6, overflowX: 'auto' }}>
                  {levels.map(level => (
                    <div key={level} style={{ display: 'grid', gridTemplateColumns: `62px repeat(${slots}, minmax(44px, 1fr))`, gap: 6, alignItems: 'center' }}>
                      <span style={{ fontSize: 11, color: 'var(--text-sub)' }}>Tingkat {level}</span>
                      {rack.bins.filter(b => b.level === level).map(b => {
                        const state = BIN_STATES[binState(b)];
                        return <button key={b.id} type="button" title={`${b.code}: ${state.label}`} aria-label={`${b.code}, ${state.label}`} aria-pressed={b.id === binId} onClick={() => setBinId(b.id === binId ? null : b.id)} style={{
                          gridColumn: b.slot + 1, height: 34, borderRadius: 4, cursor: 'pointer', fontSize: 11, fontWeight: 700, background: state.background, color: state.color, border: state.border,
                          outline: b.id === binId ? '2px solid var(--brand)' : undefined, outlineOffset: 1,
                        }}>{b.items.length || '–'}</button>;
                      })}
                    </div>
                  ))}
                </div>
                {!rack.bins.length && <div style={note}>Rak ini belum punya kotak.</div>}
                {rack.bins.length > 0 && !bin && <div style={note}>Angka di petak = jumlah jenis barang. Klik petak untuk melihat satu kotak saja.</div>}
                {(bin ? [bin] : rack.bins.filter(b => b.items.length)).map(b => (
                  <div key={b.id} style={{ display: 'flex', flexDirection: 'column', gap: 4 }}>
                    <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                      <strong style={{ fontSize: 12.5 }}>{b.code}</strong>
                      <span style={{ ...note, color: binState(b) === 'over' ? '#dc2626' : note.color }}>
                        {b.max_weight_kg !== null && (b.weight_kg !== null ? `${fmtQty(b.weight_kg)} dari ${fmtQty(b.max_weight_kg)} kg` : `batas ${fmtQty(b.max_weight_kg)} kg, berat barang belum diisi`)}
                      </span>
                      {master.canUpdate && <button className="erp-btn-icon" style={{ marginLeft: 'auto' }} aria-label={`Ubah kotak ${b.code}`} title="Ubah kotak" onClick={() => setBinForm({ bin: b })}><Pencil size={13} /></button>}
                    </div>
                    {b.description && <div style={note}>{b.description}</div>}
                    {b.items.length ? <Items items={b.items} action="Pindah" onMove={canMove ? i => startMove(i, b) : undefined} /> : <div style={note}>{b.is_active ? 'Kotak kosong.' : 'Kotak nonaktif.'}</div>}
                  </div>
                ))}
                {master.canCreate && <button className="erp-btn erp-btn-secondary erp-btn-sm" style={{ alignSelf: 'flex-start' }} onClick={() => setBinForm({ start: { rack_id: rack.id } })}><Plus size={13} /> Tambah Kotak</button>}
              </>}
            </> : <>
              <div style={{ fontSize: 14, fontWeight: 700 }}>Belum ditempatkan</div>
              {editing && <Notice tone="blue">Geser rak ke tempatnya. Klik rak lalu tarik sudutnya untuk mengubah ukuran. Susunan baru berlaku setelah disimpan.</Notice>}
              {map && (map.unplaced.length ? <>
                <div style={note}>Stok gudang yang belum punya kotak. Barang ini diambil lebih dulu saat ada pengeluaran.</div>
                <Items items={map.unplaced} action="Tempatkan" onMove={canMove && allBins.length ? i => startMove(i, null) : undefined} />
              </> : <div style={note}>Semua stok gudang ini sudah punya kotak. Klik rak untuk melihat isinya.</div>)}
            </>}
          </aside>
        </div>
      </div>

      {move && (
        <Drawer title={move.from ? `Pindahkan dari ${move.from.code}` : 'Tempatkan ke rak'} width={480} onClose={() => setMove(null)} footer={<>
          <button className="erp-btn erp-btn-secondary" onClick={() => setMove(null)}>Batal</button>
          <button className="erp-btn erp-btn-primary" disabled={busy} onClick={saveMove}>{busy ? <Loader2 size={14} className="erp-spin" /> : <ArrowRightLeft size={14} />} Pindahkan</button>
        </>}>
          <div style={{ fontSize: 13 }}><strong>{move.item.name}</strong><div style={note}>Tersedia {fmtQty(move.item.qty)} {move.item.uom}</div></div>
          <div className="erp-field"><label className="erp-label" htmlFor="move-qty">Jumlah {move.item.uom ? `(${move.item.uom})` : ''}</label><input id="move-qty" className="erp-input" type="number" min={0} max={move.item.qty} step="any" value={move.qty} onChange={e => setMove({ ...move, qty: e.target.value })} /></div>
          <div className="erp-field"><label className="erp-label">Kotak tujuan</label><BinSelect bins={allBins.filter(b => b.is_active && b.id !== move.from?.id)} value={move.to} onChange={v => setMove({ ...move, to: v })} placeholder={move.from ? 'Keluarkan dari rak (belum ditempatkan)' : 'Pilih kotak'} /></div>
          {target && <div style={note}>{target.items.length ? `Isi ${target.code} sekarang: ${target.items.map(i => `${i.name} (${fmtQty(i.qty)})`).join(', ')}` : `${target.code} masih kosong.`}</div>}
        </Drawer>
      )}

      {rackForm && (
        <Drawer title={`${rackForm.id ? 'Ubah' : 'Tambah'} ${rackForm.kind === 'area' ? 'area' : 'rak'}`} width={480} onClose={() => setRackForm(null)} footer={<>
          <button className="erp-btn erp-btn-secondary" onClick={() => setRackForm(null)}>Batal</button>
          <button className="erp-btn erp-btn-primary" disabled={busy} onClick={saveRack}>{busy ? <Loader2 size={14} className="erp-spin" /> : <Save size={14} />} Simpan</button>
        </>}>
          <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 12 }}>
            <div className="erp-field"><label className="erp-label" htmlFor="rack-code">{rackForm.kind === 'area' ? 'Nama area' : 'Nama rak'}</label><input id="rack-code" className="erp-input" autoFocus maxLength={50} placeholder={rackForm.kind === 'area' ? 'Pintu masuk' : 'Rak 02'} value={rackForm.code} onChange={e => setRackForm({ ...rackForm, code: e.target.value })} /></div>
            <div className="erp-field"><label className="erp-label" htmlFor="rack-zone">Zona</label><input id="rack-zone" className="erp-input" maxLength={50} placeholder={rackForm.kind === 'area' ? 'Boleh kosong' : 'Zone A'} value={rackForm.zone} onChange={e => setRackForm({ ...rackForm, zone: e.target.value })} /></div>
          </div>
          {!rackForm.id && rackForm.kind === 'rack' && <>
            <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 12 }}>
              <div className="erp-field"><label className="erp-label" htmlFor="rack-levels">Jumlah tingkat</label><input id="rack-levels" className="erp-input" type="number" min={1} max={12} value={rackForm.levels} onChange={e => setRackForm({ ...rackForm, levels: e.target.value })} /></div>
              <div className="erp-field"><label className="erp-label" htmlFor="rack-slots">Kotak per tingkat</label><input id="rack-slots" className="erp-input" type="number" min={1} max={30} value={rackForm.slots} onChange={e => setRackForm({ ...rackForm, slots: e.target.value })} /></div>
              <div className="erp-field"><label className="erp-label" htmlFor="rack-prefix">Awalan kode kotak</label><input id="rack-prefix" className="erp-input" maxLength={40} placeholder="A-02" value={rackForm.prefix} onChange={e => setRackForm({ ...rackForm, prefix: e.target.value.toUpperCase() })} /></div>
              <div className="erp-field"><label className="erp-label" htmlFor="rack-weight">Batas berat per kotak (kg)</label><input id="rack-weight" className="erp-input" type="number" min={0} step="any" placeholder="Tanpa batas" value={rackForm.max_weight_kg} onChange={e => setRackForm({ ...rackForm, max_weight_kg: e.target.value })} /></div>
            </div>
            <div style={note}>{Number(rackForm.levels) > 0 && Number(rackForm.slots) > 0 ? `${Number(rackForm.levels) * Number(rackForm.slots)} kotak dibuat, mulai dari ${(rackForm.prefix.trim() || rackForm.code.trim() || 'A-02').toUpperCase()}-1-01. Tingkat 1 paling bawah.` : 'Rak dibuat tanpa kotak.'}</div>
          </>}
          <div className="erp-field"><label className="erp-label" htmlFor="rack-desc">Keterangan</label><input id="rack-desc" className="erp-input" value={rackForm.description} onChange={e => setRackForm({ ...rackForm, description: e.target.value })} /></div>
        </Drawer>
      )}

      {binForm && <BinDrawer warehouseId={warehouseId} racks={racks} bin={binForm.bin} start={binForm.start} canDelete={master.canDelete} onClose={() => setBinForm(null)} onError={fail} onSaved={msg => { setBinForm(null); notify(msg); load(); }} />}

      {trail && (
        <Drawer title={`Riwayat ${trail.title}`} width={760} onClose={() => setTrail(null)}>
          {!trail.rows.length ? <div style={note}>Belum ada barang yang masuk atau keluar dari rak ini.</div> : (
            <div style={{ overflowX: 'auto' }}><table className="erp-table erp-table-compact">
              <thead><tr><th>Waktu</th><th>Barang</th><th style={num}>Jumlah</th><th>Dari</th><th>Ke</th><th>Sebab</th><th>Oleh</th></tr></thead>
              <tbody>{trail.rows.map(t => (
                <tr key={t.id}>
                  <td style={{ whiteSpace: 'nowrap' }}>{t.created_at ? new Date(t.created_at).toLocaleString('id-ID', { dateStyle: 'short', timeStyle: 'short' }) : '-'}</td>
                  <td>{t.product_name}</td><td style={num}>{fmtQty(t.qty)}</td>
                  <td>{t.from_code || (t.reason === 'move' ? 'Belum ditempatkan' : '-')}</td><td>{t.to_code || (t.reason === 'move' ? 'Belum ditempatkan' : '-')}</td>
                  <td>{t.reason === 'move' ? 'Pindah rak' : t.reason === 'opname' ? 'Stok opname' : MOVEMENTS[t.reason]?.[1] || t.reason}{t.reference_no && <div style={{ fontSize: 11, color: 'var(--text-faint)' }}>{t.reference_no}</div>}</td>
                  <td>{t.user_name || '-'}</td>
                </tr>
              ))}</tbody>
            </table></div>
          )}
        </Drawer>
      )}
    </div>
  );
}

export default function WarehouseMapPage() {
  return <Suspense fallback={<LoadingOverlay loading text="Memuat denah gudang..." />}><MapView /></Suspense>;
}

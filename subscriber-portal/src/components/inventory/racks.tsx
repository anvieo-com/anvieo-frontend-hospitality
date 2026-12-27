'use client';

import React, { useEffect, useMemo, useState } from 'react';
import { Loader2, Save, Trash2 } from 'lucide-react';
import { api } from '@/lib/api';
import { Select2 } from '@/components/Select2';
import { Drawer, fmtQty } from '@/components/inventory/shared';

/** Rak dan kotak gudang: tipe data, pilihan kotak, formulir kotak, dan daftar ambil. */

export interface BinItem { product_id: string; name: string; sku?: string | null; uom?: string | null; qty: number }
export interface Bin {
  id: string; rack_id: string | null; code: string; level: number; slot: number; max_weight_kg: number | null; weight_kg: number | null;
  description?: string | null; is_active: boolean; items: BinItem[];
}
export interface Rack {
  id: string; kind: 'rack' | 'area'; zone: string; code: string; description?: string | null;
  x: number; y: number; width: number; height: number; bins: Bin[];
}
export interface WarehouseMap { warehouse: { id: string; code: string; name: string }; racks: Rack[]; unplaced: BinItem[] }

export type BinState = 'empty' | 'filled' | 'over' | 'off';
export const BIN_STATES: Record<BinState, { label: string; background: string; color: string; border: string }> = {
  empty: { label: 'Kosong', background: 'transparent', color: 'var(--text-sub)', border: '1px solid var(--border-strong)' },
  filled: { label: 'Terisi', background: '#16a34a', color: '#ffffff', border: '1px solid #15803d' },
  over: { label: 'Melebihi batas berat', background: '#dc2626', color: '#ffffff', border: '1px solid #b91c1c' },
  off: { label: 'Nonaktif', background: 'transparent', color: 'var(--text-faint)', border: '1px dashed var(--border-strong)' },
};
export const binState = (b: Bin): BinState => {
  if (b.max_weight_kg !== null && b.weight_kg !== null && b.weight_kg > b.max_weight_kg) return 'over';
  if (b.items.length) return 'filled';
  return b.is_active ? 'empty' : 'off';
};

export const rackName = (r: Pick<Rack, 'zone' | 'code'>) => [r.zone, r.code].filter(Boolean).join(' · ');

interface BinOption { id: string; code: string; zone?: string | null; rack?: string | null; is_active: boolean }

/** Kotak aktif di satu gudang, untuk pilihan di formulir. */
export function useBins(warehouseId: string) {
  const [loaded, setLoaded] = useState<{ id: string; bins: BinOption[] }>({ id: '', bins: [] });
  useEffect(() => {
    if (!warehouseId) return;
    let live = true;
    api.get(`/inventory/warehouses/${warehouseId}/bins`)
      .then((res: { data?: BinOption[] }) => { if (live) setLoaded({ id: warehouseId, bins: (res?.data || []).filter(b => b.is_active) }); })
      .catch(() => { if (live) setLoaded({ id: warehouseId, bins: [] }); });
    return () => { live = false; };
  }, [warehouseId]);
  return useMemo(() => (loaded.id === warehouseId ? loaded.bins : []), [loaded, warehouseId]);
}

export function BinSelect({ bins, value, onChange, placeholder = 'Belum ditempatkan', disabled }: {
  bins: BinOption[]; value: string; onChange: (id: string) => void; placeholder?: string; disabled?: boolean;
}) {
  const options = useMemo(() => bins.map(b => ({ value: b.id, label: b.code, subLabel: [b.zone, b.rack].filter(Boolean).join(' · ') })), [bins]);
  return <Select2 value={value} onChange={onChange} options={options} placeholder={placeholder} searchPlaceholder="Cari kotak atau rak..." allowClear disabled={disabled} minWidth={220} />;
}

/** Letak pengambilan tiap barang, dibaca dari server dengan urutan yang sama seperti pemotongan stoknya. */
export function usePickList(url: string | null) {
  const [loaded, setLoaded] = useState<{ url: string; places: Record<string, string> } | null>(null);
  useEffect(() => {
    if (!url) return;
    let live = true;
    api.get(url).then((res: { data?: { product_id: string; from: { bin_code: string | null; qty: number }[] }[] }) => {
      if (!live) return;
      const rows = res?.data || [];
      // Gudang tanpa rak tidak perlu daftar ambil.
      const used = rows.some(r => r.from.some(f => f.bin_code));
      setLoaded({ url, places: used ? Object.fromEntries(rows.map(r => [r.product_id, r.from.map(f => `${f.bin_code || 'belum ditempatkan'} (${fmtQty(f.qty)})`).join(', ') || 'stok kosong'])) : {} });
    }).catch(() => { if (live) setLoaded(null); });
    return () => { live = false; };
  }, [url]);
  return url && loaded?.url === url && Object.keys(loaded.places).length ? loaded.places : null;
}

type BinForm = { rack_id: string; code: string; level: string; slot: string; max_weight_kg: string; description: string; is_active: boolean };

/** Tambah atau ubah satu kotak. `bin` kosong = kotak baru, dengan rak dan tempat awal dari `start`. */
export function BinDrawer({ warehouseId, racks, bin, start, canDelete, onClose, onSaved, onError }: {
  warehouseId: string; racks: Rack[]; bin?: Bin; start?: { rack_id?: string; level?: number; slot?: number }; canDelete?: boolean;
  onClose: () => void; onSaved: (message: string) => void; onError: (e: unknown, fallback: string) => void;
}) {
  const [busy, setBusy] = useState(false);
  const [form, setForm] = useState<BinForm>(() => ({
    rack_id: bin?.rack_id || start?.rack_id || '', code: bin?.code || '', level: String(bin?.level ?? start?.level ?? 1), slot: String(bin?.slot ?? start?.slot ?? ''),
    max_weight_kg: bin?.max_weight_kg ? String(bin.max_weight_kg) : '', description: bin?.description || '', is_active: bin?.is_active ?? true,
  }));
  const set = (patch: Partial<BinForm>) => setForm(f => ({ ...f, ...patch }));
  const url = `/inventory/warehouses/${warehouseId}/bins`;
  const run = async (work: () => Promise<unknown>, done: string, fallback: string) => {
    setBusy(true);
    try { await work(); onSaved(done); } catch (e) { onError(e, fallback); } finally { setBusy(false); }
  };
  const save = () => {
    const body = {
      bin_code: form.code.trim() || null, level: Number(form.level) || 1, slot: form.slot ? Number(form.slot) : null,
      max_weight_kg: form.max_weight_kg ? Number(form.max_weight_kg) : null, description: form.description.trim() || null, is_active: form.is_active,
    };
    run(() => (bin ? api.put(`${url}/${bin.id}`, body) : api.post(url, { ...body, rack_id: form.rack_id })), 'Kotak disimpan', 'Gagal menyimpan kotak');
  };
  const options = racks.filter(r => r.kind === 'rack').map(r => ({ value: r.id, label: rackName(r) }));
  return (
    <Drawer title={bin ? `Ubah kotak ${bin.code}` : 'Tambah kotak'} width={480} onClose={onClose} footer={<>
      {bin && canDelete && <button className="erp-btn erp-btn-secondary" disabled={busy} onClick={() => confirm(`Hapus kotak ${bin.code}?`) && run(() => api.delete(`${url}/${bin.id}`), 'Kotak dihapus', 'Gagal menghapus kotak')}><Trash2 size={14} /> Hapus</button>}
      <button className="erp-btn erp-btn-secondary" onClick={onClose}>Batal</button>
      <button className="erp-btn erp-btn-primary" disabled={busy || !form.rack_id || (!!bin && !form.code.trim())} onClick={save}>{busy ? <Loader2 size={14} className="erp-spin" /> : <Save size={14} />} Simpan</button>
    </>}>
      <div className="erp-field"><label className="erp-label">Rak</label><Select2 value={form.rack_id} onChange={v => set({ rack_id: v })} options={options} placeholder="Pilih rak" disabled={!!bin} /></div>
      <div className="erp-field"><label className="erp-label" htmlFor="bin-code">Kode kotak</label><input id="bin-code" className="erp-input" value={form.code} placeholder={bin ? '' : 'Kosongkan untuk kode otomatis'} onChange={e => set({ code: e.target.value.toUpperCase() })} /></div>
      <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 12 }}>
        <div className="erp-field"><label className="erp-label" htmlFor="bin-level">Tingkat (1 = paling bawah)</label><input id="bin-level" className="erp-input" type="number" min={1} max={20} value={form.level} onChange={e => set({ level: e.target.value })} /></div>
        <div className="erp-field"><label className="erp-label" htmlFor="bin-slot">Nomor dari kiri</label><input id="bin-slot" className="erp-input" type="number" min={1} max={60} value={form.slot} placeholder="Otomatis" onChange={e => set({ slot: e.target.value })} /></div>
      </div>
      <div className="erp-field"><label className="erp-label" htmlFor="bin-weight">Batas berat (kg)</label><input id="bin-weight" className="erp-input" type="number" min={0} step="any" value={form.max_weight_kg} placeholder="Tanpa batas" onChange={e => set({ max_weight_kg: e.target.value })} /></div>
      <div className="erp-field"><label className="erp-label" htmlFor="bin-desc">Keterangan</label><input id="bin-desc" className="erp-input" value={form.description} onChange={e => set({ description: e.target.value })} /></div>
      <label style={{ display: 'flex', alignItems: 'center', gap: 8, fontSize: 12.5, cursor: 'pointer' }}><input type="checkbox" checked={form.is_active} onChange={e => set({ is_active: e.target.checked })} /> Kotak bisa dipakai</label>
    </Drawer>
  );
}

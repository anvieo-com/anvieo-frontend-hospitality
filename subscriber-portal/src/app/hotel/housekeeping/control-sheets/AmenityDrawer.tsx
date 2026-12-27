'use client';

import React, { useCallback, useEffect, useState } from 'react';
import { ListPlus, Pencil, Plus, Save, Trash2 } from 'lucide-react';
import { api, apiErrorMessage } from '@/lib/api';
import LoadingOverlay from '@/components/LoadingOverlay';
import { Select2 } from '@/components/Select2';
import Drawer, { Notice } from './Drawer';
import { qtyText, rupiah, type AmenityItem } from './types';

type Form = Pick<AmenityItem, 'name' | 'unit' | 'kind' | 'product_id' | 'units_per_stock' | 'sort_order' | 'is_active'> & { id: string; group_name: string; code: string };
interface StockItem { id: string; name: string; sku?: string; uom?: string; qty_on_hand: number }
const EMPTY: Form = { id: '', name: '', unit: 'pcs', kind: 'CONSUMABLE', group_name: '', code: '', product_id: null, units_per_stock: 1, sort_order: 0, is_active: true };

/** Daftar sabun, sikat gigi, handuk, dan lainnya yang bisa dipilih di control sheet. */
export default function AmenityDrawer({ items, can, ask, onClose, onChanged }: {
  items: AmenityItem[]; can: { create: boolean; update: boolean; delete: boolean }; ask: (title: string, message: string, label: string) => Promise<boolean>;
  onClose: () => void; onChanged: (message: string) => void;
}) {
  const [form, setForm] = useState<Form | null>(null);
  const [stock, setStock] = useState<StockItem[]>([]);
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);
  useEffect(() => {
    let live = true;
    api.get<{ items: StockItem[] }>('/hotel/housekeeping/stock-items').then(r => { if (live) setStock(r.items); })
      .catch(e => { if (live) setError(apiErrorMessage(e, 'Gagal memuat barang gudang.')); });
    return () => { live = false; };
  }, []);
  const run = async (action: () => Promise<string>) => {
    setBusy(true); setError('');
    try { onChanged(await action()); return true; } catch (e) { setError(apiErrorMessage(e, 'Perubahan gagal disimpan.')); return false; } finally { setBusy(false); }
  };
  const close = useCallback(() => onClose(), [onClose]);
  const patch = (change: Partial<Form>) => setForm(f => (f ? { ...f, ...change } : f));
  const save = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!form) return;
    const { id, ...body } = form;
    if (await run(async () => {
      if (id) await api.put(`/hotel/housekeeping/amenity-items/${id}`, body); else await api.post('/hotel/housekeeping/amenity-items', body);
      return `${form.name} disimpan.`;
    })) setForm(null);
  };
  const remove = async (item: AmenityItem) => {
    if (await ask('Hapus amenities', `Hapus ${item.name} dari daftar? Tindakan ini tidak dapat dibatalkan.`, 'Hapus'))
      await run(async () => { await api.delete(`/hotel/housekeeping/amenity-items/${item.id}`); return `${item.name} dihapus.`; });
  };
  const uom = stock.find(p => p.id === form?.product_id)?.uom || 'satuan gudang';

  return (
    <Drawer title="Daftar Amenities & Linen" sub="Pilihan barang di control sheet, beserta tautannya ke gudang" size="erp-drawer-70" onClose={close}
      footer={!form && can.create ? <>
        <button type="button" className="erp-btn erp-btn-secondary" disabled={busy} title="Tambahkan kolom formulir dasar dan barang dari standar tipe kamar yang belum ada"
          onClick={() => run(async () => { const r = await api.post<{ added: number }>('/hotel/housekeeping/amenity-items/import'); return r.added ? `${r.added} barang ditambahkan. Tautkan amenities habis pakai ke barang gudang.` : 'Semua barang dasar sudah ada di daftar.'; })}><ListPlus size={14} /> Isi daftar dasar</button>
        <button type="button" className="erp-btn erp-btn-primary" onClick={() => setForm(EMPTY)}><Plus size={14} /> Tambah Barang</button>
      </> : undefined}>
      {busy && <LoadingOverlay />}
      <div style={{ display: 'flex', flexDirection: 'column', gap: 14 }}>
        {error && <Notice tone="error">{error}</Notice>}
        {form && (
          <form onSubmit={save} style={{ border: '1px solid var(--border)', borderRadius: 8, padding: 16, display: 'flex', flexDirection: 'column', gap: 12 }}>
            <b>{form.id ? `Ubah ${form.name}` : 'Barang baru'}</b>
            <div className="erp-form-row" style={{ gap: 12 }}>
              <label className="erp-field"><span className="erp-label">Nama *</span><input className="erp-input" required maxLength={150} autoFocus value={form.name} onChange={e => patch({ name: e.target.value })} /></label>
              <label className="erp-field"><span className="erp-label">Satuan pakai *</span><input className="erp-input" required maxLength={30} value={form.unit} onChange={e => patch({ unit: e.target.value })} /></label>
              <label className="erp-field"><span className="erp-label">Jenis</span>
                <select className="erp-select" value={form.kind} onChange={e => patch({ kind: e.target.value as Form['kind'] })}>
                  <option value="CONSUMABLE">Habis pakai: potong stok, masuk biaya</option><option value="LINEN">Linen: dicatat saja, dicuci dan dipakai lagi</option>
                </select></label>
            </div>
            <div className="erp-form-row" style={{ gap: 12 }}>
              <div className="erp-field"><span className="erp-label">Barang gudang</span>
                <Select2 value={form.product_id || ''} allowClear onChange={v => patch({ product_id: v || null })} placeholder="Belum ditautkan" searchPlaceholder="Cari barang gudang..."
                  options={stock.map(p => ({ value: p.id, label: p.name, subLabel: `${p.sku || ''} · stok HK ${qtyText(p.qty_on_hand)} ${p.uom || ''}` }))} /></div>
              {form.product_id && <label className="erp-field"><span className="erp-label">Isi 1 {uom} (dalam {form.unit || 'satuan pakai'})</span>
                <input type="number" min={0.0001} step="any" required className="erp-input" value={form.units_per_stock || ''} onChange={e => patch({ units_per_stock: Number(e.target.value) })} /></label>}
            </div>
            <div className="erp-form-row" style={{ gap: 12 }}>
              <label className="erp-field"><span className="erp-label">Judul kolom cetak</span><input className="erp-input" maxLength={50} placeholder="Misalnya Bed Sheet" value={form.group_name} onChange={e => patch({ group_name: e.target.value })} /></label>
              <label className="erp-field"><span className="erp-label">Kode kolom cetak</span><input className="erp-input" maxLength={20} placeholder="Misalnya K" value={form.code} onChange={e => patch({ code: e.target.value })} /><span className="erp-field-desc">Kosong: ditulis di kolom Amenities.</span></label>
              <label className="erp-field"><span className="erp-label">Urutan</span><input type="number" min={0} max={9999} className="erp-input" value={form.sort_order} onChange={e => patch({ sort_order: Math.trunc(Number(e.target.value)) || 0 })} /></label>
            </div>
            <label style={{ display: 'flex', alignItems: 'center', gap: 8, fontSize: 13 }}><input type="checkbox" checked={form.is_active} onChange={e => patch({ is_active: e.target.checked })} /> Aktif, bisa dipilih di control sheet</label>
            <div style={{ display: 'flex', justifyContent: 'flex-end', gap: 8 }}>
              <button type="button" className="erp-btn erp-btn-secondary" onClick={() => setForm(null)}>Batal</button>
              <button type="submit" className="erp-btn erp-btn-primary" disabled={busy}><Save size={14} /> Simpan</button>
            </div>
          </form>
        )}
        <div style={{ overflowX: 'auto', border: '1px solid var(--border)', borderRadius: 8 }}>
          <table className="erp-table erp-table-compact">
            <thead><tr><th>Barang</th><th>Jenis</th><th>Kolom cetak</th><th>Barang gudang</th><th style={{ textAlign: 'right' }}>Stok HK</th><th style={{ textAlign: 'right' }}>Biaya / satuan</th><th /></tr></thead>
            <tbody>
              {!items.length && <tr><td colSpan={7} style={{ textAlign: 'center', padding: 32, color: 'var(--text-faint)' }}>Belum ada barang. Klik Isi daftar dasar untuk memulai dari kolom formulir standar.</td></tr>}
              {items.map(i => (
                <tr key={i.id} style={{ opacity: i.is_active ? 1 : 0.55 }}>
                  <td><b>{i.name}</b><div style={{ fontSize: 11, color: 'var(--text-faint)' }}>{i.unit}{i.is_active ? '' : ' · nonaktif'}</div></td>
                  <td>{i.kind === 'LINEN' ? 'Linen' : 'Habis pakai'}</td>
                  <td>{i.code ? [i.group_name, i.code].filter(Boolean).join(' · ') : '-'}</td>
                  <td>{i.product_name ? <>{i.product_name}<div style={{ fontSize: 11, color: 'var(--text-faint)' }}>1 {i.product_uom || 'satuan'} = {qtyText(i.units_per_stock)} {i.unit}</div></> : <span style={{ color: i.kind === 'LINEN' ? 'var(--text-faint)' : '#b45309' }}>Belum ditautkan</span>}</td>
                  <td style={{ textAlign: 'right' }}>{i.stock === null ? '-' : qtyText(i.stock)}</td>
                  <td style={{ textAlign: 'right' }}>{i.unit_cost ? rupiah(i.unit_cost) : '-'}</td>
                  <td><div style={{ display: 'flex', gap: 4, justifyContent: 'flex-end' }}>
                    {can.update && <button type="button" className="erp-btn-icon" aria-label={`Ubah ${i.name}`} onClick={() => { setError(''); setForm({ ...i, group_name: i.group_name || '', code: i.code || '' }); }}><Pencil size={14} /></button>}
                    {can.delete && <button type="button" className="erp-btn-icon" aria-label={`Hapus ${i.name}`} onClick={() => remove(i)}><Trash2 size={14} color="#dc2626" /></button>}
                  </div></td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </Drawer>
  );
}

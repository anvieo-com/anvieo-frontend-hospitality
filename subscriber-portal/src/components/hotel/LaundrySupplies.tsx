'use client';

import React, { useEffect, useState } from 'react';
import { Plus, X } from 'lucide-react';
import { api, apiErrorMessage } from '@/lib/api';
import { Select2 } from '@/components/Select2';

/** Takaran bahan laundry dari gudang, dipakai di master jasa dan kemasan. */

export interface LaundrySupply {
  product_id: string;
  item: string;
  qty: number;
  unit: string;
  basis: 'KG' | 'PIECE' | 'ORDER';
  units_per_stock: number;
}

interface StockItem { id: string; name: string; sku?: string; uom?: string; qty_on_hand: number }

const BASIS: [LaundrySupply['basis'], string][] = [['KG', 'per kg cucian'], ['PIECE', 'per potong'], ['ORDER', 'per pesanan']];
const LITER = /^(l|ltr|liter|litre)$/i;
const KILO = /^(kg|kilo|kilogram)$/i;

export const supplyText = (s: LaundrySupply) => `${s.item} ${s.qty.toLocaleString('id-ID')} ${s.unit} ${BASIS.find(([k]) => k === s.basis)?.[1] || ''}`;

/** Pesan kesalahan bila ada baris yang belum lengkap. */
export const supplyError = (rows: LaundrySupply[]) =>
  rows.some(r => !r.product_id || !(r.qty > 0) || !(r.units_per_stock > 0)) ? 'Lengkapi takaran bahan: pilih barang gudang, lalu isi jumlah dan isi per satuan lebih dari nol.' : '';

/** Tambahan pesan setelah cucian selesai, bila ada bahan yang belum terpotong dari stok. */
export const supplyNotice = (res?: { stock_pending?: { item: string; reason: string }[] }) => {
  const rows = res?.stock_pending || [];
  if (!rows.length) return '';
  return ` Bahan belum terpotong: ${rows.slice(0, 3).map(r => `${r.item} (${r.reason})`).join('; ')}${rows.length > 3 ? `; dan ${rows.length - 3} lainnya` : ''}.`;
};

export function LaundrySupplies({ rows, onChange, defaultBasis }: { rows: LaundrySupply[]; onChange: (rows: LaundrySupply[]) => void; defaultBasis: LaundrySupply['basis'] }) {
  const [stock, setStock] = useState<{ connected: boolean; items: StockItem[] }>({ connected: true, items: [] });
  const [error, setError] = useState('');
  useEffect(() => {
    let live = true;
    api.get('/hotel/laundry/stock-items')
      .then((res: { connected: boolean; items: StockItem[] }) => { if (live) setStock(res); })
      .catch((e: unknown) => { if (live) setError(apiErrorMessage(e, 'Gagal memuat barang gudang')); });
    return () => { live = false; };
  }, []);
  const patch = (index: number, change: Partial<LaundrySupply>) => onChange(rows.map((row, i) => (i === index ? { ...row, ...change } : row)));
  const pick = (index: number, id: string) => {
    const product = stock.items.find(p => p.id === id);
    const uom = product?.uom || '';
    const measured = LITER.test(uom) ? { unit: 'ml', units_per_stock: 1000 } : KILO.test(uom) ? { unit: 'gr', units_per_stock: 1000 } : { unit: uom || 'pcs', units_per_stock: 1 };
    patch(index, product ? { product_id: product.id, item: product.name, ...measured } : { product_id: '', item: '' });
  };
  const options = stock.items.map(p => ({ value: p.id, label: p.name, subLabel: [p.sku, `stok ${p.qty_on_hand.toLocaleString('id-ID')} ${p.uom || ''}`].filter(Boolean).join(' · ') }));

  return (
    <section style={{ marginTop: 16, paddingTop: 14, borderTop: '1px solid var(--border)', display: 'flex', flexDirection: 'column', gap: 10 }}>
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 10 }}>
        <div>
          <div style={{ fontWeight: 700, fontSize: 13 }}>Bahan dari gudang</div>
          <div style={{ fontSize: 11.5, color: 'var(--text-sub)' }}>
            {stock.connected ? 'Dipotong dari gudang laundry saat cucian selesai.' : 'Gudang laundry belum dipilih, jadi stok belum terpotong. Pilih di Inventory → Pemakaian Outlet.'}
          </div>
        </div>
        <button type="button" className="erp-btn erp-btn-secondary erp-btn-sm" style={{ whiteSpace: 'nowrap', flexShrink: 0 }}
          onClick={() => onChange([...rows, { product_id: '', item: '', qty: 0, unit: 'ml', basis: defaultBasis, units_per_stock: 1 }])}>
          <Plus size={13} /> Tambah bahan
        </button>
      </div>
      {error && <div role="alert" style={{ fontSize: 12, color: 'var(--danger, #b91c1c)' }}>{error}</div>}
      {!rows.length && <div style={{ fontSize: 12, color: 'var(--text-faint)' }}>Belum ada bahan.</div>}
      {rows.map((row, i) => {
        const uom = stock.items.find(p => p.id === row.product_id)?.uom || 'satuan gudang';
        return (
          <div key={i} style={{ display: 'flex', flexDirection: 'column', gap: 6, paddingBottom: 10, borderBottom: '1px solid var(--border)' }}>
            <div style={{ display: 'flex', gap: 6, alignItems: 'center' }}>
              <div style={{ flex: 1, minWidth: 0 }}>
                <Select2 value={row.product_id} onChange={v => pick(i, v)} options={options} placeholder={row.item || 'Pilih barang gudang'} searchPlaceholder="Cari barang gudang..." minWidth={320} />
              </div>
              <button type="button" className="erp-btn-icon" aria-label={`Hapus bahan ${row.item || i + 1}`} onClick={() => onChange(rows.filter((_, n) => n !== i))}><X size={14} /></button>
            </div>
            <div style={{ display: 'flex', gap: 6, alignItems: 'center', flexWrap: 'wrap', fontSize: 12 }}>
              <input className="erp-input" type="number" min={0} step="any" aria-label={`Jumlah bahan ${i + 1}`} style={{ width: 80, textAlign: 'right' }} value={row.qty || ''} onChange={e => patch(i, { qty: Number(e.target.value) })} />
              <input className="erp-input" aria-label={`Satuan pakai ${i + 1}`} style={{ width: 64 }} value={row.unit} onChange={e => patch(i, { unit: e.target.value })} />
              <select className="erp-select" aria-label={`Dihitung per ${i + 1}`} style={{ width: 136 }} value={row.basis} onChange={e => patch(i, { basis: e.target.value as LaundrySupply['basis'] })}>
                {BASIS.map(([k, label]) => <option key={k} value={k}>{label}</option>)}
              </select>
              {row.product_id && <>
                <span>1 {uom} =</span>
                <input className="erp-input" type="number" min={0} step="any" aria-label={`Isi per satuan gudang ${i + 1}`} style={{ width: 80, textAlign: 'right' }} value={row.units_per_stock || ''} onChange={e => patch(i, { units_per_stock: Number(e.target.value) })} />
                <span>{row.unit}</span>
              </>}
            </div>
          </div>
        );
      })}
      {rows.some(r => r.basis === 'KG') && <div style={{ fontSize: 11.5, color: 'var(--text-sub)' }}>Takaran per kg memakai berat per potong di Master Barang Laundry.</div>}
    </section>
  );
}

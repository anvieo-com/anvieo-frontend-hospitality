'use client';

import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { AlertCircle, CheckCircle, ChevronLeft, ChevronRight, X } from 'lucide-react';
import { api, apiErrorMessage } from '@/lib/api';
import { Select2 } from '@/components/Select2';

/** Alat bersama layar inventory: pilihan barang dan gudang, format angka, lencana, dan halaman. */

export interface StockProduct { id: string; name: string; sku?: string | null; uom?: string | null; cost: number; qty_on_hand: number | null }
export interface StockWarehouse { id: string; name: string; code: string; type: string; branch_id: string | null; is_system: boolean }

export const fmtQty = (n: number | string | null | undefined) =>
  new Intl.NumberFormat('id-ID', { maximumFractionDigits: 4 }).format(Number(n || 0));
export const fmtRp = (n: number | string | null | undefined) =>
  new Intl.NumberFormat('id-ID', { style: 'currency', currency: 'IDR', minimumFractionDigits: 0, maximumFractionDigits: 0 }).format(Number(n || 0));
export const fmtDate = (d?: string | null) => {
  if (!d) return '-';
  const parsed = new Date(`${d.slice(0, 10)}T00:00:00`);
  return Number.isNaN(parsed.getTime()) ? d : parsed.toLocaleDateString('id-ID', { day: '2-digit', month: 'short', year: 'numeric' });
};
export const today = () => {
  const d = new Date();
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
};

type Tone = 'green' | 'amber' | 'red' | 'blue' | 'grey' | 'violet';
const TONES: Record<Tone, [string, string]> = {
  green: ['#dcfce7', '#15803d'], amber: ['#fef3c7', '#b45309'], red: ['#fee2e2', '#b91c1c'],
  blue: ['#dbeafe', '#1d4ed8'], grey: ['#f1f5f9', '#475569'], violet: ['#ede9fe', '#6d28d9'],
};
export const Badge = ({ tone, children }: { tone: Tone; children: React.ReactNode }) => (
  <span style={{ padding: '2px 8px', borderRadius: 10, fontSize: 10, fontWeight: 700, whiteSpace: 'nowrap', background: TONES[tone][0], color: TONES[tone][1] }}>{children}</span>
);

export const STOCK_STATUS: Record<string, [Tone, string]> = {
  normal: ['green', 'Aman'], low: ['amber', 'Menipis'], out_of_stock: ['red', 'Habis'],
};
export const MOVEMENTS: Record<string, [Tone, string]> = {
  opening_balance: ['grey', 'Saldo awal'], purchase: ['green', 'Penerimaan'], purchase_receipt: ['green', 'Penerimaan'],
  adjustment_increase: ['amber', 'Penyesuaian +'], adjustment_decrease: ['amber', 'Penyesuaian −'],
  transfer_in: ['blue', 'Transfer masuk'], transfer_out: ['blue', 'Transfer keluar'],
  outlet_usage: ['red', 'Dipakai outlet'], usage_return: ['violet', 'Pemakaian dibatalkan'],
  issue: ['red', 'Dikeluarkan'], department_issue: ['red', 'Dikeluarkan ke bagian'],
  pos_sale: ['red', 'Terjual (POS)'], pos_return: ['violet', 'Retur POS'], sale: ['red', 'Terjual'],
  return_in: ['violet', 'Retur masuk'], return_out: ['violet', 'Retur ke pemasok'],
  return_from_customer: ['violet', 'Retur pelanggan'], rental_return: ['violet', 'Kembali dari sewa'],
};
export const StatusBadge = ({ map, value }: { map: Record<string, [Tone, string]>; value: string }) => {
  const [tone, label] = map[value] || (['grey', value || '-'] as [Tone, string]);
  return <Badge tone={tone}>{label}</Badge>;
};

export function useToast() {
  const [toast, setToast] = useState<{ msg: string; ok: boolean } | null>(null);
  const timer = useRef<ReturnType<typeof setTimeout> | null>(null);
  const notify = useCallback((msg: string, ok = true) => {
    if (timer.current) clearTimeout(timer.current);
    setToast({ msg, ok });
    timer.current = setTimeout(() => setToast(null), ok ? 3500 : 7000);
  }, []);
  const fail = useCallback((e: unknown, fallback: string) => notify(apiErrorMessage(e, fallback), false), [notify]);
  const node = toast && (
    <div className={`erp-toast ${toast.ok ? 'success' : 'error'}`} role="status" style={{ position: 'fixed', top: 20, right: 20, zIndex: 40000 }}>
      {toast.ok ? <CheckCircle size={14} /> : <AlertCircle size={14} />} {toast.msg}
    </div>
  );
  return { notify, fail, node };
}

/** Daftar barang dan gudang. Bila gudang diisi, stok di gudang itu ikut dimuat. */
export function useStockOptions(warehouseId = '') {
  const [products, setProducts] = useState<StockProduct[]>([]);
  const [warehouses, setWarehouses] = useState<StockWarehouse[]>([]);
  const [error, setError] = useState('');
  useEffect(() => {
    let live = true;
    api.get(`/inventory/stock-card/options${warehouseId ? `?warehouse_id=${warehouseId}` : ''}`)
      .then((res: { data?: { products?: StockProduct[]; warehouses?: StockWarehouse[] } }) => {
        if (!live) return;
        setProducts(res?.data?.products || []);
        setWarehouses(res?.data?.warehouses || []);
        setError('');
      })
      .catch((e: unknown) => { if (live) setError(apiErrorMessage(e, 'Gagal memuat daftar barang dan gudang')); });
    return () => { live = false; };
  }, [warehouseId]);
  const byId = useMemo(() => new Map(products.map(p => [p.id, p])), [products]);
  return { products, warehouses, byId, error };
}

export function ProductSelect({ products, value, onChange, exclude, showStock, disabled, placeholder = 'Pilih barang' }: {
  products: StockProduct[]; value: string; onChange: (id: string) => void; exclude?: string[]; showStock?: boolean; disabled?: boolean; placeholder?: string;
}) {
  const options = useMemo(() => products.filter(p => p.id === value || !exclude?.includes(p.id)).map(p => ({
    value: p.id, label: p.name,
    subLabel: [p.sku, showStock && p.qty_on_hand !== null ? `stok ${fmtQty(p.qty_on_hand)} ${p.uom || ''}` : p.uom].filter(Boolean).join(' · '),
  })), [products, value, exclude, showStock]);
  return <Select2 value={value} onChange={onChange} options={options} placeholder={placeholder} searchPlaceholder="Cari nama atau SKU..." disabled={disabled} minWidth={320} />;
}

/** Gudang sistem (barang di perjalanan, minibar kamar) hanya tampil bila diminta, untuk laporan. */
export function WarehouseSelect({ warehouses, value, onChange, all, exclude, system, disabled }: {
  warehouses: StockWarehouse[]; value: string; onChange: (id: string) => void; all?: string; exclude?: string; system?: boolean | 'count'; disabled?: boolean;
}) {
  const options = warehouses.filter(w => (system || !w.is_system) && !(system === 'count' && w.type === 'In_Transit') && w.id !== exclude).map(w => ({ value: w.id, label: w.name, subLabel: w.code }));
  return <Select2 value={value} onChange={onChange} options={options} placeholder={all || 'Pilih gudang'} allowClear={!!all} disabled={disabled} minWidth={260} />;
}

export const Pager = ({ page, pages, total, onPage }: { page: number; pages: number; total?: number; onPage: (page: number) => void }) => (
  <div style={{ padding: '10px 16px', borderTop: '1px solid var(--border)', display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
    <span style={{ fontSize: 11, color: 'var(--text-faint)' }}>Halaman {page} dari {pages}{total !== undefined ? ` · ${fmtQty(total)} baris` : ''}</span>
    <div style={{ display: 'flex', gap: 4 }}>
      <button className="erp-btn-icon" aria-label="Halaman sebelumnya" disabled={page <= 1} onClick={() => onPage(page - 1)}><ChevronLeft size={14} /></button>
      <button className="erp-btn-icon" aria-label="Halaman berikutnya" disabled={page >= pages} onClick={() => onPage(page + 1)}><ChevronRight size={14} /></button>
    </div>
  </div>
);

export const EmptyRow = ({ span, children }: { span: number; children: React.ReactNode }) => (
  <tr><td colSpan={span} style={{ textAlign: 'center', padding: 40, color: 'var(--text-faint)', fontSize: 12 }}>{children}</td></tr>
);

/** Nama barang dengan SKU di bawahnya. */
export const ItemCell = ({ name, sku }: { name?: string | null; sku?: string | null }) => (
  <td>
    <div style={{ fontWeight: 600, fontSize: 12.5 }}>{name || '-'}</div>
    {sku && <div style={{ fontSize: 11, color: 'var(--text-faint)', fontFamily: 'monospace' }}>{sku}</div>}
  </td>
);

export const num: React.CSSProperties = { textAlign: 'right', fontVariantNumeric: 'tabular-nums', whiteSpace: 'nowrap' };

export const Drawer = ({ title, width = 720, onClose, footer, children }: {
  title: React.ReactNode; width?: number; onClose: () => void; footer?: React.ReactNode; children: React.ReactNode;
}) => (
  <div className="erp-drawer-overlay" onMouseDown={e => e.target === e.currentTarget && onClose()}>
    <div className={`erp-drawer ${width <= 480 ? 'erp-drawer-40' : width <= 780 ? 'erp-drawer-60' : 'erp-drawer-80'}`} role="dialog" aria-modal="true">
      <div className="erp-drawer-header">
        <span className="erp-drawer-title" style={{ fontSize: 16, fontWeight: 700 }}>{title}</span>
        <button className="erp-btn-icon" aria-label="Tutup" onClick={onClose}><X size={16} /></button>
      </div>
      <div className="erp-drawer-body" style={{ display: 'flex', flexDirection: 'column', gap: 14 }}>{children}</div>
      {footer && <div className="erp-drawer-footer">{footer}</div>}
    </div>
  </div>
);

export const Notice = ({ tone = 'amber', children }: { tone?: Tone; children: React.ReactNode }) => (
  <div style={{ padding: '10px 14px', borderRadius: 8, fontSize: 12, lineHeight: 1.5, background: TONES[tone][0], color: TONES[tone][1] }}>{children}</div>
);

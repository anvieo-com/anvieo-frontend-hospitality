'use client';

import React, { useCallback, useEffect, useState } from 'react';
import { CheckCircle, Eye, Loader2, Plus, Save, Search, Send, Trash2, X } from 'lucide-react';
import { api } from '@/lib/api';
import { usePerm } from '@/components/PermissionGate';
import LoadingOverlay from '@/components/LoadingOverlay';
import {
  Drawer, EmptyRow, ItemCell, Notice, Pager, ProductSelect, StatusBadge, WarehouseSelect, fmtDate, fmtQty, fmtRp, num, today,
  useStockOptions, useToast,
} from '@/components/inventory/shared';

const STATUS: React.ComponentProps<typeof StatusBadge>['map'] = {
  draft: ['grey', 'Draft'], approved: ['blue', 'Disetujui'], posted: ['green', 'Diposting'],
};
const REASONS: Record<string, string> = {
  damage: 'Rusak', expired: 'Kedaluwarsa', lost: 'Hilang', correction: 'Koreksi pencatatan', stock_opname: 'Stok opname', write_off: 'Penghapusan', other: 'Lainnya',
};

interface Adjustment { id: string; adjustment_number: string; adjustment_date: string; warehouse_name: string; reason: string; total_value: string; status: string }
interface Detail extends Adjustment {
  notes?: string;
  lines: { id: string; product_name: string; product_sku?: string; uom?: string; qty_system: string; qty_physical: string; unit_cost: string; total_value: string }[];
}
interface Form { adjustment_date: string; warehouse_id: string; reason: string; notes: string; lines: { product_id: string; qty: string }[] }

const blank = (): Form => ({ adjustment_date: today(), warehouse_id: '', reason: 'damage', notes: '', lines: [{ product_id: '', qty: '' }] });

export default function AdjustmentsPage() {
  const { canCreate, canApprove, canDelete } = usePerm('/inventory/adjustments');
  const { notify, fail, node } = useToast();
  const [items, setItems] = useState<Adjustment[]>([]);
  const [loading, setLoading] = useState(true);
  const [busy, setBusy] = useState(false);
  const [search, setSearch] = useState('');
  const [status, setStatus] = useState('');
  const [page, setPage] = useState(1);
  const [pages, setPages] = useState(1);
  const [form, setForm] = useState<Form | null>(null);
  const [detail, setDetail] = useState<Detail | null>(null);
  const { products, warehouses, byId } = useStockOptions(form?.warehouse_id);

  const load = useCallback(async () => {
    setLoading(true);
    try {
      const q = new URLSearchParams({ page: String(page), limit: '20' });
      if (status) q.set('status', status);
      if (search.trim()) q.set('search', search.trim());
      const res = await api.get(`/inventory/adjustments?${q}`);
      setItems(res.data || []);
      setPages(res.total_pages || 1);
    } catch (e) { fail(e, 'Gagal memuat penyesuaian'); } finally { setLoading(false); }
  }, [page, status, search, fail]);
  useEffect(() => { load(); }, [load]);

  const act = async (work: () => Promise<{ data?: { message?: string } } | unknown>, done: string, fallback: string) => {
    setBusy(true);
    try { await work(); setForm(null); setDetail(null); notify(done); load(); } catch (e) { fail(e, fallback); } finally { setBusy(false); }
  };

  const save = () => {
    if (!form) return;
    const lines = form.lines.filter(l => l.product_id && l.qty !== '' && Number(l.qty) >= 0);
    if (!form.warehouse_id) { notify('Pilih gudangnya.', false); return; }
    if (!lines.length) { notify('Isi minimal satu barang beserta jumlah yang sebenarnya.', false); return; }
    const change = lines.reduce((sum, l) => sum + (Number(l.qty) - (byId.get(l.product_id)?.qty_on_hand || 0)) * (byId.get(l.product_id)?.cost || 0), 0);
    act(() => api.post('/inventory/adjustments', {
      adjustment_date: form.adjustment_date, warehouse_id: form.warehouse_id, reason: form.reason, notes: form.notes,
      adjustment_type: change >= 0 ? 'increase' : 'decrease',
      lines: lines.map(l => ({ product_id: l.product_id, qty_physical: Number(l.qty), unit_cost: byId.get(l.product_id)?.cost || 0 })),
    }), 'Penyesuaian disimpan sebagai draft', 'Gagal menyimpan penyesuaian');
  };

  const open = async (id: string) => {
    try { setDetail((await api.get(`/inventory/adjustments/${id}`)).data); } catch (e) { fail(e, 'Gagal memuat rincian'); }
  };
  const setLine = (i: number, patch: Partial<Form['lines'][number]>) => form && setForm({ ...form, lines: form.lines.map((l, x) => (x === i ? { ...l, ...patch } : l)) });

  return (
    <div className="erp-page">
      <LoadingOverlay loading={loading} text="Memuat penyesuaian..." />
      {node}
      <div className="erp-topbar">
        <div>
          <div className="erp-topbar-title">Penyesuaian Stok</div>
          <div className="erp-topbar-sub">Catat barang rusak, hilang, atau salah hitung</div>
        </div>
        {canCreate && <button className="erp-btn erp-btn-primary" onClick={() => setForm(blank())}><Plus size={14} /> Buat Penyesuaian</button>}
      </div>

      <div className="erp-scroll">
        <div style={{ display: 'flex', gap: 10, marginBottom: 16, flexWrap: 'wrap' }}>
          <div style={{ flex: '1 1 240px', position: 'relative' }}>
            <Search size={14} style={{ position: 'absolute', left: 10, top: '50%', transform: 'translateY(-50%)', color: 'var(--text-faint)', pointerEvents: 'none' }} />
            <input className="erp-input" style={{ paddingLeft: 32, width: '100%' }} placeholder="Cari nomor penyesuaian..." value={search} onChange={e => { setSearch(e.target.value); setPage(1); }} />
          </div>
          <select className="erp-select" aria-label="Status" style={{ width: 160 }} value={status} onChange={e => { setStatus(e.target.value); setPage(1); }}>
            <option value="">Semua status</option>
            {Object.entries(STATUS).map(([k, [, label]]) => <option key={k} value={k}>{label}</option>)}
          </select>
        </div>
        <div className="erp-card" style={{ overflowX: 'auto' }}>
          <table className="erp-table">
            <thead><tr><th>Nomor</th><th>Tanggal</th><th>Gudang</th><th>Alasan</th><th style={num}>Nilai</th><th>Status</th><th style={{ width: 170 }}>Aksi</th></tr></thead>
            <tbody>
              {!items.length && !loading ? <EmptyRow span={7}>Belum ada penyesuaian stok.</EmptyRow> : items.map(i => {
                const st = i.status.toLowerCase();
                return (
                  <tr key={i.id}>
                    <td style={{ fontWeight: 600 }}>{i.adjustment_number}</td>
                    <td>{fmtDate(i.adjustment_date)}</td>
                    <td>{i.warehouse_name}</td>
                    <td>{REASONS[i.reason] || i.reason}</td>
                    <td style={num}>{fmtRp(i.total_value)}</td>
                    <td><StatusBadge map={STATUS} value={st} /></td>
                    <td>
                      <div style={{ display: 'flex', gap: 4 }}>
                        <button className="erp-btn-icon" title="Rincian" aria-label={`Rincian ${i.adjustment_number}`} onClick={() => open(i.id)}><Eye size={14} /></button>
                        {st === 'draft' && canApprove && <button className="erp-btn erp-btn-secondary erp-btn-sm" disabled={busy} onClick={() => confirm(`Setujui ${i.adjustment_number}?`) && act(() => api.post(`/inventory/adjustments/${i.id}/approve`), 'Penyesuaian disetujui', 'Gagal menyetujui')}><CheckCircle size={13} /> Setujui</button>}
                        {st === 'approved' && canApprove && <button className="erp-btn erp-btn-secondary erp-btn-sm" disabled={busy} onClick={() => confirm(`Posting ${i.adjustment_number}? Stok berubah dan selisihnya dijurnal.`) && act(() => api.post(`/inventory/adjustments/${i.id}/post`), 'Stok sudah disesuaikan', 'Gagal memposting')}><Send size={13} /> Posting</button>}
                        {st === 'draft' && canDelete && <button className="erp-btn-icon" title="Hapus" aria-label={`Hapus ${i.adjustment_number}`} onClick={() => confirm(`Hapus draft ${i.adjustment_number}?`) && act(() => api.delete(`/inventory/adjustments/${i.id}`), 'Penyesuaian dihapus', 'Gagal menghapus')}><Trash2 size={13} color="#dc2626" /></button>}
                      </div>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
          <Pager page={page} pages={pages} onPage={setPage} />
        </div>
      </div>

      {form && (
        <Drawer title="Buat Penyesuaian Stok" width={760} onClose={() => setForm(null)} footer={<>
          <button className="erp-btn erp-btn-secondary" onClick={() => setForm(null)}>Batal</button>
          <button className="erp-btn erp-btn-primary" onClick={save} disabled={busy}>{busy ? <Loader2 size={14} className="erp-spin" /> : <Save size={14} />} Simpan Draft</button>
        </>}>
          <div className="erp-form-row">
            <div className="erp-field"><label className="erp-label">Gudang</label><WarehouseSelect warehouses={warehouses} value={form.warehouse_id} onChange={v => setForm({ ...form, warehouse_id: v })} system="count" /></div>
            <div className="erp-field"><label className="erp-label" htmlFor="adj-reason">Alasan</label>
              <select id="adj-reason" className="erp-select" value={form.reason} onChange={e => setForm({ ...form, reason: e.target.value })}>
                {Object.entries(REASONS).filter(([k]) => k !== 'stock_opname').map(([k, label]) => <option key={k} value={k}>{label}</option>)}
              </select>
            </div>
            <div className="erp-field"><label className="erp-label" htmlFor="adj-date">Tanggal</label><input id="adj-date" className="erp-input" type="date" value={form.adjustment_date} onChange={e => setForm({ ...form, adjustment_date: e.target.value })} /></div>
          </div>
          <div style={{ overflowX: 'auto' }}>
            <table className="erp-table erp-table-compact">
              <thead><tr><th>Barang</th><th style={num}>Stok sistem</th><th style={{ ...num, width: 130 }}>Seharusnya</th><th style={num}>Selisih</th><th style={{ width: 40 }} /></tr></thead>
              <tbody>{form.lines.map((line, i) => {
                const product = byId.get(line.product_id);
                const diff = product && line.qty !== '' ? Number(line.qty) - (product.qty_on_hand || 0) : null;
                return (
                  <tr key={i}>
                    <td style={{ minWidth: 260 }}><ProductSelect products={products} value={line.product_id} disabled={!form.warehouse_id} placeholder={form.warehouse_id ? 'Pilih barang' : 'Pilih gudang dulu'} exclude={form.lines.map(l => l.product_id)} onChange={v => setLine(i, { product_id: v })} /></td>
                    <td style={num}>{product ? `${fmtQty(product.qty_on_hand)} ${product.uom || ''}` : '-'}</td>
                    <td style={num}><input className="erp-input" type="number" min={0} step="any" aria-label={`Jumlah seharusnya baris ${i + 1}`} style={{ width: 110, textAlign: 'right' }} value={line.qty} onChange={e => setLine(i, { qty: e.target.value })} /></td>
                    <td style={{ ...num, fontWeight: 700, color: !diff ? undefined : diff > 0 ? '#15803d' : '#b91c1c' }}>{diff === null ? '-' : `${diff > 0 ? '+' : ''}${fmtQty(diff)}`}</td>
                    <td><button className="erp-btn-icon" aria-label={`Hapus baris ${i + 1}`} disabled={form.lines.length === 1} onClick={() => setForm({ ...form, lines: form.lines.filter((_, x) => x !== i) })}><X size={14} /></button></td>
                  </tr>
                );
              })}</tbody>
            </table>
          </div>
          <div><button className="erp-btn erp-btn-secondary erp-btn-sm" onClick={() => setForm({ ...form, lines: [...form.lines, { product_id: '', qty: '' }] })}><Plus size={12} /> Tambah barang</button></div>
          <div className="erp-field"><label className="erp-label" htmlFor="adj-notes">Catatan</label><textarea id="adj-notes" className="erp-textarea" rows={2} value={form.notes} onChange={e => setForm({ ...form, notes: e.target.value })} /></div>
          <Notice tone="blue">Isi jumlah barang yang sebenarnya ada. Stok baru berubah setelah penyesuaian disetujui dan diposting.</Notice>
        </Drawer>
      )}

      {detail && (
        <Drawer title={detail.adjustment_number} width={720} onClose={() => setDetail(null)} footer={<button className="erp-btn erp-btn-secondary" onClick={() => setDetail(null)}>Tutup</button>}>
          <div style={{ display: 'flex', gap: 20, flexWrap: 'wrap', alignItems: 'center', fontSize: 12.5 }}>
            <StatusBadge map={STATUS} value={detail.status.toLowerCase()} />
            <span>{fmtDate(detail.adjustment_date)}</span><strong>{detail.warehouse_name}</strong><span>{REASONS[detail.reason] || detail.reason}</span>
          </div>
          {detail.notes && <div style={{ fontSize: 12.5 }}>{detail.notes}</div>}
          <table className="erp-table erp-table-compact">
            <thead><tr><th>Barang</th><th style={num}>Stok sistem</th><th style={num}>Seharusnya</th><th style={num}>Selisih</th><th style={num}>Nilai</th></tr></thead>
            <tbody>{detail.lines.map(l => {
              const diff = Number(l.qty_physical) - Number(l.qty_system);
              return (
                <tr key={l.id}>
                  <ItemCell name={l.product_name} sku={l.product_sku} />
                  <td style={num}>{fmtQty(l.qty_system)} {l.uom}</td><td style={num}>{fmtQty(l.qty_physical)}</td>
                  <td style={{ ...num, fontWeight: 700, color: diff >= 0 ? '#15803d' : '#b91c1c' }}>{diff > 0 ? '+' : ''}{fmtQty(diff)}</td>
                  <td style={num}>{fmtRp(l.total_value)}</td>
                </tr>
              );
            })}</tbody>
          </table>
        </Drawer>
      )}
    </div>
  );
}

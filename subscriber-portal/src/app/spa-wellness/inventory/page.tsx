'use client';

import React, { useCallback, useEffect, useMemo, useState } from 'react';
import { AlertTriangle, ClipboardCheck, Package, Plus, Save } from 'lucide-react';
import { dataApi as api } from '@/lib/dataApi';
import { SpaShell, useSpaOutlets } from '../components/SpaShell';
import {
  EmptyState,
  ErpField,
  FeedbackBanner,
  SearchFilterBar,
  SectionCard,
  SimpleModal,
  StatusBadge,
  btnPrimaryCls,
  btnSecondaryCls,
  inputCls,
  selectCls,
} from '../components/SpaPrimitives';
import { extractErrorMessage, formatIdr, shortId } from '../components/spaTypes';

interface InvItem { id: string; in_warehouse: boolean; sku: string; name: string; item_type: string; is_high_value: boolean; track_batch_expiry: boolean; unit_of_use: string; current_stock: number; weighted_avg_cost: number; tolerance_pct: number; }
interface BatchRow { id: string; item_id: string; batch_number: string; bottle_status: string; expiry_date?: string | null; remaining_qty: number; }
interface ShiftIssue { id: string; shift_date: string; item_id: string; issued_qty: number; returned_remaining_qty: number; unexplained_diff_qty: number; status: string; }

export default function SpaInventoryPage() {
  const { outlets, selectedOutletId, selectOutlet, refreshOutlets } = useSpaOutlets();
  const [items, setItems] = useState<InvItem[]>([]);
  const [batches, setBatches] = useState<BatchRow[]>([]);
  const [issues, setIssues] = useState<ShiftIssue[]>([]);
  const [alerts, setAlerts] = useState<{ h_7?: unknown[]; h_30?: unknown[]; expired?: unknown[] }>({});
  const [search, setSearch] = useState('');
  const [loading, setLoading] = useState(false);
  const [modal, setModal] = useState<'item' | 'issue' | 'batch' | null>(null);
  const [form, setForm] = useState({ sku: '', name: '', item_type: 'TREATMENT_MATERIAL', is_high_value: false, track_batch_expiry: true, unit_of_purchase: 'botol', unit_of_use: 'ml', conversion_factor: '100' });
  const [iForm, setIForm] = useState({ item_id: '', station_name: 'Station A', issued_qty: '50' });
  const [bForm, setBForm] = useState({ item_id: '', batch_number: '', expiry_date: '', qty: '' });
  const [error, setError] = useState<string | null>(null);
  const [success, setSuccess] = useState<string | null>(null);

  const loadData = useCallback(async () => {
    if (!selectedOutletId) return;
    setLoading(true);
    setError(null);
    try {
      const [it, bt, sh, al] = await Promise.all([
        api.get<InvItem[]>(`/spa-wellness/inventory/items?outlet_id=${selectedOutletId}`),
        api.get<BatchRow[]>(`/spa-wellness/inventory/batches?outlet_id=${selectedOutletId}`),
        api.get<ShiftIssue[]>(`/spa-wellness/inventory/shift-issues?outlet_id=${selectedOutletId}`),
        api.get<{ h_7?: unknown[]; h_30?: unknown[]; expired?: unknown[] }>(`/spa-wellness/inventory/expiry-alerts/${selectedOutletId}`),
      ]);
      setItems(it || []);
      setBatches(bt || []);
      setIssues(sh || []);
      setAlerts(al || {});
    } catch (e) { setError(extractErrorMessage(e)); }
    finally { setLoading(false); }
  }, [selectedOutletId]);

  useEffect(() => { loadData(); }, [loadData]);

  const filteredItems = useMemo(() => {
    const q = search.trim().toLowerCase();
    if (!q) return items;
    return items.filter((i) => i.name.toLowerCase().includes(q) || i.sku.toLowerCase().includes(q));
  }, [items, search]);

  const linked = items.filter((i) => i.in_warehouse);

  return (
    <SpaShell
      title="Stok, FEFO Batch & Kontrol Bahan"
      subtitle="Weighted-average costing (K7) · FEFO batch · Peringatan H-30/H-7 · Serah terima per shift"
      loading={loading}
      outlets={outlets}
      selectedOutletId={selectedOutletId}
      onSelectOutlet={selectOutlet}
      onRefreshOutlets={refreshOutlets}
      onRefreshPage={loadData}
      actions={
        <div style={{ display: 'flex', gap: 8 }}>
          <button type="button" onClick={() => setModal('issue')} className={btnSecondaryCls}><Plus size={14} /> Keluarkan ke Shift</button>
          <button type="button" onClick={() => setModal('item')} className={btnPrimaryCls}><Plus size={14} /> Tambah Item Baru</button>
        </div>
      }
    >
      <FeedbackBanner error={error} success={success} onClear={() => { setError(null); setSuccess(null); }} />

      {((alerts.expired?.length || 0) + (alerts.h_7?.length || 0) + (alerts.h_30?.length || 0)) > 0 && (
        <div
          className="erp-card"
          style={{
            marginBottom: 16,
            padding: '10px 14px',
            borderColor: 'var(--warning)',
            background: 'var(--warning-light)',
            display: 'flex',
            alignItems: 'center',
            gap: 8,
            fontSize: 12.5,
            fontWeight: 600,
            color: 'var(--warning)',
          }}
        >
          <AlertTriangle size={15} />
          <span>Peringatan Kedaluwarsa: Expired ({alerts.expired?.length || 0}), H-7 ({alerts.h_7?.length || 0}), H-30 ({alerts.h_30?.length || 0}) batch.</span>
        </div>
      )}

      <SearchFilterBar search={search} onSearchChange={setSearch} placeholder="Cari SKU atau nama item..." />

      <SectionCard title={`Katalog Item Persediaan (${filteredItems.length})`} icon={<Package size={14} />} flushTable footer={<span style={{ fontSize: 11 }}>Total: {filteredItems.length} item</span>}>
        {filteredItems.length === 0 ? <EmptyState message="Belum ada item stok di outlet ini." /> : (
          <table className="erp-table">
            <thead>
              <tr>
                <th style={{ minWidth: 220 }}>SKU & Nama Item</th>
                <th style={{ width: 160 }}>Kategori</th>
                <th style={{ width: 130, textAlign: 'right' }}>Stok Aktual</th>
                <th style={{ width: 150, textAlign: 'right' }}>HPP Weighted Avg</th>
                <th style={{ width: 110, textAlign: 'center' }}>Toleransi BOM</th>
              </tr>
            </thead>
            <tbody>
              {filteredItems.map((i) => (
                <tr key={i.id}>
                  <td>
                    <div style={{ fontWeight: 700 }}>{i.name}</div>
                    <div style={{ fontSize: 11, color: 'var(--text-sub)' }}>
                      <span style={{ fontFamily: 'monospace', color: 'var(--brand)', fontWeight: 600 }}>{i.sku}</span>
                      {i.is_high_value && <span className="chip chip-warning" style={{ marginLeft: 6 }}>HIGH VALUE</span>}
                      {i.in_warehouse && <span className="chip chip-success" style={{ marginLeft: 6 }}>Stok dari gudang</span>}
                    </div>
                  </td>
                  <td>{i.item_type}</td>
                  <td style={{ textAlign: 'right', fontWeight: 700 }}>{i.current_stock} {i.unit_of_use}</td>
                  <td style={{ textAlign: 'right' }}>{formatIdr(i.weighted_avg_cost)}</td>
                  <td style={{ textAlign: 'center' }}><span className="chip chip-info">{i.tolerance_pct}%</span></td>
                </tr>
              ))}
            </tbody>
          </table>
        )}
      </SectionCard>

      <div className="erp-two-col-grid" style={{ marginTop: 16 }}>
        <SectionCard title={`Antrean Batch FEFO (${batches.length})`} icon={<ClipboardCheck size={14} />} flushTable
          action={linked.length > 0 && <button type="button" onClick={() => setModal('batch')} className={btnSecondaryCls}><Plus size={14} /> Catat Batch</button>}>
          {batches.length === 0 ? <EmptyState message="Belum ada batch masuk. Catat via Procurement GRN." /> : (
            <table className="erp-table erp-table-compact">
              <thead><tr><th>Item & Batch</th><th>Exp & Status</th><th style={{ textAlign: 'right' }}>Sisa Qty</th></tr></thead>
              <tbody>
                {batches.map((b) => {
                  const it = items.find((x) => x.id === b.item_id);
                  return (
                    <tr key={b.id}>
                      <td><div style={{ fontWeight: 600 }}>{it?.name || shortId(b.item_id)}</div><div style={{ fontFamily: 'monospace', fontSize: 11, color: 'var(--brand)' }}>{b.batch_number}</div></td>
                      <td style={{ fontSize: 11.5 }}>{b.expiry_date || 'Non-Expiry'} · {b.bottle_status}</td>
                      <td style={{ textAlign: 'right', fontWeight: 700 }}>{b.remaining_qty} {it?.unit_of_use || ''}</td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          )}
        </SectionCard>

        <SectionCard title={`Serah Terima Bahan Shift (${issues.length})`} icon={<ClipboardCheck size={14} />} flushTable>
          {issues.length === 0 ? <EmptyState message="Belum ada serah terima bahan shift." /> : (
            <table className="erp-table erp-table-compact">
              <thead><tr><th>Item & Tanggal</th><th>Keluar / Sisa / Diff</th><th style={{ textAlign: 'center' }}>Status</th></tr></thead>
              <tbody>
                {issues.map((sh) => {
                  const it = items.find((x) => x.id === sh.item_id);
                  return (
                    <tr key={sh.id}>
                      <td><div style={{ fontWeight: 600 }}>{it?.name || shortId(sh.item_id)}</div><div style={{ fontSize: 11, color: 'var(--text-sub)' }}>{sh.shift_date}</div></td>
                      <td style={{ fontSize: 11.5 }}>{sh.issued_qty} / {sh.returned_remaining_qty} / {sh.unexplained_diff_qty}</td>
                      <td style={{ textAlign: 'center' }}><StatusBadge status={sh.status} /></td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          )}
        </SectionCard>
      </div>

      <SimpleModal open={modal === 'item'} title="Tambah Item Persediaan Baru" onClose={() => setModal(null)} variant="drawer">
        <form onSubmit={async (e) => {
          e.preventDefault();
          try {
            await api.post('/spa-wellness/inventory/items', { ...form, outlet_id: selectedOutletId, conversion_factor: Number(form.conversion_factor) });
            setModal(null); setSuccess('Item stok ditambahkan.'); await loadData();
          } catch (err) { setError(extractErrorMessage(err)); }
        }} style={{ display: 'flex', flexDirection: 'column', gap: 14 }}>
          <div className="erp-form-row">
            <ErpField label="SKU *"><input required placeholder="OIL-LAV" value={form.sku} onChange={(e) => setForm({ ...form, sku: e.target.value })} className={inputCls} /></ErpField>
            <ErpField label="Nama Item *"><input required placeholder="Lavender Essential Oil" value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} className={inputCls} /></ErpField>
          </div>
          <ErpField label="Jenis Item">
            <select value={form.item_type} onChange={(e) => setForm({ ...form, item_type: e.target.value })} className={selectCls}>
              <option value="TREATMENT_MATERIAL">TREATMENT_MATERIAL</option><option value="RETAIL">RETAIL</option><option value="CONSUMABLE">CONSUMABLE</option>
            </select>
          </ErpField>
          <div className="erp-form-row">
            <ErpField label="Satuan Beli"><input value={form.unit_of_purchase} onChange={(e) => setForm({ ...form, unit_of_purchase: e.target.value })} className={inputCls} /></ErpField>
            <ErpField label="Satuan Pakai"><input value={form.unit_of_use} onChange={(e) => setForm({ ...form, unit_of_use: e.target.value })} className={inputCls} /></ErpField>
            <ErpField label="Konversi"><input type="number" value={form.conversion_factor} onChange={(e) => setForm({ ...form, conversion_factor: e.target.value })} className={inputCls} /></ErpField>
          </div>
          <label style={{ display: 'flex', alignItems: 'center', gap: 8, fontSize: 12.5 }}>
            <input type="checkbox" checked={form.is_high_value} onChange={(e) => setForm({ ...form, is_high_value: e.target.checked })} />
            <span>Serum / Bahan Mahal (Toleransi BOM 5% & opname mingguan)</span>
          </label>
          <div className="erp-drawer-footer" style={{ margin: '12px -24px -24px', padding: '16px 24px' }}>
            <button type="button" onClick={() => setModal(null)} className={btnSecondaryCls}>Batal</button>
            <button type="submit" className={btnPrimaryCls}><Save size={14} /> Simpan Item Baru</button>
          </div>
        </form>
      </SimpleModal>

      <SimpleModal open={modal === 'batch'} title="Catat Batch Barang dari Gudang" onClose={() => setModal(null)}>
        <form onSubmit={async (e) => {
          e.preventDefault();
          try {
            await api.post('/spa-wellness/inventory/batches', { item_id: bForm.item_id, batch_number: bForm.batch_number, expiry_date: bForm.expiry_date || null, qty: Number(bForm.qty) });
            setModal(null); setBForm({ item_id: '', batch_number: '', expiry_date: '', qty: '' }); setSuccess('Batch dicatat. Stok tidak berubah karena barangnya sudah diterima di gudang.'); await loadData();
          } catch (err) { setError(extractErrorMessage(err)); }
        }} style={{ display: 'flex', flexDirection: 'column', gap: 14 }}>
          <FeedbackBanner error={error} onClear={() => setError(null)} />
          <div style={{ fontSize: 12.5, color: 'var(--text-sub)' }}>Untuk item yang stoknya dari gudang. Batch dan tanggal kedaluwarsa dipakai untuk urutan pakai dan peringatan.</div>
          <ErpField label="Item *">
            <select required value={bForm.item_id} onChange={(e) => setBForm({ ...bForm, item_id: e.target.value })} className={selectCls}>
              <option value="">-- Pilih Item --</option>
              {linked.map((i) => <option key={i.id} value={i.id}>{i.name} (stok: {i.current_stock} {i.unit_of_use})</option>)}
            </select>
          </ErpField>
          <div className="erp-form-row">
            <ErpField label="No. Batch *"><input required value={bForm.batch_number} onChange={(e) => setBForm({ ...bForm, batch_number: e.target.value })} className={inputCls} /></ErpField>
            <ErpField label="Kedaluwarsa"><input type="date" required={items.find((i) => i.id === bForm.item_id)?.track_batch_expiry} value={bForm.expiry_date} onChange={(e) => setBForm({ ...bForm, expiry_date: e.target.value })} className={inputCls} /></ErpField>
            <ErpField label={`Jumlah${bForm.item_id ? ` (${items.find((i) => i.id === bForm.item_id)?.unit_of_use})` : ''} *`}><input type="number" min={0} step="any" required value={bForm.qty} onChange={(e) => setBForm({ ...bForm, qty: e.target.value })} className={inputCls} /></ErpField>
          </div>
          <div className="erp-modal-footer" style={{ margin: '8px -24px -24px', padding: '14px 24px' }}>
            <button type="button" onClick={() => setModal(null)} className={btnSecondaryCls}>Batal</button>
            <button type="submit" className={btnPrimaryCls}><Save size={14} /> Catat Batch</button>
          </div>
        </form>
      </SimpleModal>

      <SimpleModal open={modal === 'issue'} title="Keluarkan Bahan ke Shift / Station" onClose={() => setModal(null)}>
        <form onSubmit={async (e) => {
          e.preventDefault();
          try {
            await api.post('/spa-wellness/inventory/shift-issue', { outlet_id: selectedOutletId, shift_date: new Date().toISOString().slice(0, 10), station_name: iForm.station_name, item_id: iForm.item_id, issued_qty: Number(iForm.issued_qty) });
            setModal(null); setSuccess('Pengeluaran bahan shift dicatat.'); await loadData();
          } catch (err) { setError(extractErrorMessage(err)); }
        }} style={{ display: 'flex', flexDirection: 'column', gap: 14 }}>
          <ErpField label="Item Stok *">
            <select required value={iForm.item_id} onChange={(e) => setIForm({ ...iForm, item_id: e.target.value })} className={selectCls}>
              <option value="">-- Pilih Item --</option>
              {items.map((i) => <option key={i.id} value={i.id}>{i.name} (stok: {i.current_stock} {i.unit_of_use})</option>)}
            </select>
          </ErpField>
          <div className="erp-form-row">
            <ErpField label="Station / Ruangan *"><input required value={iForm.station_name} onChange={(e) => setIForm({ ...iForm, station_name: e.target.value })} className={inputCls} /></ErpField>
            <ErpField label="Qty Dikeluarkan *"><input type="number" required value={iForm.issued_qty} onChange={(e) => setIForm({ ...iForm, issued_qty: e.target.value })} className={inputCls} /></ErpField>
          </div>
          <div className="erp-modal-footer" style={{ margin: '8px -24px -24px', padding: '14px 24px' }}>
            <button type="button" onClick={() => setModal(null)} className={btnSecondaryCls}>Batal</button>
            <button type="submit" className={btnPrimaryCls}><Save size={14} /> Catat Pengeluaran</button>
          </div>
        </form>
      </SimpleModal>
    </SpaShell>
  );
}

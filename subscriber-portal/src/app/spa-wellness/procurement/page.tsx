'use client';

import React, { useCallback, useEffect, useState } from 'react';
import { Plus, Save, Truck } from 'lucide-react';
import { dataApi as api } from '@/lib/dataApi';
import { SpaShell, useSpaOutlets } from '../components/SpaShell';
import {
  EmptyState,
  ErpField,
  FeedbackBanner,
  SectionCard,
  SimpleModal,
  btnPrimaryCls,
  btnSecondaryCls,
  inputCls,
  selectCls,
} from '../components/SpaPrimitives';
import { extractErrorMessage, formatDateTime } from '../components/spaTypes';

interface SupplierRow { id: string; code: string; name: string; phone?: string | null; lead_time_days: number; }
interface GrnRow { id: string; grn_number: string; received_at?: string | null; }
interface InvItem { id: string; name: string; unit_of_purchase: string; in_warehouse: boolean; track_batch_expiry: boolean; }

export default function SpaProcurementPage() {
  const { outlets, selectedOutletId, selectOutlet, refreshOutlets } = useSpaOutlets();
  const [suppliers, setSuppliers] = useState<SupplierRow[]>([]);
  const [grns, setGrns] = useState<GrnRow[]>([]);
  const [items, setItems] = useState<InvItem[]>([]);
  const [loading, setLoading] = useState(false);
  const [modal, setModal] = useState<'sup' | 'grn' | null>(null);
  const [sForm, setSForm] = useState({ code: '', name: '', phone: '', lead_time_days: 3 });
  const [gForm, setGForm] = useState({ supplier_id: '', grn_number: `GRN-${Date.now().toString().slice(-6)}`, item_id: '', batch_number: 'B-001', expiry_date: '', qty_purchase: '2', unit_cost_purchase: '150000' });
  const [error, setError] = useState<string | null>(null);
  const [success, setSuccess] = useState<string | null>(null);

  const loadData = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const [sup, gr, it] = await Promise.all([
        api.get<SupplierRow[]>('/spa-wellness/suppliers'),
        selectedOutletId ? api.get<GrnRow[]>(`/spa-wellness/procurement/grns?outlet_id=${selectedOutletId}`) : Promise.resolve([]),
        selectedOutletId ? api.get<InvItem[]>(`/spa-wellness/inventory/items?outlet_id=${selectedOutletId}`) : Promise.resolve([]),
      ]);
      setSuppliers(sup || []);
      setGrns(gr || []);
      setItems(it || []);
    } catch (e) { setError(extractErrorMessage(e)); }
    finally { setLoading(false); }
  }, [selectedOutletId]);

  useEffect(() => { loadData(); }, [loadData]);

  const own = items.filter((i) => !i.in_warehouse);

  return (
    <SpaShell
      title="Procurement, Supplier & GRN"
      subtitle="Penerimaan GRN memperbarui HPP Weighted Average & membuka batch FEFO baru"
      loading={loading}
      outlets={outlets}
      selectedOutletId={selectedOutletId}
      onSelectOutlet={selectOutlet}
      onRefreshOutlets={refreshOutlets}
      onRefreshPage={loadData}
      actions={
        <div style={{ display: 'flex', gap: 8 }}>
          <button type="button" onClick={() => setModal('sup')} className={btnSecondaryCls}><Plus size={14} /> Tambah Supplier</button>
          <button type="button" onClick={() => setModal('grn')} className={btnPrimaryCls}><Truck size={14} /> Terima Barang (GRN)</button>
        </div>
      }
    >
      <FeedbackBanner error={error} success={success} onClear={() => { setError(null); setSuccess(null); }} />

      <div className="erp-two-col-grid">
        <SectionCard title={`Master Supplier (${suppliers.length})`} icon={<Truck size={14} />} flushTable>
          {suppliers.length === 0 ? <EmptyState message="Belum ada supplier." /> : (
            <table className="erp-table erp-table-compact">
              <thead><tr><th>Supplier</th><th style={{ width: 110, textAlign: 'right' }}>Lead Time</th></tr></thead>
              <tbody>
                {suppliers.map((s) => (
                  <tr key={s.id}>
                    <td>
                      <div style={{ fontWeight: 700 }}><span style={{ fontFamily: 'monospace', color: 'var(--brand)' }}>{s.code}</span> — {s.name}</div>
                      <div style={{ fontSize: 11, color: 'var(--text-sub)' }}>{s.phone || '-'}</div>
                    </td>
                    <td style={{ textAlign: 'right' }}>{s.lead_time_days} hari</td>
                  </tr>
                ))}
              </tbody>
            </table>
          )}
        </SectionCard>

        <SectionCard title={`Riwayat Penerimaan GRN (${grns.length})`} icon={<Truck size={14} />} flushTable>
          {grns.length === 0 ? <EmptyState message="Belum ada GRN diterima." /> : (
            <table className="erp-table erp-table-compact">
              <thead><tr><th>No. GRN</th><th style={{ textAlign: 'right' }}>Tanggal Terima</th></tr></thead>
              <tbody>
                {grns.map((g) => (
                  <tr key={g.id}>
                    <td style={{ fontFamily: 'monospace', fontWeight: 700, color: 'var(--brand)' }}>{g.grn_number}</td>
                    <td style={{ textAlign: 'right' }}>{formatDateTime(g.received_at)}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          )}
        </SectionCard>
      </div>

      <SimpleModal open={modal === 'sup'} title="Tambah Supplier Baru" onClose={() => setModal(null)}>
        <form onSubmit={async (e) => {
          e.preventDefault();
          try { await api.post('/spa-wellness/suppliers', sForm); setModal(null); setSuccess('Supplier disimpan.'); await loadData(); } catch (err) { setError(extractErrorMessage(err)); }
        }} style={{ display: 'flex', flexDirection: 'column', gap: 14 }}>
          <div className="erp-form-row">
            <ErpField label="Kode Supplier *"><input required placeholder="SUP-01" value={sForm.code} onChange={(e) => setSForm({ ...sForm, code: e.target.value })} className={inputCls} /></ErpField>
            <ErpField label="Nama Supplier *"><input required placeholder="PT Aromaterapi Indonesia" value={sForm.name} onChange={(e) => setSForm({ ...sForm, name: e.target.value })} className={inputCls} /></ErpField>
          </div>
          <ErpField label="No. Telepon"><input placeholder="08..." value={sForm.phone} onChange={(e) => setSForm({ ...sForm, phone: e.target.value })} className={inputCls} /></ErpField>
          <div className="erp-modal-footer" style={{ margin: '8px -24px -24px', padding: '14px 24px' }}>
            <button type="button" onClick={() => setModal(null)} className={btnSecondaryCls}>Batal</button>
            <button type="submit" className={btnPrimaryCls}><Save size={14} /> Simpan Supplier</button>
          </div>
        </form>
      </SimpleModal>

      <SimpleModal open={modal === 'grn'} title="Terima Barang Masuk (GRN)" onClose={() => setModal(null)} variant="drawer">
        <form onSubmit={async (e) => {
          e.preventDefault();
          try {
            await api.post('/spa-wellness/inventory/grn', {
              outlet_id: selectedOutletId,
              supplier_id: gForm.supplier_id,
              grn_number: gForm.grn_number,
              lines: [{ item_id: gForm.item_id, batch_number: gForm.batch_number, expiry_date: gForm.expiry_date || null, received_qty_purchase_unit: Number(gForm.qty_purchase), unit_cost_purchase_unit: Number(gForm.unit_cost_purchase) }],
            });
            setModal(null); setSuccess('GRN berhasil diterima, batch & HPP weighted average diperbarui.'); await loadData();
          } catch (err) { setError(extractErrorMessage(err)); }
        }} style={{ display: 'flex', flexDirection: 'column', gap: 14 }}>
          <ErpField label="Supplier *">
            <select required value={gForm.supplier_id} onChange={(e) => setGForm({ ...gForm, supplier_id: e.target.value })} className={selectCls}>
              <option value="">-- Pilih Supplier --</option>
              {suppliers.map((s) => <option key={s.id} value={s.id}>{s.name}</option>)}
            </select>
          </ErpField>
          <ErpField label="Item Bahan *">
            <select required value={gForm.item_id} onChange={(e) => setGForm({ ...gForm, item_id: e.target.value })} className={selectCls}>
              <option value="">-- Pilih Item --</option>
              {own.map((i) => <option key={i.id} value={i.id}>{i.name} (satuan: {i.unit_of_purchase})</option>)}
            </select>
            {own.length < items.length && <div style={{ fontSize: 11.5, color: 'var(--text-sub)', marginTop: 4 }}>{items.length - own.length} item lain tersambung ke gudang. Terima lewat Penerimaan Barang di Inventory.</div>}
          </ErpField>
          <ErpField label="No. GRN *"><input required value={gForm.grn_number} onChange={(e) => setGForm({ ...gForm, grn_number: e.target.value })} className={inputCls} /></ErpField>
          <div className="erp-form-row">
            <ErpField label="Batch No *"><input required value={gForm.batch_number} onChange={(e) => setGForm({ ...gForm, batch_number: e.target.value })} className={inputCls} /></ErpField>
            <ErpField label="Kedaluwarsa"><input type="date" required={items.find((i) => i.id === gForm.item_id)?.track_batch_expiry} value={gForm.expiry_date} onChange={(e) => setGForm({ ...gForm, expiry_date: e.target.value })} className={inputCls} /></ErpField>
          </div>
          <div className="erp-form-row">
            <ErpField label="Qty Beli *"><input type="number" required value={gForm.qty_purchase} onChange={(e) => setGForm({ ...gForm, qty_purchase: e.target.value })} className={inputCls} /></ErpField>
            <ErpField label="Harga / Satuan *"><input type="number" required value={gForm.unit_cost_purchase} onChange={(e) => setGForm({ ...gForm, unit_cost_purchase: e.target.value })} className={inputCls} /></ErpField>
          </div>
          <div className="erp-drawer-footer" style={{ margin: '12px -24px -24px', padding: '16px 24px' }}>
            <button type="button" onClick={() => setModal(null)} className={btnSecondaryCls}>Batal</button>
            <button type="submit" className={btnPrimaryCls}><Save size={14} /> Post GRN</button>
          </div>
        </form>
      </SimpleModal>
    </SpaShell>
  );
}

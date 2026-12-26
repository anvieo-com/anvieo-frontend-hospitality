'use client';

import { useEffect, useState, type FormEvent } from 'react';
import { api, type UnbilledReceipt } from '@/lib/accountingApi';
import { apiErrorMessage } from '@/lib/api';
import { fmtCurrency } from '@/lib/styles';
import { todayJakarta, useFinanceAction } from './useFinanceAction';

interface Vendor { id: string; code: string; name: string }

/** Faktur pemasok untuk barang yang diterima di modul Inventory, bukan lewat pesanan finance. */
export default function InventoryInvoiceForm({ onClose, onSaved }: { onClose: () => void; onSaved: (number: string) => void }) {
  const [receipts, setReceipts] = useState<UnbilledReceipt[] | null>(null);
  const [vendors, setVendors] = useState<Vendor[]>([]);
  const [picked, setPicked] = useState<string[]>([]);
  const [form, setForm] = useState({ vendor: '', number: '', date: todayJakarta(), due: '', subtotal: '', tax: '', notes: '' });
  const { busy, error, run, setError } = useFinanceAction();

  useEffect(() => {
    Promise.all([api.listUnbilledInventory(), api.listPartners('VENDOR')])
      .then(([rows, partners]) => { setReceipts(rows); setVendors(partners); })
      .catch(err => { setReceipts([]); setError(apiErrorMessage(err, 'Penerimaan gudang gagal dimuat.')); });
  }, [setError]);

  const received = (receipts ?? []).filter(row => picked.includes(row.id)).reduce((sum, row) => sum + row.amount, 0);

  async function save(event: FormEvent) {
    event.preventDefault();
    if (!picked.length) { setError('Pilih minimal satu penerimaan.'); return; }
    let number = '';
    const done = await run(async () => {
      const invoice = await api.createInventoryInvoice({
        vendor_id: form.vendor, posting_ids: picked, invoice_number: form.number || null, invoice_date: form.date,
        due_date: form.due || null, subtotal: form.subtotal || null, tax_rate: form.tax === '' ? null : form.tax, notes: form.notes || null,
      });
      number = invoice.invoice_number;
    }, 'Faktur gagal disimpan.');
    if (done) onSaved(number);
  }

  return (
    <div className="erp-modal-overlay">
      <section className="erp-modal" style={{ maxWidth: 760 }} role="dialog" aria-modal="true" aria-labelledby="inventory-invoice">
        <div className="erp-modal-header"><h2 id="inventory-invoice" className="erp-modal-title">Faktur dari penerimaan gudang</h2></div>
        <form onSubmit={save} style={{ display: 'flex', flexDirection: 'column', minHeight: 0 }}>
          <div className="erp-modal-body flex flex-col gap-4">
            <fieldset className="flex flex-col gap-2">
              <legend className="erp-label">Penerimaan dan retur yang belum ditagih</legend>
              {receipts === null ? <p role="status">Memuat penerimaan…</p> : !receipts.length && !error && <p>Semua penerimaan gudang sudah ditagih.</p>}
              {receipts?.map(row => <label key={row.id} className="flex items-center gap-3">
                <input type="checkbox" checked={picked.includes(row.id)} onChange={e => setPicked(e.target.checked ? [...picked, row.id] : picked.filter(id => id !== row.id))} />
                <span className="flex-1">{row.source_number} · {row.partner_name ?? 'Tanpa pemasok'} · {row.source_date}</span>
                <span className="tabular-nums">{fmtCurrency(row.amount)}</span>
              </label>)}
            </fieldset>
            <div className="erp-two-col-grid">
              <label className="erp-field"><span className="erp-label">Pemasok</span><select required className="erp-select" value={form.vendor} onChange={e => setForm({ ...form, vendor: e.target.value })}>
                <option value="">Pilih pemasok</option>{vendors.map(vendor => <option key={vendor.id} value={vendor.id}>{vendor.code} · {vendor.name}</option>)}</select></label>
              <label className="erp-field"><span className="erp-label">Nomor faktur (kosong = otomatis)</span><input className="erp-input" value={form.number} onChange={e => setForm({ ...form, number: e.target.value })} /></label>
              <label className="erp-field"><span className="erp-label">Tanggal faktur</span><input type="date" required className="erp-input" value={form.date} onChange={e => setForm({ ...form, date: e.target.value })} /></label>
              <label className="erp-field"><span className="erp-label">Jatuh tempo (kosong = 30 hari)</span><input type="date" min={form.date} className="erp-input" value={form.due} onChange={e => setForm({ ...form, due: e.target.value })} /></label>
              <label className="erp-field"><span className="erp-label">Nilai sebelum PPN (kosong = nilai penerimaan)</span><input type="number" min="0" step="any" className="erp-input" placeholder={String(received)} value={form.subtotal} onChange={e => setForm({ ...form, subtotal: e.target.value })} /></label>
              <label className="erp-field"><span className="erp-label">PPN % (kosong = tarif organisasi)</span><input type="number" min="0" max="100" step="0.01" className="erp-input" value={form.tax} onChange={e => setForm({ ...form, tax: e.target.value })} /></label>
            </div>
            <label className="erp-field"><span className="erp-label">Catatan</span><textarea className="erp-textarea" value={form.notes} onChange={e => setForm({ ...form, notes: e.target.value })} /></label>
            <p className="erp-hint">Nilai penerimaan terpilih {fmtCurrency(received)}. Bila tagihannya berbeda, selisihnya dicatat sebagai selisih harga.</p>
            {error && <p role="alert">{error}</p>}
          </div>
          <div className="erp-modal-footer">
            <button type="button" className="erp-btn" disabled={busy} onClick={onClose}>Batal</button>
            <button type="submit" className="erp-btn erp-btn-primary" disabled={busy || !picked.length}>{busy ? 'Menyimpan…' : 'Simpan faktur'}</button>
          </div>
        </form>
      </section>
    </div>
  );
}

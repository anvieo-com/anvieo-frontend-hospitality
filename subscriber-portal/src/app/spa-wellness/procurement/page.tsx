'use client';

import { useEffect, useState } from 'react';
import { PackageCheck, Plus, Truck, X } from 'lucide-react';
import { api, apiErrorMessage } from '@/lib/api';
import LoadingOverlay from '@/components/LoadingOverlay';
import { usePerm } from '@/components/PermissionGate';
import { Code, CrudPanel, FieldGrid, Form, Sub, Tabs } from '../components/CrudPanel';
import { SpaShell, useSpaOutlets } from '../components/SpaShell';
import { EmptyState, FeedbackBanner, SectionCard, SimpleModal, btnPrimaryCls, btnSecondaryCls, inputCls, selectCls } from '../components/SpaPrimitives';
import { formatDateTime, formatIdr } from '../components/spaTypes';
import { localTime } from '../components/outletTime';
import { asOptions, nameOf, useSpaLists } from '../components/useSpaLists';

interface Supplier { id: string; code: string; name: string; contact_person: string | null; phone: string | null; email: string | null; lead_time_days: number; payment_terms: string | null; is_active: boolean }
interface Receipt { id: string; supplier_id: string; grn_number: string; received_at: string | null }
interface Item { id: string; name: string; unit_of_purchase: string; unit_of_use: string; conversion_factor: number; in_warehouse: boolean; track_batch_expiry: boolean }
interface Line { item: string; qty: string; cost: string; batch: string; expiry: string }
const menu = '/spa-wellness/procurement';
const blank: Line = { item: '', qty: '', cost: '', batch: '', expiry: '' };

export default function SpaProcurementPage() {
  const { outlets, selectedOutletId, selectedOutlet, selectOutlet, refreshOutlets } = useSpaOutlets();
  const { canCreate } = usePerm(menu);
  const [tab, setTab] = useState('receipts');
  const [version, setVersion] = useState(0);
  const [receipts, setReceipts] = useState<Receipt[] | null>(null);
  const [receiving, setReceiving] = useState(false);
  const [error, setError] = useState('');
  const [message, setMessage] = useState('');
  const reload = () => setVersion(v => v + 1);
  const here = selectedOutletId && '?outlet_id=' + selectedOutletId;
  const { lists, error: listError } = useSpaLists<{ suppliers: Supplier[]; items: Item[] }>({ suppliers: 'suppliers?include_inactive=true', items: here && 'inventory/items' + here }, version);

  useEffect(() => {
    if (!here) return;
    let active = true;
    api.get<Receipt[]>('/spa-wellness/procurement/grns' + here).then(rows => { if (active) { setReceipts(rows); setError(''); } })
      .catch(e => { if (active) { setReceipts([]); setError(apiErrorMessage(e, 'Penerimaan tidak dapat dimuat.')); } });
    return () => { active = false; };
  }, [here, version]);

  return <SpaShell title="Pembelian" subtitle="Supplier dan barang yang diterima" outlets={outlets} selectedOutletId={selectedOutletId}
    onSelectOutlet={id => { setReceiving(false); setReceipts(null); selectOutlet(id); }} onRefreshOutlets={refreshOutlets} onRefreshPage={reload}
    actions={canCreate && <button type="button" className={btnPrimaryCls} onClick={() => setReceiving(true)}><PackageCheck size={14}/> Terima barang</button>}>
    <LoadingOverlay loading={!!selectedOutletId && !receipts}/>
    <FeedbackBanner error={error || listError} success={message} onClear={() => { setError(''); setMessage(''); }}/>
    <Tabs value={tab} onChange={setTab} tabs={[{ value: 'receipts', label: 'Penerimaan barang' }, { value: 'suppliers', label: 'Supplier' }]}/>
    {tab === 'receipts' && receipts && <SectionCard title={'Penerimaan barang (' + receipts.length + ')'} subtitle="Sudah masuk stok, jadi tidak bisa diubah. Koreksi jumlah lewat Stock Opname." icon={<PackageCheck size={14}/>} flushTable>
      {!receipts.length ? <EmptyState message="Belum ada barang yang diterima."/> : <table className="erp-table">
        <thead><tr><th>Nomor</th><th>Supplier</th><th style={{ textAlign: 'right' }}>Diterima</th></tr></thead>
        <tbody>{receipts.map(r => <tr key={r.id}><td><Code>{r.grn_number}</Code></td><td>{nameOf(lists.suppliers, r.supplier_id)}</td><td style={{ textAlign: 'right' }}>{formatDateTime(r.received_at)}</td></tr>)}</tbody>
      </table>}
    </SectionCard>}
    {tab === 'suppliers' && <CrudPanel<Supplier> resource="suppliers" menu={menu} noun="Supplier" title="Daftar supplier" icon={<Truck size={14}/>} version={version} onChanged={reload} defaults={{ lead_time_days: '3' }}
      search={s => [s.code, s.name, s.contact_person, s.phone].join(' ')}
      fields={[
        { name: 'code', label: 'Kode', required: true, placeholder: 'SUP-01' },
        { name: 'name', label: 'Nama supplier', required: true },
        { name: 'contact_person', label: 'Nama kontak' },
        { name: 'phone', label: 'Telepon', type: 'tel' },
        { name: 'email', label: 'Email', type: 'email' },
        { name: 'lead_time_days', label: 'Lama pengiriman (hari)', type: 'number', step: 1, required: true },
        { name: 'payment_terms', label: 'Syarat pembayaran', placeholder: 'Contoh: 30 hari' },
      ]}
      columns={[
        { label: 'Supplier', render: s => <><strong>{s.name}</strong><Sub><Code>{s.code}</Code></Sub></> },
        { label: 'Kontak', render: s => <>{s.contact_person || s.phone || '-'}{s.contact_person && s.phone && <Sub>{s.phone}</Sub>}</> },
        { label: 'Pembayaran', render: s => s.payment_terms || '-' },
        { label: 'Pengiriman', align: 'right', render: s => s.lead_time_days + ' hari' },
      ]}/>}
    {receiving && <Receive outletId={selectedOutletId} today={localTime(new Date(), selectedOutlet?.timezone || 'Asia/Jakarta').slice(0, 10)} suppliers={lists.suppliers.filter(s => s.is_active)} items={lists.items}
      onClose={() => setReceiving(false)} onDone={text => { setReceiving(false); setMessage(text); setTab('receipts'); reload(); }}/>}
  </SpaShell>;
}

function Receive({ outletId, today, suppliers, items, onClose, onDone }: { outletId: string; today: string; suppliers: Supplier[]; items: Item[]; onClose: () => void; onDone: (message: string) => void }) {
  const [form, setForm] = useState<Form>(() => ({ number: 'GRN-' + today.replaceAll('-', '') + '-' + String(Date.now()).slice(-4) }));
  const [lines, setLines] = useState<Line[]>([blank]);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const own = items.filter(i => !i.in_warehouse);
  const change = (index: number, next: Partial<Line>) => setLines(list => list.map((l, i) => i === index ? { ...l, ...next } : l));
  const total = lines.reduce((n, l) => n + (Number(l.qty) || 0) * (Number(l.cost) || 0), 0);

  async function save(e: React.FormEvent) {
    e.preventDefault();
    if (busy) return;
    setBusy(true);
    try {
      await api.post('/spa-wellness/inventory/grn', { outlet_id: outletId, supplier_id: form.supplier, grn_number: String(form.number).trim(), lines: lines.map(l => ({
        item_id: l.item, received_qty_purchase_unit: l.qty, unit_cost_purchase_unit: l.cost, batch_number: l.batch.trim() || null, expiry_date: l.expiry || null })) });
      onDone('Barang diterima dan masuk stok.');
    } catch (err) { setError(apiErrorMessage(err, 'Penerimaan tidak dapat disimpan.')); setBusy(false); }
  }

  return <SimpleModal open width={820} title="Terima barang" onClose={onClose}>
    <form onSubmit={save} style={{ display: 'grid', gap: 14 }}>
      <FeedbackBanner error={error} onClear={() => setError('')}/>
      <FieldGrid form={form} patch={next => setForm(f => ({ ...f, ...next }))} fields={[
        { name: 'supplier', label: 'Supplier', type: 'select', required: true, options: asOptions(suppliers) },
        { name: 'number', label: 'Nomor penerimaan', required: true },
      ]}/>
      {own.length < items.length && <p className="erp-hint">{items.length - own.length} barang lain tersambung ke gudang pusat. Terima lewat Penerimaan Barang di Inventory.</p>}
      {lines.map((line, i) => { const item = own.find(x => x.id === line.item); const n = ' baris ' + (i + 1); return <div key={i} className="erp-card" style={{ padding: 12, display: 'flex', gap: 8, flexWrap: 'wrap', alignItems: 'end' }}>
        <label style={{ flex: '2 1 220px', fontSize: 12 }}>Barang<select required aria-label={'Barang' + n} className={selectCls} value={line.item} onChange={e => change(i, { item: e.target.value })}><option value="">Pilih barang</option>{own.map(x => <option key={x.id} value={x.id}>{x.name}</option>)}</select></label>
        <label style={{ flex: '1 1 100px', fontSize: 12 }}>Jumlah {item && '(' + item.unit_of_purchase + ')'}<input required type="number" min="0.0001" step="any" aria-label={'Jumlah' + n} className={inputCls} value={line.qty} onChange={e => change(i, { qty: e.target.value })}/></label>
        <label style={{ flex: '1 1 130px', fontSize: 12 }}>Harga satuan (Rp)<input required type="number" min="0" step="0.01" aria-label={'Harga satuan' + n} className={inputCls} value={line.cost} onChange={e => change(i, { cost: e.target.value })}/></label>
        <label style={{ flex: '1 1 120px', fontSize: 12 }}>Nomor batch<input placeholder="Otomatis" aria-label={'Nomor batch' + n} className={inputCls} value={line.batch} onChange={e => change(i, { batch: e.target.value })}/></label>
        <label style={{ flex: '1 1 140px', fontSize: 12 }}>Kedaluwarsa<input type="date" required={item?.track_batch_expiry} aria-label={'Kedaluwarsa' + n} className={inputCls} value={line.expiry} onChange={e => change(i, { expiry: e.target.value })}/></label>
        {lines.length > 1 && <button type="button" className="erp-btn-icon erp-btn-icon-danger" title="Hapus baris" aria-label={'Hapus' + n} onClick={() => setLines(lines.filter((_, x) => x !== i))}><X size={14}/></button>}
        {item && Number(line.qty) > 0 && <span className="erp-hint" style={{ flexBasis: '100%' }}>Masuk stok {(Number(line.qty) * item.conversion_factor).toLocaleString('id-ID')} {item.unit_of_use}</span>}
      </div>; })}
      <div style={{ display: 'flex', gap: 8, justifyContent: 'space-between', alignItems: 'center' }}>
        <button type="button" className={btnSecondaryCls} onClick={() => setLines([...lines, blank])}><Plus size={14}/> Tambah barang</button><strong>Total {formatIdr(total)}</strong>
      </div>
      <div style={{ display: 'flex', gap: 8, justifyContent: 'flex-end' }}><button type="button" className={btnSecondaryCls} onClick={onClose}>Batal</button>
        <button disabled={busy} className={btnPrimaryCls}>{busy ? 'Menyimpan…' : 'Terima barang'}</button></div>
    </form>
  </SimpleModal>;
}

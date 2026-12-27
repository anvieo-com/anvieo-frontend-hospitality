'use client';

import { useEffect, useState } from 'react';
import { AlertTriangle, ClipboardCheck, Package, PackageOpen, Plus, Scale } from 'lucide-react';
import { api, apiErrorMessage } from '@/lib/api';
import LoadingOverlay from '@/components/LoadingOverlay';
import { usePerm } from '@/components/PermissionGate';
import { Code, CrudPanel, Field, FieldGrid, Form, Sub, Tabs, formValues } from '../components/CrudPanel';
import { SpaShell, useSpaOutlets } from '../components/SpaShell';
import { EmptyState, FeedbackBanner, SectionCard, SimpleModal, StatusBadge, btnPrimaryCls, btnSecondaryCls, btnSmPrimaryCls } from '../components/SpaPrimitives';
import { SpaTherapist, formatIdr } from '../components/spaTypes';
import { localTime } from '../components/outletTime';
import { asOptions, nameOf, useSpaLists } from '../components/useSpaLists';

interface Item {
  id: string; in_warehouse: boolean; sku: string; name: string; item_type: string; is_high_value: boolean; track_batch_expiry: boolean; unit_of_use: string;
  current_stock: number; min_stock: number; weighted_avg_cost: number; tolerance_pct: number; retail_selling_price: number; retail_commission_pct: number; is_active: boolean;
}
interface Batch { id: string; item_id: string; batch_number: string; bottle_status: string; expiry_date: string | null; remaining_qty: number }
interface Issue { id: string; shift_date: string; station_name: string; therapist_id: string | null; item_id: string; issued_qty: number; recorded_used_qty: number; returned_remaining_qty: number; unexplained_diff_qty: number; status: string }
interface Alerts { expired?: unknown[]; h_7?: unknown[]; h_30?: unknown[] }
type Dialog = { kind: 'batch' } | { kind: 'issue' } | { kind: 'reconcile'; issue: Issue };

const menu = '/spa-wellness/inventory';
const kinds = [{ value: 'TREATMENT_MATERIAL', label: 'Bahan treatment' }, { value: 'RETAIL', label: 'Produk dijual' }, { value: 'CONSUMABLE', label: 'Habis pakai' }];

export default function SpaInventoryPage() {
  const { outlets, selectedOutletId, selectedOutlet, selectOutlet, refreshOutlets } = useSpaOutlets();
  const { canCreate } = usePerm(menu);
  const [tab, setTab] = useState('items');
  const [version, setVersion] = useState(0);
  const [data, setData] = useState<{ batches: Batch[]; issues: Issue[]; alerts: Alerts } | null>(null);
  const [dialog, setDialog] = useState<Dialog | null>(null);
  const [error, setError] = useState('');
  const [message, setMessage] = useState('');
  const reload = () => setVersion(v => v + 1);
  const here = selectedOutletId && '?outlet_id=' + selectedOutletId;
  const { lists, error: listError } = useSpaLists<{ items: Item[]; suppliers: { id: string; name: string }[]; therapists: SpaTherapist[] }>(
    { items: here && 'inventory/items' + here + '&include_inactive=true', suppliers: 'suppliers', therapists: here && 'therapists' + here }, version);

  useEffect(() => {
    if (!here) return;
    let active = true;
    Promise.all([api.get<Batch[]>('/spa-wellness/inventory/batches' + here), api.get<Issue[]>('/spa-wellness/inventory/shift-issues' + here), api.get<Alerts>('/spa-wellness/inventory/expiry-alerts/' + selectedOutletId)])
      .then(([batches, issues, alerts]) => { if (active) { setData({ batches, issues, alerts }); setError(''); } })
      .catch(e => { if (active) { setData({ batches: [], issues: [], alerts: {} }); setError(apiErrorMessage(e, 'Data stok tidak dapat dimuat.')); } });
    return () => { active = false; };
  }, [here, selectedOutletId, version]);

  const unit = (id: string) => lists.items.find(i => i.id === id)?.unit_of_use || '';
  const alerts = data?.alerts;
  const expiring = (alerts?.expired?.length || 0) + (alerts?.h_7?.length || 0) + (alerts?.h_30?.length || 0);
  const forSale = (f: Form) => f.item_type === 'RETAIL';

  return <SpaShell title="Stok dan bahan" subtitle="Barang, batch, dan bahan yang dibawa terapis" outlets={outlets} selectedOutletId={selectedOutletId}
    onSelectOutlet={id => { setDialog(null); setData(null); selectOutlet(id); }} onRefreshOutlets={refreshOutlets} onRefreshPage={reload}>
    <LoadingOverlay loading={!!selectedOutletId && !data}/>
    <FeedbackBanner error={error || listError} success={message} onClear={() => { setError(''); setMessage(''); }}/>
    {expiring > 0 && <div className="chip chip-warning" style={{ display: 'flex', gap: 8, marginBottom: 14, padding: '10px 14px', fontSize: 12.5 }}>
      <AlertTriangle size={15}/> Batch kedaluwarsa: {alerts?.expired?.length || 0} · dalam 7 hari: {alerts?.h_7?.length || 0} · dalam 30 hari: {alerts?.h_30?.length || 0}</div>}
    <Tabs value={tab} onChange={setTab} tabs={[{ value: 'items', label: 'Barang' }, { value: 'batches', label: 'Batch' }, { value: 'issues', label: 'Bahan per shift' }]}/>

    {selectedOutletId && tab === 'items' && <CrudPanel<Item> key={selectedOutletId} resource="inventory/items" menu={menu} noun="Barang" title="Daftar barang" icon={<Package size={14}/>} version={version} onChanged={reload}
      query={{ outlet_id: selectedOutletId }} fixed={{ outlet_id: selectedOutletId }} search={i => i.sku + ' ' + i.name}
      defaults={{ item_type: 'TREATMENT_MATERIAL', unit_of_purchase: 'botol', unit_of_use: 'ml', conversion_factor: '100', track_batch_expiry: true, retail_selling_price: '0', retail_commission_pct: '5', min_stock: '0', safety_stock: '0', tolerance_pct: '10' }}
      removeNote="Barang yang sudah pernah bergerak atau dipakai resep tidak bisa dihapus. Nonaktifkan saja."
      fields={[
        { name: 'sku', label: 'SKU', required: true, placeholder: 'OIL-LAV' },
        { name: 'name', label: 'Nama barang', required: true },
        { name: 'item_type', label: 'Jenis', type: 'select', required: true, options: kinds },
        { name: 'preferred_supplier_id', label: 'Supplier utama', type: 'select', placeholder: 'Belum ditentukan', options: asOptions(lists.suppliers) },
        { name: 'unit_of_purchase', label: 'Satuan beli', required: true },
        { name: 'unit_of_use', label: 'Satuan pakai', required: true },
        { name: 'conversion_factor', label: 'Isi per satuan beli', type: 'number', min: 0.0001, required: true, hint: 'Contoh: 1 botol = 100 ml. Satuan terkunci setelah stok bergerak.' },
        { name: 'retail_selling_price', label: 'Harga jual di POS (Rp)', type: 'number', required: true, when: forSale, hint: 'Per satuan pakai. Isi 0 bila belum dijual.' },
        { name: 'retail_commission_pct', label: 'Komisi penjual (%)', type: 'percent', required: true, when: forSale },
        { name: 'min_stock', label: 'Stok minimal', type: 'number', required: true },
        { name: 'safety_stock', label: 'Stok pengaman', type: 'number', required: true },
        { name: 'tolerance_pct', label: 'Toleransi pemakaian (%)', type: 'percent' },
        { name: 'is_high_value', label: 'Barang mahal (dihitung tiap minggu)', type: 'checkbox' },
        { name: 'track_batch_expiry', label: 'Catat tanggal kedaluwarsa per batch', type: 'checkbox' },
        { name: 'is_bpom_regulated', label: 'Wajib nomor BPOM', type: 'checkbox' },
        { name: 'bpom_reg_no', label: 'Nomor BPOM', required: true, when: f => Boolean(f.is_bpom_regulated) },
      ]}
      columns={[
        { label: 'Barang', render: i => <><strong>{i.name}</strong><Sub><Code>{i.sku}</Code> · {kinds.find(k => k.value === i.item_type)?.label || i.item_type}{i.is_high_value && ' · barang mahal'}</Sub></> },
        { label: 'Stok', align: 'right', render: i => <><strong>{i.current_stock.toLocaleString('id-ID')} {i.unit_of_use}</strong>
          {i.min_stock > 0 && i.current_stock <= i.min_stock ? <Sub><span className="chip chip-warning">Perlu dibeli</span></Sub> : i.in_warehouse && <Sub>dari gudang pusat</Sub>}</> },
        { label: 'Biaya rata-rata', align: 'right', render: i => formatIdr(i.weighted_avg_cost) },
        { label: 'Harga jual', align: 'right', render: i => i.item_type !== 'RETAIL' ? '-' : i.retail_selling_price > 0 ? <>{formatIdr(i.retail_selling_price)}<Sub>komisi {i.retail_commission_pct}%</Sub></> : 'Belum dijual' },
      ]}/>}

    {tab === 'batches' && data && <SectionCard title={'Batch (' + data.batches.length + ')'} subtitle="Yang paling cepat kedaluwarsa dipakai lebih dulu" icon={<PackageOpen size={14}/>} flushTable
      action={canCreate && lists.items.some(i => i.in_warehouse) && <button type="button" className={btnSecondaryCls} onClick={() => setDialog({ kind: 'batch' })}><Plus size={14}/> Catat batch dari gudang</button>}>
      {!data.batches.length ? <EmptyState message="Belum ada batch. Batch dibuat saat barang diterima di menu Pembelian."/> : <table className="erp-table">
        <thead><tr><th>Barang</th><th>Kedaluwarsa</th><th style={{ textAlign: 'center' }}>Status</th><th style={{ textAlign: 'right' }}>Sisa</th></tr></thead>
        <tbody>{data.batches.map(b => <tr key={b.id}><td><strong>{nameOf(lists.items, b.item_id)}</strong><Sub><Code>{b.batch_number}</Code></Sub></td><td>{b.expiry_date || 'Tidak ada'}</td>
          <td style={{ textAlign: 'center' }}><StatusBadge status={b.bottle_status}/></td><td style={{ textAlign: 'right' }}>{b.remaining_qty.toLocaleString('id-ID')} {unit(b.item_id)}</td></tr>)}</tbody>
      </table>}
    </SectionCard>}

    {tab === 'issues' && data && <SectionCard title={'Bahan per shift (' + data.issues.length + ')'} subtitle="Bahan yang keluar dicocokkan dengan pemakaian dan sisanya" icon={<ClipboardCheck size={14}/>} flushTable
      action={canCreate && <button type="button" className={btnPrimaryCls} onClick={() => setDialog({ kind: 'issue' })}><Plus size={14}/> Keluarkan bahan</button>}>
      {!data.issues.length ? <EmptyState message="Belum ada bahan yang dikeluarkan."/> : <table className="erp-table">
        <thead><tr><th>Bahan</th><th>Dibawa ke</th><th style={{ textAlign: 'right' }}>Keluar</th><th style={{ textAlign: 'right' }}>Terpakai / sisa</th><th style={{ textAlign: 'right' }}>Selisih</th><th style={{ textAlign: 'center' }}>Status</th><th/></tr></thead>
        <tbody>{data.issues.map(s => { const waiting = s.status === 'ISSUED'; return <tr key={s.id}>
          <td><strong>{nameOf(lists.items, s.item_id)}</strong><Sub>{s.shift_date}</Sub></td>
          <td>{s.station_name}{s.therapist_id && <Sub>{nameOf(lists.therapists, s.therapist_id)}</Sub>}</td>
          <td style={{ textAlign: 'right' }}>{s.issued_qty} {unit(s.item_id)}</td>
          <td style={{ textAlign: 'right' }}>{waiting ? '-' : s.recorded_used_qty + ' / ' + s.returned_remaining_qty}</td>
          <td style={{ textAlign: 'right' }}>{waiting ? '-' : s.unexplained_diff_qty}</td>
          <td style={{ textAlign: 'center' }}><StatusBadge status={s.status}/></td>
          <td style={{ textAlign: 'right' }}>{waiting && canCreate && <button type="button" className={btnSmPrimaryCls} onClick={() => setDialog({ kind: 'reconcile', issue: s })}><Scale size={12}/> Cocokkan</button>}</td>
        </tr>; })}</tbody>
      </table>}
    </SectionCard>}
    {dialog && <StockDialog dialog={dialog} items={lists.items.filter(i => i.is_active)} therapists={lists.therapists} outletId={selectedOutletId} zone={selectedOutlet?.timezone || 'Asia/Jakarta'}
      onClose={() => setDialog(null)} onDone={text => { setDialog(null); setMessage(text); reload(); }}/>}
  </SpaShell>;
}

function StockDialog({ dialog, items, therapists, outletId, zone, onClose, onDone }: {
  dialog: Dialog; items: Item[]; therapists: SpaTherapist[]; outletId: string; zone: string; onClose: () => void; onDone: (message: string) => void;
}) {
  const [form, setForm] = useState<Form>(dialog.kind === 'issue' ? { shift_date: localTime(new Date(), zone).slice(0, 10) } : {});
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const item = items.find(i => i.id === (dialog.kind === 'reconcile' ? dialog.issue.item_id : form.item_id));
  const suffix = item ? ' (' + item.unit_of_use + ')' : '';
  const left = dialog.kind === 'reconcile' ? dialog.issue.issued_qty - Number(form.recorded_used_qty || 0) - Number(form.returned_remaining_qty || 0) : 0;
  const pick = (list: Item[]): Field => ({ name: 'item_id', label: 'Barang', type: 'select', required: true, options: list.map(i => ({ value: i.id, label: i.name + ' · stok ' + i.current_stock + ' ' + i.unit_of_use })) });
  const fields: Field[] = dialog.kind === 'batch' ? [
    pick(items.filter(i => i.in_warehouse)),
    { name: 'batch_number', label: 'Nomor batch', required: true },
    { name: 'expiry_date', label: 'Kedaluwarsa', type: 'date', required: item?.track_batch_expiry },
    { name: 'qty', label: 'Jumlah' + suffix, type: 'number', min: 0.0001, required: true },
  ] : dialog.kind === 'issue' ? [
    pick(items),
    { name: 'issued_qty', label: 'Jumlah keluar' + suffix, type: 'number', min: 0.0001, required: true },
    { name: 'station_name', label: 'Ruangan atau stasiun', required: true },
    { name: 'therapist_id', label: 'Dibawa oleh', type: 'select', placeholder: 'Tidak ditentukan', options: asOptions(therapists) },
    { name: 'shift_date', label: 'Tanggal shift', type: 'date', required: true },
  ] : [
    { name: 'recorded_used_qty', label: 'Terpakai menurut catatan' + suffix, type: 'number', required: true },
    { name: 'returned_remaining_qty', label: 'Sisa setelah ditimbang' + suffix, type: 'number', required: true },
  ];
  const [title, url, note, done] = dialog.kind === 'batch' ? ['Catat batch dari gudang', 'batches', 'Stok tidak berubah karena barangnya sudah diterima di gudang.', 'Batch dicatat.']
    : dialog.kind === 'issue' ? ['Keluarkan bahan', 'shift-issue', 'Stok baru dikoreksi saat bahannya dicocokkan di akhir shift.', 'Bahan dikeluarkan.']
    : ['Cocokkan ' + (item?.name || 'bahan'), 'shift-reconcile/' + dialog.issue.id, 'Selisih langsung mengoreksi stok dan tidak bisa diubah lagi.', 'Bahan shift sudah dicocokkan.'];

  async function save(e: React.FormEvent) {
    e.preventDefault();
    if (busy) return;
    setBusy(true);
    try {
      await api.post('/spa-wellness/inventory/' + url, { ...formValues(fields, form, zone), ...(dialog.kind === 'issue' && { outlet_id: outletId }) });
      onDone(done);
    } catch (err) { setError(apiErrorMessage(err, 'Tidak dapat disimpan.')); setBusy(false); }
  }

  return <SimpleModal open title={title} onClose={onClose}>
    <form onSubmit={save} style={{ display: 'grid', gap: 14 }}>
      <FeedbackBanner error={error} onClear={() => setError('')}/>
      <p className="erp-hint">{note}</p>
      <FieldGrid fields={fields} form={form} patch={next => setForm(f => ({ ...f, ...next }))}/>
      {dialog.kind === 'reconcile' && <p style={{ fontSize: 13 }}>Keluar {dialog.issue.issued_qty}. Selisih <strong>{Math.round(left * 10000) / 10000}{suffix}</strong></p>}
      <div style={{ display: 'flex', gap: 8, justifyContent: 'flex-end' }}><button type="button" className={btnSecondaryCls} onClick={onClose}>Batal</button>
        <button disabled={busy} className={btnPrimaryCls}>{busy ? 'Menyimpan…' : 'Simpan'}</button></div>
    </form>
  </SimpleModal>;
}

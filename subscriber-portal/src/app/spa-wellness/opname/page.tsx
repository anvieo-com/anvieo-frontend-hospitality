'use client';

import { useEffect, useState } from 'react';
import { CheckCircle2, ClipboardCheck, Plus, Trash2 } from 'lucide-react';
import { api, apiErrorMessage } from '@/lib/api';
import LoadingOverlay from '@/components/LoadingOverlay';
import { usePerm } from '@/components/PermissionGate';
import { Code, FieldGrid, Form, Sub } from '../components/CrudPanel';
import { SpaShell, useSpaOutlets } from '../components/SpaShell';
import { EmptyState, FeedbackBanner, SectionCard, SimpleModal, StatusBadge, btnDangerCls, btnPrimaryCls, btnSecondaryCls, btnSmPrimaryCls, inputCls } from '../components/SpaPrimitives';
import { formatDateTime } from '../components/spaTypes';

interface Opname { id: string; opname_number: string; opname_type: string; status: string; approved_at: string | null; notes: string | null }
interface Sheet { items: { item_id: string; sku: string; name: string; unit_of_use: string }[]; counted_in_warehouse?: string[] }
type Dialog = { kind: 'new' } | { kind: 'count'; row: Opname; sheet: Sheet } | { kind: 'approve' | 'delete'; row: Opname };
const kinds = [{ value: 'WEEKLY_HIGH_VALUE', label: 'Barang mahal, mingguan' }, { value: 'MONTHLY_FULL', label: 'Semua barang, bulanan' }];

export default function SpaOpnamePage() {
  const { outlets, selectedOutletId, selectOutlet, refreshOutlets } = useSpaOutlets();
  const { canCreate, canUpdate, canDelete } = usePerm('/spa-wellness/opname');
  const [rows, setRows] = useState<Opname[] | null>(null);
  const [version, setVersion] = useState(0);
  const [dialog, setDialog] = useState<Dialog | null>(null);
  const [form, setForm] = useState<Form>({});
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const [message, setMessage] = useState('');
  const base = '/spa-wellness/opname';

  useEffect(() => {
    if (!selectedOutletId) return;
    let active = true;
    api.get<Opname[]>(base + '?outlet_id=' + selectedOutletId).then(r => { if (active) setRows(r); })
      .catch(e => { if (active) { setRows([]); setError(apiErrorMessage(e, 'Daftar opname tidak dapat dimuat.')); } });
    return () => { active = false; };
  }, [selectedOutletId, version]);

  const open = (next: Dialog, values: Form = {}) => { setError(''); setMessage(''); setForm(values); setDialog(next); };
  async function count(row: Opname) {
    setBusy(true);
    try { open({ kind: 'count', row, sheet: await api.get<Sheet>(base + '/' + row.id + '/blind-sheet') }); } catch (e) { setError(apiErrorMessage(e, 'Lembar hitung tidak dapat dibuka.')); }
    setBusy(false);
  }

  async function save(e: React.FormEvent) {
    e.preventDefault();
    if (!dialog || busy) return;
    setBusy(true);
    try {
      if (dialog.kind === 'new') await api.post(base, { outlet_id: selectedOutletId, opname_type: form.type, notes: String(form.notes || '').trim() || null });
      else if (dialog.kind === 'count') await api.post(base + '/' + dialog.row.id + '/submit', dialog.sheet.items.map(i => ({ item_id: i.item_id, physical_qty: form[i.item_id] })));
      else if (dialog.kind === 'approve') await api.post(base + '/' + dialog.row.id + '/approve', {});
      else await api.delete(base + '/' + dialog.row.id);
      setMessage({ new: 'Opname dibuat. Isi hasil hitungnya.', count: 'Hasil hitung dikirim. Persetujuannya oleh orang lain.', approve: 'Opname disetujui dan stok sudah disesuaikan.', delete: 'Opname dihapus.' }[dialog.kind]);
      setDialog(null); setError(''); setVersion(v => v + 1);
    } catch (err) { setError(apiErrorMessage(err, 'Tidak dapat disimpan.')); }
    setBusy(false);
  }

  const title = dialog && { new: 'Buat opname', count: 'Hitung stok', approve: 'Setujui hasil hitung?', delete: 'Hapus opname?' }[dialog.kind];
  return <SpaShell title="Stock opname" subtitle="Hitung fisik tanpa melihat stok sistem" outlets={outlets} selectedOutletId={selectedOutletId}
    onSelectOutlet={id => { setDialog(null); setRows(null); selectOutlet(id); }} onRefreshOutlets={refreshOutlets} onRefreshPage={() => setVersion(v => v + 1)}
    actions={canCreate && <button type="button" className={btnPrimaryCls} onClick={() => open({ kind: 'new' }, { type: 'WEEKLY_HIGH_VALUE' })}><Plus size={14}/> Buat opname</button>}>
    <LoadingOverlay loading={!!selectedOutletId && !rows}/>
    <FeedbackBanner error={dialog ? '' : error} success={message} onClear={() => { setError(''); setMessage(''); }}/>
    {rows && <SectionCard title={'Daftar opname (' + rows.length + ')'} subtitle="Yang sudah dihitung tidak bisa diubah atau dihapus" icon={<ClipboardCheck size={14}/>} flushTable>
      {!rows.length ? <EmptyState message="Belum ada opname."/> : <table className="erp-table">
        <thead><tr><th>Opname</th><th>Catatan</th><th style={{ textAlign: 'center' }}>Status</th><th style={{ textAlign: 'right' }}>Aksi</th></tr></thead>
        <tbody>{rows.map(o => <tr key={o.id}>
          <td><Code>{o.opname_number}</Code><Sub>{kinds.find(k => k.value === o.opname_type)?.label || o.opname_type}</Sub></td>
          <td>{o.notes || '-'}{o.approved_at && <Sub>Disetujui {formatDateTime(o.approved_at)}</Sub>}</td>
          <td style={{ textAlign: 'center' }}><StatusBadge status={o.status}/></td>
          <td><div style={{ display: 'flex', gap: 6, justifyContent: 'flex-end' }}>
            {o.status === 'DRAFT' && canCreate && <button type="button" disabled={busy} className={btnSmPrimaryCls} onClick={() => count(o)}><ClipboardCheck size={12}/> Hitung</button>}
            {o.status === 'SUBMITTED' && canUpdate && <button type="button" className={btnSmPrimaryCls} onClick={() => open({ kind: 'approve', row: o })}><CheckCircle2 size={12}/> Setujui</button>}
            {o.status === 'DRAFT' && canDelete && <button type="button" className="erp-btn-icon erp-btn-icon-danger" title="Hapus" aria-label={'Hapus ' + o.opname_number} onClick={() => open({ kind: 'delete', row: o })}><Trash2 size={13}/></button>}
          </div></td></tr>)}</tbody>
      </table>}
    </SectionCard>}
    <SimpleModal open={dialog !== null} title={title || ''} onClose={() => setDialog(null)}>
      {dialog && <form onSubmit={save} style={{ display: 'grid', gap: 12 }}>
        <FeedbackBanner error={error} onClear={() => setError('')}/>
        {dialog.kind === 'new' && <FieldGrid form={form} patch={next => setForm(f => ({ ...f, ...next }))} fields={[
          { name: 'type', label: 'Yang dihitung', type: 'select', required: true, options: kinds }, { name: 'notes', label: 'Catatan', wide: true }]}/>}
        {dialog.kind === 'count' && <>
          <p className="erp-hint">Isi jumlah yang benar-benar ada, dalam satuan pakai. Isi 0 bila habis.</p>
          {!!dialog.sheet.counted_in_warehouse?.length && <p className="erp-hint">{dialog.sheet.counted_in_warehouse.join(', ')} tersambung ke gudang. Hitung lewat Stock Opname di Inventory.</p>}
          {!dialog.sheet.items.length && <EmptyState message="Tidak ada barang yang perlu dihitung di sini."/>}
          {dialog.sheet.items.map(i => <label key={i.item_id} style={{ display: 'flex', alignItems: 'center', gap: 10, fontSize: 13 }}>
            <span style={{ flex: 1 }}><strong>{i.name}</strong><Sub><Code>{i.sku}</Code></Sub></span>
            <input required type="number" min="0" step="any" className={inputCls} style={{ width: 120, textAlign: 'right' }} value={String(form[i.item_id] ?? '')} onChange={e => setForm(f => ({ ...f, [i.item_id]: e.target.value }))}/>
            <span style={{ width: 36 }}>{i.unit_of_use}</span></label>)}
        </>}
        {dialog.kind === 'approve' && <p style={{ fontSize: 13 }}>Stok disesuaikan dengan hasil hitung {dialog.row.opname_number} dan tidak bisa dibatalkan.</p>}
        {dialog.kind === 'delete' && <p style={{ fontSize: 13 }}>{dialog.row.opname_number} belum dihitung, jadi stok tidak berubah.</p>}
        <div style={{ display: 'flex', gap: 8, justifyContent: 'flex-end' }}><button type="button" className={btnSecondaryCls} onClick={() => setDialog(null)}>Batal</button>
          <button disabled={busy || (dialog.kind === 'count' && !dialog.sheet.items.length)} className={dialog.kind === 'delete' ? btnDangerCls : btnPrimaryCls}>
            {{ new: 'Buat', count: 'Kirim hasil hitung', approve: 'Setujui', delete: 'Hapus' }[dialog.kind]}</button></div>
      </form>}
    </SimpleModal>
  </SpaShell>;
}

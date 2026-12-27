'use client';

import { useEffect, useState } from 'react';
import { Activity, CheckCircle2, LayoutGrid, List, Pause, Play, ShieldAlert, Square } from 'lucide-react';
import { api, apiErrorMessage } from '@/lib/api';
import LoadingOverlay from '@/components/LoadingOverlay';
import { usePerm } from '@/components/PermissionGate';
import { Code, Field, FieldGrid, Form, Sub } from '../components/CrudPanel';
import { SpaShell, useSpaOutlets } from '../components/SpaShell';
import {
  EmptyState, FeedbackBanner, SectionCard, SimpleModal, StatusBadge, TherapistAvatar, btnPrimaryCls, btnSecondaryCls, btnSmDangerCls, btnSmPrimaryCls, btnSmSecondaryCls,
} from '../components/SpaPrimitives';
import { SpaSession, SpaTherapist, formatIdr } from '../components/spaTypes';
import { localTime } from '../components/outletTime';
import { nameOf, useSpaLists } from '../components/useSpaLists';
import TherapistBoard, { SessionRef } from './TherapistBoard';

type Kind = 'start' | 'pause' | 'resume' | 'finish' | 'abort' | 'decide-abort';
const reasonField: Field = { name: 'reason', label: 'Alasan', type: 'textarea', required: true, wide: true };
const dialogs: Record<string, { title: string; button: string; note?: string; fields: Field[] }> = {
  pause: { title: 'Jeda sesi', button: 'Jeda', fields: [reasonField] },
  finish: { title: 'Selesaikan sesi?', button: 'Selesaikan', note: 'Bahan dipotong dari stok sesuai resep, dan komisi terapis dihitung.', fields: [] },
  abort: { title: 'Hentikan sesi?', button: 'Hentikan', note: 'Sesi tidak bisa dilanjutkan lagi. Manajer lalu menentukan tagihannya.', fields: [reasonField] },
  'decide-abort': { title: 'Putusan sesi yang dihentikan', button: 'Simpan putusan', fields: [
    { name: 'fault', label: 'Penyebab', type: 'select', required: true, options: [{ value: 'CUSTOMER', label: 'Permintaan tamu' }, { value: 'THERAPIST', label: 'Dari pihak terapis' }] },
    { name: 'amount', label: 'Nilai yang ditagih, sebelum pajak (Rp)', type: 'number', required: true },
  ] },
};
const done: Record<Kind, string> = { start: 'Sesi dimulai.', pause: 'Sesi dijeda.', resume: 'Sesi dilanjutkan.', finish: 'Sesi selesai.', abort: 'Sesi dihentikan. Menunggu putusan manajer.', 'decide-abort': 'Putusan disimpan.' };

export default function SpaSessionsPage() {
  const { outlets, selectedOutletId, selectedOutlet, selectOutlet, refreshOutlets } = useSpaOutlets();
  const zone = selectedOutlet?.timezone || 'Asia/Jakarta';
  const { canCreate, canUpdate } = usePerm('/spa-wellness/sessions');
  const [rows, setRows] = useState<SpaSession[] | null>(null);
  const [version, setVersion] = useState(0);
  const [board, setBoard] = useState(true);
  const [dialog, setDialog] = useState<{ kind: Kind; row: SessionRef } | null>(null);
  const [form, setForm] = useState<Form>({});
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const [message, setMessage] = useState('');
  const { lists } = useSpaLists<{ therapists: SpaTherapist[] }>({ therapists: selectedOutletId && 'therapists?outlet_id=' + selectedOutletId });

  useEffect(() => {
    if (!selectedOutletId || board) return;
    let active = true;
    api.get<SpaSession[]>('/spa-wellness/sessions?outlet_id=' + selectedOutletId).then(r => { if (active) setRows(r); })
      .catch(e => { if (active) { setRows([]); setError(apiErrorMessage(e, 'Sesi tidak dapat dimuat.')); } });
    return () => { active = false; };
  }, [selectedOutletId, version, board]);

  async function run(kind: Kind, row: SessionRef, body: object = {}) {
    if (busy) return;
    setBusy(true);
    try {
      await api.post('/spa-wellness/sessions/' + row.id + '/' + kind, body);
      setDialog(null); setError(''); setMessage(done[kind]); setVersion(v => v + 1);
    } catch (e) { setError(apiErrorMessage(e, 'Tidak dapat disimpan.')); }
    setBusy(false);
  }
  const ask = (kind: Kind, row: SessionRef) => { setError(''); setMessage(''); setForm(kind === 'decide-abort' ? { fault: 'CUSTOMER', amount: '0' } : {}); setDialog({ kind, row }); };
  function submit(e: React.FormEvent) {
    e.preventDefault();
    if (!dialog) return;
    const { kind, row } = dialog;
    const byGuest = form.fault === 'CUSTOMER';
    run(kind, row, kind === 'finish' ? { use_recipe_defaults: true, materials: [] }
      : kind === 'decide-abort' ? { fault: form.fault, billed_net_amount: byGuest ? form.amount : null, manager_partial_for_therapist_abort: byGuest ? null : form.amount }
      : { reason: String(form.reason).trim() });
  }

  const view = dialog && dialogs[dialog.kind];
  return <SpaShell title="Status terapis & sesi" subtitle={board ? 'Diperbarui otomatis. Waktu terus dihitung sampai sesi diselesaikan' : 'Dimulai setelah tamu check-in. Sesi tidak bisa diubah atau dihapus'}
    actions={<button type="button" className={btnSecondaryCls} onClick={() => { setRows(null); setBoard(b => !b); }}>{board ? <><List size={14}/> Daftar sesi</> : <><LayoutGrid size={14}/> Papan terapis</>}</button>} outlets={outlets} selectedOutletId={selectedOutletId}
    onSelectOutlet={id => { setRows(null); setDialog(null); selectOutlet(id); }} onRefreshOutlets={refreshOutlets} onRefreshPage={() => setVersion(v => v + 1)}>
    <LoadingOverlay loading={!!selectedOutletId && !board && !rows}/>
    <FeedbackBanner error={dialog ? '' : error} success={message} onClear={() => { setError(''); setMessage(''); }}/>
    {board && selectedOutletId && <TherapistBoard key={selectedOutletId} outletId={selectedOutletId} version={version} busy={busy} canOperate={canCreate || canUpdate}
      onAction={(kind, row) => kind === 'start' || kind === 'resume' ? run(kind, row) : ask(kind, row)}/>}
    {!board && rows && <SectionCard title={'Sesi (' + rows.length + ')'} icon={<Activity size={14}/>} flushTable>
      {!rows.length ? <EmptyState message="Belum ada sesi. Sesi muncul setelah tamu check-in."/> : <table className="erp-table">
        <thead><tr><th>Tamu</th><th>Terapis</th><th>Waktu</th><th style={{ textAlign: 'center' }}>Status</th><th style={{ textAlign: 'right' }}>Aksi</th></tr></thead>
        <tbody>{rows.map(s => { const name = nameOf(lists.therapists, s.therapist_id); return <tr key={s.id}>
          <td><strong>{s.customer_name || '-'}</strong><Sub>{s.service_name} · <Code>{s.booking_number}</Code></Sub></td>
          <td><div style={{ display: 'flex', alignItems: 'center', gap: 8 }}><TherapistAvatar name={name} avatarUrl={lists.therapists.find(t => t.id === s.therapist_id)?.avatar_url} size={30}/><div>{name}{s.role === 'COMPANION' && <Sub>Pendamping</Sub>}</div></div></td>
          <td>{s.start_at ? localTime(s.start_at, zone).replace('T', ' ') + (s.end_at ? ' – ' + localTime(s.end_at, zone).slice(11) : '') : 'Belum dimulai'}<Sub>standar {s.standard_duration_minutes} menit{s.actual_duration_minutes != null && ', nyata ' + s.actual_duration_minutes + ' menit'}</Sub></td>
          <td style={{ textAlign: 'center' }}><StatusBadge status={s.status}/>{s.abort_fault && <Sub>{s.abort_fault === 'CUSTOMER' ? 'Permintaan tamu' : 'Pihak terapis'} · {formatIdr(s.abort_billed_amount)}</Sub>}</td>
          <td><div style={{ display: 'flex', gap: 6, flexWrap: 'wrap', justifyContent: 'flex-end' }}>{(canCreate || canUpdate) && <>
            {s.status === 'READY' && <button type="button" disabled={busy} className={btnSmPrimaryCls} onClick={() => run('start', s)}><Play size={12}/> Mulai</button>}
            {s.status === 'RUNNING' && <>
              <button type="button" className={btnSmPrimaryCls} onClick={() => ask('finish', s)}><CheckCircle2 size={12}/> Selesai</button>
              <button type="button" className={btnSmSecondaryCls} onClick={() => ask('pause', s)}><Pause size={12}/> Jeda</button>
              <button type="button" className={btnSmDangerCls} onClick={() => ask('abort', s)}><Square size={12}/> Hentikan</button></>}
            {s.status === 'PAUSED' && <button type="button" disabled={busy} className={btnSmPrimaryCls} onClick={() => run('resume', s)}><Play size={12}/> Lanjutkan</button>}
            {s.status === 'ABORTED' && !s.abort_fault && <button type="button" className={btnSmPrimaryCls} onClick={() => ask('decide-abort', s)}><ShieldAlert size={12}/> Putusan manajer</button>}
          </>}</div></td>
        </tr>; })}</tbody>
      </table>}
    </SectionCard>}
    <SimpleModal open={dialog !== null} title={view?.title || ''} onClose={() => setDialog(null)}>
      {view && dialog && <form onSubmit={submit} style={{ display: 'grid', gap: 14 }}>
        <FeedbackBanner error={error} onClear={() => setError('')}/>
        <p style={{ fontSize: 13 }}>{dialog.row.customer_name} · {dialog.row.service_name}</p>
        {view.note && <p className="erp-hint">{view.note}</p>}
        {view.fields.length > 0 && <FieldGrid fields={view.fields} form={form} patch={next => setForm(f => ({ ...f, ...next }))}/>}
        <div style={{ display: 'flex', gap: 8, justifyContent: 'flex-end' }}><button type="button" className={btnSecondaryCls} onClick={() => setDialog(null)}>Kembali</button>
          <button disabled={busy} className={btnPrimaryCls}>{view.button}</button></div>
      </form>}
    </SimpleModal>
  </SpaShell>;
}

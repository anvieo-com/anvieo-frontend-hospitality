'use client';

import { useState } from 'react';
import { apiErrorMessage } from '@/lib/api';
import { ErpField, FeedbackBanner, SimpleModal, btnPrimaryCls, btnSecondaryCls, inputCls } from '../components/SpaPrimitives';
import { formatIdr, SpaOutlet, treatmentPrice } from '../components/spaTypes';
import { SlotPicker } from '../components/SlotPicker';
import { CartTreatment } from './posTypes';

/** Atur satu treatment sebelum masuk order. onSave menolak bila server menemukan bentrok atau promo tidak berlaku. */
export function TreatmentSheet({ outlet, item, editing, held, onSave, onClose }: {
  outlet: SpaOutlet;
  item: CartTreatment;
  editing: boolean;
  held: { from: string; to: string }[];
  onSave: (item: CartTreatment) => Promise<void>;
  onClose: () => void;
}) {
  const [draft, setDraft] = useState(item);
  const [ready, setReady] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  async function save(e: React.FormEvent) {
    e.preventDefault();
    if (busy || !ready) return;
    setBusy(true);
    setError('');
    try { await onSave({ ...draft, promo: draft.promo.trim().toUpperCase() }); }
    catch (err) { setError(apiErrorMessage(err, 'Treatment tidak dapat ditambahkan.')); setBusy(false); }
  }
  const { service, choice } = draft;
  return <SimpleModal open width={860} title={service.name} onClose={onClose}>
    <form onSubmit={save} className="pos-sheet">
      <FeedbackBanner error={error} onClear={() => setError('')}/>
      {service.description && <p>{service.description}</p>}
      <SlotPicker outlet={outlet} service={service} value={choice} held={held}
        onChange={next => setDraft(d => ({ ...d, choice: next }))}
        onReady={(ok, names) => { setReady(ok); setDraft(d => ({ ...d, names })); }}/>
      <div className="erp-form-row">
        <ErpField label="Kode promo (opsional)"><input className={inputCls} value={draft.promo} onChange={e => setDraft({ ...draft, promo: e.target.value })}/></ErpField>
        <ErpField label="Catatan untuk terapis (opsional)"><input className={inputCls} value={draft.notes} onChange={e => setDraft({ ...draft, notes: e.target.value })}/></ErpField>
      </div>
      <div className="pos-sheet-foot">
        <div><small>Harga {choice.duration} menit, sebelum pajak dan promo</small><b>{formatIdr(treatmentPrice(service, choice.duration))}</b></div>
        <button type="button" className={btnSecondaryCls} onClick={onClose}>Batal</button>
        <button className={btnPrimaryCls} disabled={busy || !ready}>{busy ? 'Memeriksa jadwal…' : editing ? 'Simpan perubahan' : 'Tambah ke order'}</button>
      </div>
    </form>
  </SimpleModal>;
}

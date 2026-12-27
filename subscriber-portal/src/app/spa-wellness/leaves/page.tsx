'use client';

import { useState } from 'react';
import { CalendarOff, Check, X } from 'lucide-react';
import { api, apiErrorMessage } from '@/lib/api';
import { usePerm } from '@/components/PermissionGate';
import { CrudPanel, Sub } from '../components/CrudPanel';
import { SpaShell, useSpaOutlets } from '../components/SpaShell';
import {
  ErpField, FeedbackBanner, SimpleModal, StatusBadge, btnDangerCls, btnPrimaryCls, btnSecondaryCls, btnSmDangerCls, btnSmPrimaryCls,
} from '../components/SpaPrimitives';
import { SpaTherapist } from '../components/spaTypes';
import { localTime } from '../components/outletTime';
import { asOptions, nameOf, useSpaLists } from '../components/useSpaLists';

interface Leave {
  id: string; therapist_id: string; request_type: string; start_date: string; end_date: string; swap_therapist_id: string | null;
  reason: string; status: string; affected_booking_ids: string[]; rejection_reason: string | null;
}
const types = [{ value: 'CUTI', label: 'Cuti' }, { value: 'IZIN', label: 'Izin' }, { value: 'SAKIT', label: 'Sakit' }, { value: 'TUKAR_SHIFT', label: 'Tukar shift' }];
const open = (l: Leave) => l.status === 'MENUNGGU';

export default function SpaLeavesPage() {
  const { outlets, selectedOutletId, selectedOutlet, selectOutlet, refreshOutlets } = useSpaOutlets();
  const { canUpdate } = usePerm('/spa-wellness/leaves');
  const [version, setVersion] = useState(0);
  const [review, setReview] = useState<{ leave: Leave; approve: boolean } | null>(null);
  const [reason, setReason] = useState('');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const [message, setMessage] = useState('');
  const { lists } = useSpaLists<{ therapists: SpaTherapist[] }>({ therapists: selectedOutletId && 'therapists?outlet_id=' + selectedOutletId });
  const today = localTime(new Date(), selectedOutlet?.timezone || 'Asia/Jakarta').slice(0, 10);

  async function decide(e: React.FormEvent) {
    e.preventDefault();
    if (!review || busy) return;
    setBusy(true);
    try {
      const result = await api.post<{ affected_booking_ids: string[] | null }>('/spa-wellness/leaves/' + review.leave.id + '/review',
        { approve: review.approve, rejection_reason: review.approve ? null : reason.trim() });
      const moved = result.affected_booking_ids?.length || 0;
      setMessage(review.approve ? 'Pengajuan disetujui.' + (moved ? ' ' + moved + ' booking perlu dijadwalkan ulang.' : '') : 'Pengajuan ditolak.');
      setReview(null); setError(''); setVersion(v => v + 1);
    } catch (err) { setError(apiErrorMessage(err, 'Keputusan tidak dapat disimpan.')); }
    setBusy(false);
  }

  const ask = (leave: Leave, approve: boolean) => { setReason(''); setError(''); setReview({ leave, approve }); };
  return <SpaShell title="Cuti dan izin" subtitle="Pengajuan terapis dan keputusannya" outlets={outlets} selectedOutletId={selectedOutletId}
    onSelectOutlet={selectOutlet} onRefreshOutlets={refreshOutlets} onRefreshPage={() => setVersion(v => v + 1)}>
    <FeedbackBanner success={message} onClear={() => setMessage('')}/>
    {selectedOutletId && <CrudPanel<Leave> key={selectedOutletId} resource="leaves" menu="/spa-wellness/leaves" noun="Pengajuan" title="Daftar pengajuan" icon={<CalendarOff size={14}/>}
      version={version} query={{ outlet_id: selectedOutletId }} fixed={{ outlet_id: selectedOutletId }} defaults={{ request_type: 'CUTI', start_date: today, end_date: today }}
      canEdit={open} canRemove={open} removeNote="Pengajuan yang belum diputuskan dihapus dan tidak bisa dikembalikan."
      search={l => nameOf(lists.therapists, l.therapist_id) + ' ' + l.reason}
      fields={[
        { name: 'therapist_id', label: 'Terapis', type: 'select', required: true, options: asOptions(lists.therapists) },
        { name: 'request_type', label: 'Jenis', type: 'select', required: true, options: types },
        { name: 'start_date', label: 'Dari tanggal', type: 'date', required: true },
        { name: 'end_date', label: 'Sampai tanggal', type: 'date', required: true },
        { name: 'swap_therapist_id', label: 'Digantikan oleh', type: 'select', required: true, options: asOptions(lists.therapists), when: f => f.request_type === 'TUKAR_SHIFT' },
        { name: 'reason', label: 'Alasan', type: 'textarea', required: true, wide: true },
      ]}
      rowActions={l => canUpdate && open(l) && <>
        <button type="button" className={btnSmPrimaryCls} onClick={() => ask(l, true)}><Check size={12}/> Setujui</button>
        <button type="button" className={btnSmDangerCls} onClick={() => ask(l, false)}><X size={12}/> Tolak</button>
      </>}
      columns={[
        { label: 'Terapis', render: l => <><strong>{nameOf(lists.therapists, l.therapist_id)}</strong><Sub>{types.find(t => t.value === l.request_type)?.label || l.request_type}
          {l.swap_therapist_id && ' · diganti ' + nameOf(lists.therapists, l.swap_therapist_id)}</Sub></> },
        { label: 'Periode', render: l => l.start_date === l.end_date ? l.start_date : l.start_date + ' s/d ' + l.end_date },
        { label: 'Alasan', render: l => <>{l.reason}{l.rejection_reason && <Sub>Ditolak: {l.rejection_reason}</Sub>}
          {l.affected_booking_ids?.length > 0 && <Sub>{l.affected_booking_ids.length} booking perlu dijadwalkan ulang</Sub>}</> },
        { label: 'Status', align: 'center', render: l => <StatusBadge status={l.status}/> },
      ]}/>}

    <SimpleModal open={review !== null} width={460} title={review?.approve ? 'Setujui pengajuan?' : 'Tolak pengajuan?'} onClose={() => setReview(null)}>
      <form onSubmit={decide} style={{ display: 'grid', gap: 14 }}>
        <FeedbackBanner error={error} onClear={() => setError('')}/>
        <p style={{ fontSize: 13 }}><strong>{nameOf(lists.therapists, review?.leave.therapist_id)}</strong>, {review?.leave.start_date} s/d {review?.leave.end_date}</p>
        {review?.approve
          ? <p className="erp-hint">Jadwal shift pada tanggal itu ikut berubah. Booking yang terdampak ditandai untuk dijadwalkan ulang.</p>
          : <ErpField label="Alasan penolakan *"><textarea required aria-label="Alasan penolakan" rows={3} className="erp-textarea" value={reason} onChange={e => setReason(e.target.value)}/></ErpField>}
        <div style={{ display: 'flex', gap: 8, justifyContent: 'flex-end' }}>
          <button type="button" className={btnSecondaryCls} onClick={() => setReview(null)}>Kembali</button>
          <button disabled={busy || (!review?.approve && !reason.trim())} className={review?.approve ? btnPrimaryCls : btnDangerCls}>{review?.approve ? 'Setujui' : 'Tolak'}</button>
        </div>
      </form>
    </SimpleModal>
  </SpaShell>;
}

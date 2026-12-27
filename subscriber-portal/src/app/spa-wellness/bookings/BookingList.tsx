'use client';

import { useEffect, useMemo, useState } from 'react';
import Link from 'next/link';
import { CalendarCheck, CalendarClock, Plus, ShieldCheck, UserX, XCircle } from 'lucide-react';
import { api, apiErrorMessage } from '@/lib/api';
import LoadingOverlay from '@/components/LoadingOverlay';
import { usePerm } from '@/components/PermissionGate';
import { Code, Field, FieldGrid, Form, Sub } from '../components/CrudPanel';
import { SpaShell, useSpaOutlets } from '../components/SpaShell';
import {
  EmptyState, ErpField, FeedbackBanner, SearchFilterBar, SectionCard, SimpleModal, StatusBadge, TherapistAvatar,
  btnDangerCls, btnPrimaryCls, btnSecondaryCls, btnSmDangerCls, btnSmPrimaryCls, btnSmSecondaryCls, selectCls, statusLabel,
} from '../components/SpaPrimitives';
import { SpaBooking, SpaRoom, SpaService, SpaTherapist, formatIdr } from '../components/spaTypes';
import { localTime } from '../components/outletTime';
import { asOptions, useSpaLists } from '../components/useSpaLists';
import { Slot, VisitForm } from '../components/VisitForm';

type Row = SpaBooking & { customer_name: string | null; customer_phone: string | null; service_name: string | null; therapist_name: string | null; room_name: string | null };
interface Size { id: string; service_id: string | null; size_code: string; multiplier: number; requires_manager_approval_if_upgraded: boolean }
type Kind = 'checkin' | 'noshow' | 'cancel' | 'leave';

const statuses = ['PENDING', 'CONFIRMED', 'CHECKED_IN', 'IN_TREATMENT', 'COMPLETED', 'ABORTED', 'CANCELLED', 'NO_SHOW', 'ABANDONED', 'RESCHEDULED'];
const owing = ['UNPAID', 'DEPOSIT_PAID', 'PARTIALLY_PAID'];
const sessions: Record<string, string> = { REGULER: 'Reguler', PAKET: 'Paket', KOMPENSASI: 'Kompensasi', TRAINING: 'Training', FOLLOW_UP: 'Follow up' };
const paid = (b: Row) => b.net_service_paid + b.retail_paid + b.tax_sc_paid + b.tip_paid;

export function BookingList({ focus }: { focus: string }) {
  const { outlets, selectedOutletId, selectedOutlet, selectOutlet, refreshOutlets } = useSpaOutlets();
  const zone = selectedOutlet?.timezone || 'Asia/Jakarta';
  const { canCreate, canUpdate, canApprove } = usePerm('/spa-wellness/bookings');
  const cashier = usePerm('/spa-wellness/cashier');
  const [rows, setRows] = useState<Row[] | null>(null);
  const [version, setVersion] = useState(0);
  const [status, setStatus] = useState('');
  const [search, setSearch] = useState('');
  const [slot, setSlot] = useState<Slot | null>(null);
  const [action, setAction] = useState<{ kind: Kind; row: Row } | null>(null);
  const [error, setError] = useState('');
  const [message, setMessage] = useState('');
  const here = selectedOutletId && '?outlet_id=' + selectedOutletId;
  const { lists } = useSpaLists<{ therapists: SpaTherapist[]; services: SpaService[]; rooms: SpaRoom[]; sizes: Size[] }>(
    { therapists: here && 'therapists' + here, services: 'services', rooms: here && 'rooms' + here, sizes: 'size-factors' });
  const reload = () => setVersion(v => v + 1);

  useEffect(() => {
    if (!here) return;
    let active = true;
    api.get<Row[]>('/spa-wellness/bookings' + here + '&limit=300' + (focus ? '&booking_id=' + encodeURIComponent(focus) : status ? '&service_status=' + status : ''))
      .then(r => { if (active) { setRows(r); setError(''); } })
      .catch(e => { if (active) { setRows([]); setError(apiErrorMessage(e, 'Booking tidak dapat dimuat.')); } });
    return () => { active = false; };
  }, [here, focus, status, version]);

  const shown = useMemo(() => {
    const q = search.trim().toLowerCase();
    return (rows || []).filter(b => !q || [b.booking_number, b.customer_name, b.customer_phone, b.service_name, b.therapist_name, b.hotel_room_number].join(' ').toLowerCase().includes(q));
  }, [rows, search]);

  async function confirm(row: Row) {
    try { await api.post('/spa-wellness/bookings/' + row.id + '/confirm', {}); setMessage('Booking ' + row.booking_number + ' dikonfirmasi.'); reload(); }
    catch (e) { setError(apiErrorMessage(e, 'Booking tidak dapat dikonfirmasi.')); }
  }
  const move = (b: Row) => setSlot({ start: b.scheduled_start!, therapist: b.therapist_id || undefined, move: {
    id: b.id, booking_number: b.booking_number, service_id: b.service_id, room_id: b.room_id || null, bed_number: b.bed_number,
    companion_therapist_id: b.companion_therapist_id, scheduled_start: b.scheduled_start!, scheduled_end: b.scheduled_end!,
  } });

  return <SpaShell title="Daftar booking" subtitle="Semua booking dan tindakannya" outlets={outlets} selectedOutletId={selectedOutletId}
    onSelectOutlet={id => { setRows(null); setSlot(null); setAction(null); selectOutlet(id); }} onRefreshOutlets={refreshOutlets} onRefreshPage={reload}
    actions={<>
      <Link href="/spa-wellness/bookings" className={btnSecondaryCls}><CalendarCheck size={14}/> Kalender</Link>
      {canCreate && <button type="button" className={btnPrimaryCls} onClick={() => setSlot({ start: new Date(Math.ceil(Date.now() / 900000) * 900000).toISOString() })}><Plus size={14}/> Booking baru</button>}
    </>}>
    <LoadingOverlay loading={!!selectedOutletId && !rows}/>
    <FeedbackBanner error={error} success={message} onClear={() => { setError(''); setMessage(''); }}/>
    {focus ? <div style={{ marginBottom: 12 }}><Link href="/spa-wellness/bookings?view=list" className={btnSecondaryCls}>Tampilkan semua booking</Link></div>
      : <SearchFilterBar search={search} onSearchChange={setSearch} placeholder="Cari nomor, tamu, treatment, atau kamar…">
        <select aria-label="Status booking" className={selectCls} style={{ width: 190 }} value={status} onChange={e => setStatus(e.target.value)}>
          <option value="">Semua status</option>{statuses.map(s => <option key={s} value={s}>{statusLabel(s)}</option>)}</select>
      </SearchFilterBar>}
    {rows && <SectionCard title={'Booking (' + shown.length + ')'} subtitle={rows.length === 300 ? '300 jadwal paling akhir. Pakai filter status untuk mencari yang lain.' : undefined} icon={<CalendarCheck size={14}/>} flushTable>
      {!shown.length ? <EmptyState message="Tidak ada booking yang cocok."/> : <table className="erp-table">
        <thead><tr><th>Tamu</th><th>Treatment</th><th>Jadwal</th><th style={{ textAlign: 'center' }}>Status</th><th style={{ textAlign: 'right' }}>Tagihan</th><th style={{ textAlign: 'right' }}>Aksi</th></tr></thead>
        <tbody>{shown.map(b => {
          const early = ['PENDING', 'CONFIRMED'].includes(b.service_status);
          const due = owing.includes(b.payment_status) && ['PENDING', 'CONFIRMED', 'CHECKED_IN', 'IN_TREATMENT', 'COMPLETED'].includes(b.service_status);
          const act = (kind: Kind) => () => setAction({ kind, row: b });
          return <tr key={b.id}>
            <td><strong>{b.customer_name || '-'}</strong><Sub><Code>{b.booking_number}</Code>{b.hotel_room_number && ' · Kamar ' + b.hotel_room_number}</Sub></td>
            <td>{b.service_name || '-'}<Sub>{sessions[b.session_type] || b.session_type}{b.size_code && b.service_status !== 'PENDING' && b.service_status !== 'CONFIRMED' && ' · ukuran ' + b.size_code}</Sub></td>
            <td><div style={{ display: 'flex', gap: 8, alignItems: 'center' }}><TherapistAvatar name={b.therapist_name || '-'} avatarUrl={lists.therapists.find(t => t.id === b.therapist_id)?.avatar_url} size={30}/>
              <div>{b.scheduled_start && localTime(b.scheduled_start, zone).replace('T', ' ')}{b.scheduled_end && ' – ' + localTime(b.scheduled_end, zone).slice(11)}
                <Sub>{b.therapist_name || 'Terapis belum dipilih'} · {b.room_name || 'tanpa ruangan'}, bed {b.bed_number}</Sub></div></div></td>
            <td style={{ textAlign: 'center' }}><div style={{ display: 'grid', gap: 4, justifyItems: 'center' }}><StatusBadge status={b.service_status}/><StatusBadge status={b.payment_status}/>{b.needs_replan && <span className="chip chip-warning">Perlu dijadwalkan ulang</span>}</div></td>
            <td style={{ textAlign: 'right' }}><strong>{formatIdr(b.snapshot_total_payable)}</strong>{paid(b) > 0 && <Sub>dibayar {formatIdr(paid(b))}</Sub>}</td>
            <td><div style={{ display: 'flex', gap: 6, flexWrap: 'wrap', justifyContent: 'flex-end' }}>
              {cashier.canCreate && due && <Link href={'/spa-wellness/cashier?booking=' + b.id} className={btnSmPrimaryCls}>Bayar</Link>}
              {canUpdate && b.service_status === 'PENDING' && <button type="button" className={btnSmSecondaryCls} onClick={() => confirm(b)}>Konfirmasi</button>}
              {canUpdate && early && <>
                <button type="button" className={btnSmPrimaryCls} onClick={act('checkin')}><ShieldCheck size={12}/> Check-in</button>
                {owing.includes(b.payment_status) && b.scheduled_start && b.scheduled_end && <button type="button" className={btnSmSecondaryCls} onClick={() => move(b)}><CalendarClock size={12}/> Pindah</button>}
                {b.service_status === 'CONFIRMED' && <button type="button" className={btnSmSecondaryCls} onClick={act('noshow')}><UserX size={12}/> Tidak datang</button>}
                <button type="button" className={btnSmDangerCls} onClick={act('cancel')}><XCircle size={12}/> Batalkan</button>
              </>}
              {canUpdate && b.service_status === 'CHECKED_IN' && <button type="button" className={btnSmDangerCls} onClick={act('leave')}>Tamu pergi</button>}
            </div></td>
          </tr>;
        })}</tbody>
      </table>}
    </SectionCard>}
    {slot && selectedOutlet && <VisitForm outlet={selectedOutlet} slot={slot} onClose={() => setSlot(null)} onSaved={(_, __, number) => { setSlot(null); setMessage('Booking ' + number + ' tersimpan.'); reload(); }}/>}
    {action && <ActionDialog {...action} lists={lists} canApprove={canApprove} onClose={() => setAction(null)} onDone={text => { setAction(null); setMessage(text); reload(); }}/>}
  </SpaShell>;
}

function ActionDialog({ kind, row, lists, canApprove, onClose, onDone }: {
  kind: Kind; row: Row; lists: { therapists: SpaTherapist[]; services: SpaService[]; rooms: SpaRoom[]; sizes: Size[] }; canApprove: boolean; onClose: () => void; onDone: (message: string) => void;
}) {
  const service = lists.services.find(s => s.id === row.service_id);
  // Ukuran khusus treatment mengalahkan ukuran umum dengan kode yang sama.
  const sizes = [...new Map(lists.sizes.filter(s => !s.service_id || s.service_id === row.service_id).sort((a, b) => Number(!!a.service_id) - Number(!!b.service_id)).map(s => [s.size_code, s])).values()];
  const [form, setForm] = useState<Form>({ size: 'M', therapist: row.therapist_id || '', room: row.room_id || '' });
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const size = service?.requires_size_factor ? sizes.find(s => s.size_code === form.size) : undefined;
  const bySession = ['KOMPENSASI', 'TRAINING'].includes(row.session_type);
  const needsManager = kind === 'checkin' && (bySession || Boolean(size?.requires_manager_approval_if_upgraded));
  const money = paid(row) > 0;
  const text = {
    checkin: ['Check-in ' + (row.customer_name || row.booking_number), 'Check-in', 'Tamu sudah check-in.', ''],
    noshow: ['Tamu tidak datang?', 'Tandai tidak datang', 'Booking ditandai tidak datang.', 'Uang muka hangus sesuai persentase di treatment. Jamnya ditawarkan ke daftar tunggu.'],
    cancel: ['Batalkan booking?', 'Batalkan booking', 'Booking dibatalkan.' + (money ? ' Pengembalian uangnya diajukan di menu Refund.' : ''), money ? 'Sudah dibayar ' + formatIdr(paid(row)) + '. Pembatalan tidak mengembalikan uang; ajukan di menu Refund.' : 'Jamnya ditawarkan ke daftar tunggu.'],
    leave: ['Tamu pergi sebelum treatment?', 'Simpan', 'Kepergian tamu dicatat.', money ? 'Sudah dibayar ' + formatIdr(paid(row)) + '. Pengembaliannya diajukan di menu Refund.' : ''],
  }[kind];
  const fields: Field[] = kind === 'checkin' ? [
    { name: 'therapist', label: 'Terapis', type: 'select', required: true, options: asOptions(lists.therapists.filter(t => t.id !== row.companion_therapist_id)) },
    { name: 'room', label: 'Ruangan', type: 'select', required: true, options: asOptions(lists.rooms) },
    ...(service?.requires_size_factor ? [{ name: 'size', label: 'Ukuran tamu', type: 'select', required: true, options: sizes.map(s => ({ value: s.size_code, label: s.size_code + ' · bahan ' + s.multiplier + '×' })) } as Field] : []),
    ...(row.session_type === 'PAKET' ? [{ name: 'package', label: 'Tamu setuju satu sesi paketnya dipakai', type: 'checkbox' } as Field] : []),
  ] : kind === 'noshow' ? [] : [
    { name: 'reason', label: 'Alasan', type: 'textarea', required: true, wide: true },
    ...(kind === 'leave' ? [{ name: 'prepared', label: 'Ruangan sudah disiapkan untuk tamu ini', type: 'checkbox' } as Field] : []),
  ];

  async function save(e: React.FormEvent) {
    e.preventDefault();
    if (busy) return;
    setBusy(true);
    try {
      const url = '/spa-wellness/bookings/' + row.id + '/';
      if (kind === 'checkin') await api.post(url + 'checkin', {
        size_code: form.size || 'M', therapist_id: form.therapist, room_id: form.room, package_customer_confirmed: Boolean(form.package),
        // Server memakai akun yang sedang login sebagai pemberi persetujuan.
        manager_approved_by: bySession ? row.id : null, size_upgrade_approved_by: size?.requires_manager_approval_if_upgraded ? row.id : null,
      });
      else if (kind === 'noshow') await api.post(url + 'noshow', {});
      else if (kind === 'cancel') await api.post(url + 'cancel', { reason: String(form.reason).trim() });
      else await api.post(url + 'leave-after-checkin', { reason: String(form.reason).trim(), room_prepared: Boolean(form.prepared) });
      onDone(text[2]);
    } catch (err) { setError(apiErrorMessage(err, 'Tidak dapat disimpan.')); setBusy(false); }
  }

  return <SimpleModal open title={text[0]} onClose={onClose}>
    <form onSubmit={save} style={{ display: 'grid', gap: 14 }}>
      <FeedbackBanner error={error} onClear={() => setError('')}/>
      <p style={{ fontSize: 13 }}>{row.booking_number} · {row.service_name}</p>
      {text[3] && <p className="erp-hint">{text[3]}</p>}
      {fields.length > 0 && <FieldGrid fields={fields} form={form} patch={next => setForm(f => ({ ...f, ...next }))}/>}
      {needsManager && <ErpField label="Persetujuan manajer"><p className="erp-hint">{canApprove ? 'Check-in ini tercatat atas persetujuan Anda.' : 'Check-in ini harus dilakukan oleh akun yang punya hak Approve pada menu Booking.'}</p></ErpField>}
      <div style={{ display: 'flex', gap: 8, justifyContent: 'flex-end' }}><button type="button" className={btnSecondaryCls} onClick={onClose}>Kembali</button>
        <button disabled={busy || (needsManager && !canApprove) || (row.session_type === 'PAKET' && kind === 'checkin' && !form.package)} className={kind === 'checkin' ? btnPrimaryCls : btnDangerCls}>{busy ? 'Menyimpan…' : text[1]}</button></div>
    </form>
  </SimpleModal>;
}

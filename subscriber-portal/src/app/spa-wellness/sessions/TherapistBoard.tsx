'use client';

import { useEffect, useState } from 'react';
import { ArrowRight, BedDouble, CheckCircle2, Clock, Coffee, LogOut, Pause, Play, Power, Square, X } from 'lucide-react';
import { api, apiErrorMessage } from '@/lib/api';
import LoadingOverlay from '@/components/LoadingOverlay';
import { instant, localTime } from '../components/outletTime';
import {
  EmptyState, ErpField, FeedbackBanner, SimpleModal, TherapistAvatar, btnPrimaryCls, btnSecondaryCls, btnSmDangerCls, btnSmPrimaryCls, btnSmSecondaryCls, inputCls, selectCls,
} from '../components/SpaPrimitives';
import './board.css';

export type SessionAction = 'start' | 'pause' | 'resume' | 'finish' | 'abort';
export interface SessionRef { id: string; customer_name?: string | null; service_name?: string | null }
interface Visit {
  booking_id: string; booking_number: string; customer_name: string | null; service_name: string | null; hotel_room_number: string | null;
  room_name: string | null; bed_number: number; is_couple: boolean; partner_name: string | null; scheduled_start: string; scheduled_end: string; session_id: string | null;
}
interface Current extends Visit {
  session_id: string; status: 'RUNNING' | 'PAUSED'; start_at: string; duration_minutes: number; paused_started_at: string | null; paused_total_seconds: number;
}
interface Card {
  id: string; name: string; avatar_url: string | null; level: string | null; status: 'RUNNING' | 'PAUSED' | 'READY' | 'BREAK' | 'FREE' | 'NOT_STARTED' | 'OVER' | 'ENDED' | 'OFF';
  shift_start: string | null; shift_end: string | null; break_end: string | null; current: Current | null; queue: (Visit & { arrived: boolean })[];
  next_breaks: { start: string; end: string; reason: string | null }[]; working: boolean; is_me: boolean;
  work_started_at: string | null; work_ended_at: string | null; worked_seconds: number; treated_seconds: number;
  guests_today: number; guests_finished: number;
}
type Duty = 'start' | 'break' | 'resume' | 'cancel_break' | 'end';
interface Board { server_time: string; timezone: string; my_therapist_id: string | null; therapists: Card[] }

const label: Record<Card['status'], string> = { RUNNING: 'Melayani', PAUSED: 'Dijeda', READY: 'Tamu menunggu', BREAK: 'Istirahat', FREE: 'Siap menerima tamu', NOT_STARTED: 'Belum mulai kerja', OVER: 'Shift berakhir', ENDED: 'Selesai kerja', OFF: 'Tidak ada shift' };
const order: Card['status'][] = ['RUNNING', 'PAUSED', 'READY', 'FREE', 'BREAK', 'NOT_STARTED', 'OVER', 'ENDED', 'OFF'];
/** Sisa detik; negatif berarti lewat waktu. Selama dijeda hitungannya berhenti. */
const secondsLeft = (c: Current, now: number) => {
  const until = c.paused_started_at ? Date.parse(c.paused_started_at) : now;
  return c.duration_minutes * 60 - Math.floor((until - Date.parse(c.start_at)) / 1000) + c.paused_total_seconds;
};
const digits = (seconds: number) => {
  const s = Math.abs(seconds), h = Math.floor(s / 3600);
  return [...(h ? [h] : []), Math.floor(s % 3600 / 60), s % 60].map(n => String(n).padStart(2, '0')).join(':');
};
const until = (minutes: number) => minutes < 60 ? minutes + ' menit' : Math.floor(minutes / 60) + ' jam' + (minutes % 60 ? ' ' + minutes % 60 + ' menit' : '');

const hours = (seconds: number) => { const m = Math.floor(seconds / 60); return m < 60 ? m + ' mnt' : Math.floor(m / 60) + 'j ' + String(m % 60).padStart(2, '0') + 'm'; };
const doneText: Record<Duty, string> = { start: 'Mulai kerja. Booking baru sekarang bisa masuk.', break: 'Istirahat tersimpan. Jam itu tidak bisa dibooking.', resume: 'Kembali bekerja. Booking baru bisa masuk lagi.', cancel_break: 'Istirahat dibatalkan.', end: 'Selesai kerja. Terima kasih untuk hari ini.' };

export default function TherapistBoard({ outletId, version, busy, canOperate, onAction }: {
  outletId: string; version: number; busy: boolean; canOperate: boolean; onAction: (kind: SessionAction, row: SessionRef) => void;
}) {
  const [data, setData] = useState<Board | null>(null);
  const [error, setError] = useState('');
  // Jam server dipakai supaya hitungan sama di semua layar walau jam perangkat meleset.
  const [offset, setOffset] = useState(0);
  const [clock, setClock] = useState(() => Date.now());
  const [reload, setReload] = useState(0);
  const [saving, setSaving] = useState(false);
  const [message, setMessage] = useState('');
  const [dialog, setDialog] = useState<{ kind: 'break' | 'end'; card: Card } | null>(null);
  const [form, setForm] = useState({ from: '', until: '', reason: 'Istirahat' });

  useEffect(() => {
    let active = true;
    const load = () => api.get<Board>('/spa-wellness/sessions/board?outlet_id=' + outletId).then(r => {
      if (!active) return;
      setData(r); setOffset(Date.parse(r.server_time) - Date.now()); setError('');
    }).catch(e => { if (active) setError(apiErrorMessage(e, 'Status terapis tidak dapat dimuat.')); });
    load();
    const timer = setInterval(() => { if (!document.hidden) load(); }, 15000);
    const back = () => { if (!document.hidden) load(); };
    document.addEventListener('visibilitychange', back);
    return () => { active = false; clearInterval(timer); document.removeEventListener('visibilitychange', back); };
  }, [outletId, version, reload]);
  useEffect(() => {
    const timer = setInterval(() => setClock(Date.now()), 1000);
    return () => clearInterval(timer);
  }, []);

  const now = clock + offset;
  const zone = data?.timezone || 'Asia/Jakarta';
  const time = (value: string | number) => localTime(new Date(value), zone).slice(11);
  const today = localTime(new Date(now), zone).slice(0, 10);
  async function duty(action: Duty, card: Card, body: object = {}) {
    if (saving) return;
    setSaving(true); setError('');
    try {
      await api.post('/spa-wellness/sessions/duty/' + card.id, { action, ...body });
      setDialog(null); setMessage(card.name + ': ' + doneText[action]); setReload(n => n + 1);
    } catch (e) { setError(apiErrorMessage(e, 'Status kerja tidak dapat disimpan.')); }
    setSaving(false);
  }
  const ask = (kind: 'break' | 'end', card: Card) => { setError(''); setMessage(''); setForm({ from: '', until: time(now + 30 * 60000), reason: 'Istirahat' }); setDialog({ kind, card }); };
  function submit(e: React.FormEvent) {
    e.preventDefault();
    if (!dialog) return;
    if (dialog.kind === 'end') { duty('end', dialog.card); return; }
    try {
      duty('break', dialog.card, { start_at: form.from ? instant(today + 'T' + form.from, zone) : null, end_at: instant(today + 'T' + form.until, zone), reason: form.reason });
    } catch { setError('Isi jam istirahat dengan benar.'); }
  }
  const place = (v: Visit) => (v.room_name || 'Ruang belum dipilih') + (v.is_couple ? ' · 2 bed' : v.room_name ? ' · Bed ' + v.bed_number : '');
  const cards = [...(data?.therapists || [])].sort((a, b) => Number(b.is_me) - Number(a.is_me) || order.indexOf(a.status) - order.indexOf(b.status));
  const late = cards.filter(c => c.current && secondsLeft(c.current, now) < 0).length;
  const count = (...s: Card['status'][]) => cards.filter(c => s.includes(c.status)).length;

  if (!data) return error ? <FeedbackBanner error={error} onClear={() => setError('')}/> : <LoadingOverlay loading/>;
  return <>
    <FeedbackBanner error={dialog ? '' : error} success={message} onClear={() => { setError(''); setMessage(''); }}/>
    <div className="erp-card spa-board-sum">
      <div><strong>{count('RUNNING', 'PAUSED')}</strong> sedang melayani</div>
      <div className={late ? 'late' : ''}><strong>{late}</strong> lewat waktu</div>
      <div><strong>{count('READY')}</strong> tamu menunggu dimulai</div>
      <div><strong>{count('FREE')}</strong> siap menerima tamu</div>
      <div><strong>{count('BREAK')}</strong> istirahat</div>
      <div><strong>{cards.reduce((n, c) => n + c.guests_today, 0)}</strong> tamu ditangani hari ini</div>
    </div>
    {!cards.length ? <EmptyState message="Belum ada terapis aktif di outlet ini."/> : <div className="spa-board">{cards.map(c => {
      const cur = c.current, left = cur ? secondsLeft(cur, now) : 0, over = !!cur && left < 0;
      const mayEdit = canOperate && (!data.my_therapist_id || c.is_me), rest = c.break_end ? Math.max(0, Math.floor((Date.parse(c.break_end) - now) / 1000)) : 0;
      const next = c.queue[0], wait = next ? Math.round((Date.parse(next.scheduled_start) - now) / 60000) : 0;
      return <article key={c.id} className={'erp-card spa-person ' + c.status + (over ? ' late' : '')}>
        <header>
          <TherapistAvatar name={c.name} avatarUrl={c.avatar_url} size={52}/>
          <div><h3>{c.name}{c.is_me && ' (Anda)'}</h3><p>{[c.level, c.shift_start && c.shift_end ? time(c.shift_start) + ' – ' + time(c.shift_end) : 'Tidak ada shift'].filter(Boolean).join(' · ')}</p>
            <span className="spa-state">{over ? 'Lewat waktu' : label[c.status]}</span></div>
        </header>
        {cur ? <section className="spa-now">
          <div className="spa-timer" role="timer">{over ? '+' : ''}{digits(left)}<small>{cur.status === 'PAUSED' ? 'dijeda' : over ? 'lewat dari waktu' : 'tersisa'}</small></div>
          <div className="spa-progress"><i className="dark-keep-bg" style={{ width: Math.min(100, Math.max(0, 100 - left / (cur.duration_minutes * 60) * 100)) + '%' }}/></div>
          <strong>{cur.customer_name || 'Tamu'}{cur.hotel_room_number && ' · Kamar ' + cur.hotel_room_number}</strong>
          <p>{cur.service_name}{cur.partner_name && ' · bersama ' + cur.partner_name}</p>
          <p><BedDouble size={13}/> {place(cur)}</p>
          <p><Clock size={13}/> Mulai {time(cur.start_at)} · {cur.duration_minutes} menit · selesai {time(new Date(now + left * 1000).toISOString())}</p>
        </section> : c.status === 'BREAK' ? <section className="spa-now">
          <div className="spa-timer" role="timer">{digits(rest)}<small>sisa istirahat</small></div>
          <p><Coffee size={13}/> Sampai {time(c.break_end!)}. Tidak bisa dibooking di jam ini.</p>
        </section> : <section className="spa-now idle">
          {c.status === 'READY' ? 'Tamu sudah check-in, sesi belum dimulai.'
            : c.status === 'NOT_STARTED' ? 'Belum menerima booking baru sampai menekan Mulai kerja.'
            : c.status === 'OVER' ? 'Jam shift sudah lewat. Tekan Selesai kerja supaya jam kerjanya berhenti dihitung.'
            : c.status === 'ENDED' ? 'Selesai kerja pukul ' + time(c.work_ended_at!) + '.'
            : c.status === 'OFF' ? 'Tidak ada jadwal kerja saat ini.' : 'Menunggu tamu. Booking baru masuk ke sini.'}
        </section>}
        <section className="spa-next">
          <small>Tamu berikutnya{c.queue.length > 1 && ' (+' + (c.queue.length - 1) + ' lagi)'}</small>
          {next ? <><strong>{time(next.scheduled_start)} · {next.customer_name || 'Tamu'}</strong>
            <p>{next.service_name} · {place(next)}</p>
            <p className={wait < 0 ? 'late' : ''}><ArrowRight size={12}/> {next.arrived ? 'Sudah check-in, ' : ''}{wait > 0 ? 'mulai ' + until(wait) + ' lagi' : wait < 0 ? 'terlambat ' + until(-wait) + ' dari jadwal' : 'mulai sekarang'}</p></> : <p>Tidak ada booking lagi hari ini.</p>}
          {c.next_breaks.map(b => <p key={b.start}><Coffee size={12}/> {b.reason || 'Istirahat'} {time(b.start)} – {time(b.end)}
            {mayEdit && <button type="button" className="spa-x" disabled={saving} title="Batalkan istirahat" aria-label={'Batalkan istirahat ' + time(b.start)} onClick={() => duty('cancel_break', c, { start_at: b.start })}><X size={12}/></button>}</p>)}
        </section>
        <dl className="spa-stats">
          <div title={c.work_started_at ? 'Mulai kerja ' + time(c.work_started_at) + ', istirahat tidak dihitung' : 'Belum mulai kerja'}><dt>Jam kerja</dt><dd>{hours(c.worked_seconds)}</dd></div>
          <div title="Waktu melayani tamu, jeda tidak dihitung"><dt>Melayani</dt><dd>{hours(c.treated_seconds)}</dd></div>
          <div title={c.guests_finished + ' selesai, ' + (c.guests_today - c.guests_finished) + ' sedang dilayani'}><dt>Tamu hari ini</dt><dd>{c.guests_today}</dd></div>
        </dl>
        {mayEdit && (c.current || c.working || c.status === 'NOT_STARTED' || c.status === 'ENDED' || next?.session_id) && <footer>
            {cur && <button type="button" disabled={busy} className={btnSmPrimaryCls} onClick={() => onAction('finish', { ...cur, id: cur.session_id })}><CheckCircle2 size={12}/> Selesai</button>}
            {cur?.status === 'RUNNING' && <button type="button" disabled={busy} className={btnSmSecondaryCls} onClick={() => onAction('pause', { ...cur, id: cur.session_id })}><Pause size={12}/> Jeda</button>}
            {cur?.status === 'PAUSED' && <button type="button" disabled={busy} className={btnSmSecondaryCls} onClick={() => onAction('resume', { ...cur, id: cur.session_id })}><Play size={12}/> Lanjutkan</button>}
            {cur && <button type="button" disabled={busy} className={btnSmDangerCls} title="Hentikan sesi" aria-label="Hentikan sesi" onClick={() => onAction('abort', { ...cur, id: cur.session_id })}><Square size={12}/></button>}
            {!cur && next?.session_id && <button type="button" disabled={busy} className={btnSmPrimaryCls} onClick={() => onAction('start', { ...next, id: next.session_id! })}><Play size={12}/> Mulai tamu</button>}
            {c.status === 'NOT_STARTED' && <button type="button" disabled={saving} className={btnSmPrimaryCls} onClick={() => duty('start', c)}><Power size={12}/> Mulai kerja</button>}
            {c.status === 'ENDED' && <button type="button" disabled={saving} className={btnSmSecondaryCls} onClick={() => duty('start', c)}><Power size={12}/> Kerja lagi</button>}
            {c.status === 'BREAK' && <button type="button" disabled={saving} className={btnSmPrimaryCls} onClick={() => duty('resume', c)}><Power size={12}/> Kembali bekerja</button>}
            {c.working && c.status !== 'BREAK' && c.status !== 'OVER' && <button type="button" disabled={saving} className={btnSmSecondaryCls} onClick={() => ask('break', c)}><Coffee size={12}/> Istirahat</button>}
            {c.working && !cur && c.status !== 'READY' && <button type="button" disabled={saving} className={btnSmSecondaryCls} onClick={() => ask('end', c)}><LogOut size={12}/> Selesai kerja</button>}
        </footer>}
      </article>;
    })}</div>}
    <SimpleModal open={dialog !== null} title={dialog?.kind === 'end' ? 'Selesai kerja hari ini?' : 'Atur jam istirahat'} onClose={() => setDialog(null)} width={460}>
      {dialog && <form onSubmit={submit} style={{ display: 'grid', gap: 14 }}>
        <FeedbackBanner error={error} onClear={() => setError('')}/>
        {dialog.kind === 'end' ? <p style={{ fontSize: 13, lineHeight: '20px' }}>{dialog.card.name} tidak akan menerima booking lagi hari ini. Jam kerja sejauh ini {hours(dialog.card.worked_seconds)}, {dialog.card.guests_today} tamu.</p> : <>
          <div className="erp-form-row">
            <ErpField label="Mulai" hint="Kosongkan untuk mulai sekarang"><input type="time" className={inputCls} aria-label="Mulai istirahat" value={form.from} onChange={e => setForm(f => ({ ...f, from: e.target.value }))}/></ErpField>
            <ErpField label="Sampai *"><input type="time" required className={inputCls} aria-label="Istirahat sampai" value={form.until} onChange={e => setForm(f => ({ ...f, until: e.target.value }))}/></ErpField>
          </div>
          <div role="group" aria-label="Lama istirahat" style={{ display: 'flex', gap: 6, flexWrap: 'wrap' }}>{[15, 30, 45, 60].map(m => <button key={m} type="button" className={btnSmSecondaryCls}
            onClick={() => setForm(f => ({ ...f, until: time((f.from ? Date.parse(instant(today + 'T' + f.from, zone)) : now) + m * 60000) }))}>{m} menit</button>)}</div>
          <ErpField label="Keperluan"><select className={selectCls} aria-label="Keperluan" value={form.reason} onChange={e => setForm(f => ({ ...f, reason: e.target.value }))}>
            {['Istirahat', 'Makan', 'Salat', 'Keperluan pribadi'].map(r => <option key={r}>{r}</option>)}</select></ErpField>
          <p className="erp-hint">Tamu tidak bisa memilih {dialog.card.name} pukul {form.from || 'sekarang'} – {form.until || '…'}. Setelah itu booking terbuka lagi otomatis.</p>
        </>}
        <div style={{ display: 'flex', gap: 8, justifyContent: 'flex-end' }}><button type="button" className={btnSecondaryCls} onClick={() => setDialog(null)}>Kembali</button>
          <button disabled={saving} className={btnPrimaryCls}>{dialog.kind === 'end' ? 'Ya, selesai kerja' : 'Simpan istirahat'}</button></div>
      </form>}
    </SimpleModal>
  </>;
}

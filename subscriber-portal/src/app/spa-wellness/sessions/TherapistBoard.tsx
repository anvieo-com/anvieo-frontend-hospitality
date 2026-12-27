'use client';

import { useEffect, useState } from 'react';
import { ArrowRight, BedDouble, CheckCircle2, Clock, Pause, Play, Square } from 'lucide-react';
import { api, apiErrorMessage } from '@/lib/api';
import LoadingOverlay from '@/components/LoadingOverlay';
import { localTime } from '../components/outletTime';
import { EmptyState, FeedbackBanner, TherapistAvatar, btnSmDangerCls, btnSmPrimaryCls, btnSmSecondaryCls } from '../components/SpaPrimitives';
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
  id: string; name: string; avatar_url: string | null; level: string | null; status: 'RUNNING' | 'PAUSED' | 'READY' | 'BREAK' | 'FREE' | 'OFF';
  shift_start: string | null; shift_end: string | null; break_end: string | null; current: Current | null; queue: (Visit & { arrived: boolean })[];
  guests_today: number; guests_finished: number; minutes_finished: number;
}
interface Board { server_time: string; timezone: string; therapists: Card[] }

const label: Record<Card['status'], string> = { RUNNING: 'Melayani', PAUSED: 'Dijeda', READY: 'Tamu menunggu', BREAK: 'Istirahat', FREE: 'Kosong', OFF: 'Tidak bertugas' };
const order: Card['status'][] = ['RUNNING', 'PAUSED', 'READY', 'FREE', 'BREAK', 'OFF'];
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

export default function TherapistBoard({ outletId, version, busy, canOperate, onAction }: {
  outletId: string; version: number; busy: boolean; canOperate: boolean; onAction: (kind: SessionAction, row: SessionRef) => void;
}) {
  const [data, setData] = useState<Board | null>(null);
  const [error, setError] = useState('');
  // Jam server dipakai supaya hitungan sama di semua layar walau jam perangkat meleset.
  const [offset, setOffset] = useState(0);
  const [clock, setClock] = useState(() => Date.now());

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
  }, [outletId, version]);
  useEffect(() => {
    const timer = setInterval(() => setClock(Date.now()), 1000);
    return () => clearInterval(timer);
  }, []);

  const now = clock + offset;
  const time = (value: string) => localTime(value, data?.timezone || 'Asia/Jakarta').slice(11);
  const place = (v: Visit) => (v.room_name || 'Ruang belum dipilih') + (v.is_couple ? ' · 2 bed' : v.room_name ? ' · Bed ' + v.bed_number : '');
  const cards = [...(data?.therapists || [])].sort((a, b) => order.indexOf(a.status) - order.indexOf(b.status));
  const late = cards.filter(c => c.current && secondsLeft(c.current, now) < 0).length;
  const count = (...s: Card['status'][]) => cards.filter(c => s.includes(c.status)).length;

  if (!data) return error ? <FeedbackBanner error={error} onClear={() => setError('')}/> : <LoadingOverlay loading/>;
  return <>
    <FeedbackBanner error={error} onClear={() => setError('')}/>
    <div className="erp-card spa-board-sum">
      <div><strong>{count('RUNNING', 'PAUSED')}</strong> sedang melayani</div>
      <div className={late ? 'late' : ''}><strong>{late}</strong> lewat waktu</div>
      <div><strong>{count('READY')}</strong> tamu menunggu dimulai</div>
      <div><strong>{count('FREE')}</strong> terapis kosong</div>
      <div><strong>{cards.reduce((n, c) => n + c.guests_today, 0)}</strong> tamu ditangani hari ini</div>
    </div>
    {!cards.length ? <EmptyState message="Belum ada terapis aktif di outlet ini."/> : <div className="spa-board">{cards.map(c => {
      const cur = c.current, left = cur ? secondsLeft(cur, now) : 0, over = !!cur && left < 0;
      const next = c.queue[0], wait = next ? Math.round((Date.parse(next.scheduled_start) - now) / 60000) : 0;
      return <article key={c.id} className={'erp-card spa-person ' + c.status + (over ? ' late' : '')}>
        <header>
          <TherapistAvatar name={c.name} avatarUrl={c.avatar_url} size={52}/>
          <div><h3>{c.name}</h3><p>{[c.level, c.shift_start && c.shift_end ? time(c.shift_start) + ' – ' + time(c.shift_end) : 'Tidak ada shift'].filter(Boolean).join(' · ')}</p>
            <span className="spa-state">{over ? 'Lewat waktu' : label[c.status]}</span></div>
        </header>
        {cur ? <section className="spa-now">
          <div className="spa-timer" role="timer">{over ? '+' : ''}{digits(left)}<small>{cur.status === 'PAUSED' ? 'dijeda' : over ? 'lewat dari waktu' : 'tersisa'}</small></div>
          <div className="spa-progress"><i className="dark-keep-bg" style={{ width: Math.min(100, Math.max(0, 100 - left / (cur.duration_minutes * 60) * 100)) + '%' }}/></div>
          <strong>{cur.customer_name || 'Tamu'}{cur.hotel_room_number && ' · Kamar ' + cur.hotel_room_number}</strong>
          <p>{cur.service_name}{cur.partner_name && ' · bersama ' + cur.partner_name}</p>
          <p><BedDouble size={13}/> {place(cur)}</p>
          <p><Clock size={13}/> Mulai {time(cur.start_at)} · {cur.duration_minutes} menit · selesai {time(new Date(now + left * 1000).toISOString())}</p>
        </section> : <section className="spa-now idle">
          {c.status === 'READY' ? 'Tamu sudah check-in, sesi belum dimulai.' : c.status === 'BREAK' ? 'Istirahat sampai ' + time(c.break_end!) + '.' : c.status === 'OFF' ? 'Tidak sedang dalam jam shift.' : 'Siap menerima tamu.'}
        </section>}
        <section className="spa-next">
          <small>Tamu berikutnya{c.queue.length > 1 && ' (+' + (c.queue.length - 1) + ' lagi)'}</small>
          {next ? <><strong>{time(next.scheduled_start)} · {next.customer_name || 'Tamu'}</strong>
            <p>{next.service_name} · {place(next)}</p>
            <p className={wait < 0 ? 'late' : ''}><ArrowRight size={12}/> {next.arrived ? 'Sudah check-in, ' : ''}{wait > 0 ? 'mulai ' + until(wait) + ' lagi' : wait < 0 ? 'terlambat ' + until(-wait) + ' dari jadwal' : 'mulai sekarang'}</p></> : <p>Tidak ada booking lagi hari ini.</p>}
        </section>
        <footer>
          <span title={c.guests_finished + ' selesai, ' + (c.guests_today - c.guests_finished) + ' sedang dilayani'}><strong>{c.guests_today}</strong> tamu hari ini{c.minutes_finished > 0 && ' · ' + until(c.minutes_finished)}</span>
          {canOperate && <div>
            {cur && <button type="button" disabled={busy} className={btnSmPrimaryCls} onClick={() => onAction('finish', { ...cur, id: cur.session_id })}><CheckCircle2 size={12}/> Selesai</button>}
            {cur?.status === 'RUNNING' && <button type="button" disabled={busy} className={btnSmSecondaryCls} onClick={() => onAction('pause', { ...cur, id: cur.session_id })}><Pause size={12}/> Jeda</button>}
            {cur?.status === 'PAUSED' && <button type="button" disabled={busy} className={btnSmSecondaryCls} onClick={() => onAction('resume', { ...cur, id: cur.session_id })}><Play size={12}/> Lanjutkan</button>}
            {cur && <button type="button" disabled={busy} className={btnSmDangerCls} title="Hentikan sesi" aria-label="Hentikan sesi" onClick={() => onAction('abort', { ...cur, id: cur.session_id })}><Square size={12}/></button>}
            {!cur && next?.session_id && <button type="button" disabled={busy} className={btnSmPrimaryCls} onClick={() => onAction('start', { ...next, id: next.session_id! })}><Play size={12}/> Mulai</button>}
          </div>}
        </footer>
      </article>;
    })}</div>}
  </>;
}

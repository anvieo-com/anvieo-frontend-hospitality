'use client';

import { useEffect, useState } from 'react';
import { BedDouble, Check, Clock3, Minus, Plus, Sparkles } from 'lucide-react';
import { api, apiErrorMessage } from '@/lib/api';
import { ErpField, TherapistAvatar, inputCls } from './SpaPrimitives';
import { SpaOutlet } from './spaTypes';
import { instant, localTime, shiftDate } from './outletTime';
import './slotPicker.css';

export interface SlotChoice {
  duration: number;
  /** ISO; kosong berarti belum ada jam yang dipilih. */
  start: string;
  therapist: string;
  companion: string;
  room: string;
  bed: number;
}
export interface SlotNames { therapist: string; companion: string; room: string; avatar: string | null }
export interface SlotService { id: string; duration_minutes: number; buffer_minutes: number; is_pair_service?: boolean; is_couple_service?: boolean }
interface Person { id: string; name: string; avatar_url: string | null; starts: string[]; reason: string | null }
interface Bed { room_id: string; name: string; bed_number: number; starts: string[] }
interface Options { key: string; therapists: Person[]; beds: Bed[]; buffer: number }

const QUARTER = 15 * 60000;
export const soon = () => new Date(Math.ceil(Date.now() / 300000) * 300000).toISOString();
const ms = (value: string) => Date.parse(value);
const has = (starts: string[], value: string) => starts.some(s => ms(s) === ms(value));

/** Durasi, jam, terapis, dan bed untuk satu treatment, dari jadwal server. `held` = waktu yang sudah dipakai di keranjang. */
export function SlotPicker({ outlet, service, value, onChange, held = [], moving, fixedCompanion, onReady }: {
  outlet: SpaOutlet;
  service: SlotService;
  value: SlotChoice;
  onChange: (next: SlotChoice) => void;
  held?: { from: string; to: string }[];
  moving?: string;
  fixedCompanion?: string | null;
  onReady: (ready: boolean, names: SlotNames) => void;
}) {
  const zone = outlet.timezone || 'Asia/Jakarta';
  const today = localTime(new Date(), zone).slice(0, 10);
  const [day, setDay] = useState(value.start ? localTime(value.start, zone).slice(0, 10) : today);
  const [result, setResult] = useState<Options | null>(null);
  const [failure, setFailure] = useState<{key:string; message:string} | null>(null);
  const standard = service.duration_minutes;
  // Treatment couple memakai kedua bed di ruangannya.
  const bedLabel = (n: number) => service.is_couple_service ? '2 bed' : 'Bed ' + n;
  const clock = (iso: string) => localTime(iso, zone).slice(11).replace(':', '.');
  const requested = value.start && localTime(value.start, zone).slice(0, 10) === day ? value.start : '';
  const key = [outlet.id, service.id, day, value.duration, requested, moving].join('|');
  const options = result?.key === key ? result : null;
  const error = failure?.key === key ? failure.message : '';

  useEffect(() => {
    let active = true;
    const query = new URLSearchParams({ outlet_id: outlet.id, target_date: day, service_id: service.id, duration_minutes: String(value.duration) });
    if (requested) query.set('requested', requested);
    if (moving) query.set('moving', moving);
    api.get<Omit<Options, 'key'>>('/spa-wellness/availability?' + query)
      .then(data => { if (active) { setFailure(null); setResult({ ...data, key }); } })
      .catch(e => { if (active) setFailure({key,message:apiErrorMessage(e, 'Jadwal terapis tidak dapat dimuat.')}); });
    return () => { active = false; };
  }, [outlet.id, service.id, day, value.duration, requested, moving, key]);

  // Tamu yang sama tidak bisa menjalani dua treatment sekaligus.
  const span = (value.duration + (options?.buffer ?? service.buffer_minutes)) * 60000;
  const open = (start: string) => !held.some(h => ms(start) < ms(h.to) && ms(start) + span > ms(h.from));
  const beds = (options?.beds || []).map(b => ({ ...b, starts: b.starts.filter(open) }));
  const roomy = new Set(beds.flatMap(b => b.starts.map(ms)));
  const fixed = options?.therapists.find(p => p.id === fixedCompanion);
  const fixedStarts = new Set(fixed?.starts.map(ms) || []);
  const people = (options?.therapists || [])
    .filter(p => p.id !== fixedCompanion)
    .map(p => ({ ...p, starts: p.starts.filter(s => roomy.has(ms(s)) && (!fixedCompanion || fixedStarts.has(ms(s)))) }));
  const therapist = people.find(p => p.id === value.therapist);
  const companion = people.find(p => p.id === value.companion);
  const bed = beds.find(b => b.room_id === value.room && b.bed_number === value.bed);
  const pair = !!service.is_pair_service && !fixedCompanion;
  const freeAt = (p: { starts: string[] } | undefined) => !!p && !!value.start && has(p.starts, value.start);
  const fresh = options?.key === key && !error;
  const ready = fresh && freeAt(therapist) && freeAt(bed) && (!pair || (freeAt(companion) && companion?.id !== therapist?.id));

  // Bed dipilihkan otomatis; kasir tetap bisa menggantinya.
  useEffect(() => {
    if (!fresh || !value.start || freeAt(bed)) return;
    const first = beds.find(b => has(b.starts, value.start));
    if (first) onChange({ ...value, room: first.room_id, bed: first.bed_number });
  }, [options, value.start]);

  useEffect(() => {
    onReady(ready, {
      therapist: therapist?.name || '', companion: pair ? companion?.name || '' : '',
      room: bed ? bed.name + ' · ' + bedLabel(bed.bed_number) : '', avatar: therapist?.avatar_url || null,
    });
  }, [ready, therapist?.name, therapist?.avatar_url, companion?.name, bed?.name, bed?.bed_number, pair]);

  const setStart = (start: string) => onChange({ ...value, start });
  function changeDay(next: string) {
    if (!next || next < today) return;
    setDay(next);
    onChange({ ...value, start: '' });
  }
  function typeTime(time: string) {
    if (!time) return;
    try { setStart(instant(day + 'T' + time, zone)); } catch (e) { setFailure({key,message:(e as Error).message}); }
  }
  const candidates = pair ? people.filter(p => p.id !== value.companion) : people;
  function autoPick() {
    const at = value.start && candidates.some(p => has(p.starts, value.start)) ? value.start
      : candidates.flatMap(p => p.starts).filter(s => !value.start || ms(s) >= ms(value.start)).sort((a, b) => ms(a) - ms(b))[0];
    const person = at && candidates.filter(p => has(p.starts, at)).sort((a, b) => b.starts.length - a.starts.length)[0];
    if (at && person) onChange({ ...value, start: at, therapist: person.id });
  }
  /** "10.00–12.30, 15.00": rentang jam mulai yang masih kosong. */
  function ranges(starts: string[]) {
    const parts: string[][] = [];
    for (const s of starts) {
      const last = parts[parts.length - 1];
      if (last && ms(s) - ms(last[last.length - 1]) <= QUARTER) last.push(s);
      else parts.push([s]);
    }
    return parts.map(p => p.length > 1 ? clock(p[0]) + '–' + clock(p[p.length - 1]) : clock(p[0])).join(', ');
  }
  const times = [...new Set((therapist ? therapist.starts : people.flatMap(p => p.starts)).map(ms))].sort((a, b) => a - b);
  const onDuty = people.some(p => !p.reason);
  const extra = value.duration - standard;

  const personCard = (p: Person, chosen: boolean, pick: () => void) => {
    const free = freeAt(p);
    return <button type="button" key={p.id} className="slot-person" aria-pressed={chosen} disabled={!!p.reason || !p.starts.length} onClick={pick}>
      <TherapistAvatar name={p.name} avatarUrl={p.avatar_url} size={44}/>
      <span className="slot-person-text">
        <strong>{p.name}</strong>
        {p.reason || !p.starts.length
          ? <small className="off">{p.reason || 'Penuh di tanggal ini'}</small>
          : <>
            {value.start && <small className={free ? 'free' : 'busy'}>{free ? 'Kosong jam ' + clock(value.start) : 'Tidak bisa jam ' + clock(value.start)}</small>}
            <small>Bisa mulai {ranges(p.starts)}</small>
          </>}
      </span>
      {chosen && <Check size={16}/>}
    </button>;
  };

  return <div className="slot-picker">
    <div className="slot-line">
      <ErpField label="Durasi">
        <div className="slot-duration">
          <button type="button" className="erp-btn-icon" aria-label="Kurangi 15 menit" disabled={extra <= 0} onClick={() => onChange({ ...value, duration: Math.max(standard, value.duration - 15) })}><Minus size={14}/></button>
          <strong>{value.duration} menit</strong>
          <button type="button" className="erp-btn-icon" aria-label="Tambah 15 menit" disabled={value.duration + 15 > 1440} onClick={() => onChange({ ...value, duration: value.duration + 15 })}><Plus size={14}/></button>
          {[30, 60].map(n => <button type="button" key={n} className="slot-chip" disabled={value.duration + n > 1440} onClick={() => onChange({ ...value, duration: value.duration + n })}>+{n}</button>)}
          {extra > 0 && <button type="button" className="slot-chip" onClick={() => onChange({ ...value, duration: standard })}>Standar</button>}
        </div>
        <span className="erp-hint">{extra > 0 ? `Standar ${standard} menit, ditambah ${extra} menit` : `Durasi standar ${standard} menit`}</span>
      </ErpField>
      <ErpField label="Tanggal">
        <div className="slot-duration">
          <button type="button" className="slot-chip" aria-pressed={day === today} onClick={() => changeDay(today)}>Hari ini</button>
          <button type="button" className="slot-chip" aria-pressed={day === shiftDate(today, 1)} onClick={() => changeDay(shiftDate(today, 1))}>Besok</button>
          <input type="date" aria-label="Tanggal treatment" className={inputCls} min={today} value={day} onChange={e => changeDay(e.target.value)}/>
        </div>
      </ErpField>
      <ErpField label={'Jam mulai · ' + zone}>
        <div className="slot-duration">
          {day === today && <button type="button" className="slot-chip" onClick={() => setStart(soon())}><Clock3 size={13}/> Sekarang</button>}
          <input type="time" aria-label="Jam mulai" className={inputCls} value={requested ? localTime(requested, zone).slice(11) : ''} onChange={e => typeTime(e.target.value)}/>
        </div>
      </ErpField>
    </div>
    {error && <p role="alert" className="slot-warn">{error}</p>}
    {!options && !error && <p role="status" className="erp-hint">Memeriksa ketersediaan…</p>}
    {fixed && <p className="erp-hint">Jadwal mengikuti pendamping {fixed.name}.</p>}

    <div className="slot-title"><strong>Terapis</strong>
      <button type="button" className="slot-chip" disabled={!candidates.some(p => p.starts.length)} onClick={autoPick}><Sparkles size={13}/> Pilihkan yang kosong</button></div>
    {options && !onDuty && <p className="slot-warn">Tidak ada terapis yang bertugas dan sesuai keahliannya di tanggal ini. Atur jadwalnya di menu Shift &amp; Roster.</p>}
    <div className="slot-people">{people.map(p => personCard(p, p.id === value.therapist,
      () => onChange({ ...value, therapist: p.id, companion: value.companion === p.id ? '' : value.companion })))}</div>

    {pair && <>
      <div className="slot-title"><strong>Terapis pendamping</strong></div>
      <div className="slot-people">{people.filter(p => p.id !== value.therapist).map(p => personCard(p, p.id === value.companion, () => onChange({ ...value, companion: p.id })))}</div>
    </>}

    {options && times.length > 0 && <>
      <div className="slot-title"><strong>{therapist ? 'Jam kosong ' + therapist.name : 'Jam kosong'}</strong></div>
      <div className="slot-times">{times.map(t => <button type="button" key={t} className="slot-chip" aria-pressed={!!value.start && ms(value.start) === t}
        onClick={() => setStart(new Date(t).toISOString())}>{clock(new Date(t).toISOString())}</button>)}</div>
    </>}
    {therapist && value.start && fresh && !freeAt(therapist) && <p className="slot-warn">{therapist.name} tidak bisa mulai jam {clock(value.start)}. Pilih salah satu jam kosongnya atau terapis lain.</p>}

    <div className="slot-title"><strong>Ruangan &amp; bed</strong></div>
    {options && !beds.length && <p className="slot-warn">Belum ada ruangan yang cocok untuk treatment ini.</p>}
    <div className="slot-beds">{beds.map(b => {
      const free = !!value.start && has(b.starts, value.start);
      return <button type="button" key={b.room_id + b.bed_number} className="slot-bed" disabled={!free} aria-pressed={b === bed}
        onClick={() => onChange({ ...value, room: b.room_id, bed: b.bed_number })}>
        <BedDouble size={17}/><span><strong>{b.name}</strong><small>{bedLabel(b.bed_number)} · {!value.start ? 'pilih jam dulu' : free ? 'Kosong' : 'Tidak tersedia'}</small></span>
      </button>;
    })}</div>
  </div>;
}

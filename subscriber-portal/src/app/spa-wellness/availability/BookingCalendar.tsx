'use client';

import { useEffect, useState } from 'react';
import Link from 'next/link';
import { CalendarDays, ChevronLeft, ChevronRight, List, Plus, ShoppingBag } from 'lucide-react';
import { api, apiErrorMessage } from '@/lib/api';
import { usePerm } from '@/components/PermissionGate';
import { SpaShell, useSpaOutlets } from '../components/SpaShell';
import { EmptyState, FeedbackBanner, SimpleModal, StatusBadge, TherapistAvatar, btnPrimaryCls, btnSecondaryCls } from '../components/SpaPrimitives';
import { SpaRoom, SpaTherapist } from '../components/spaTypes';
import { instant, localTime, shiftDate } from '../components/outletTime';
import { Slot, VisitForm } from '../components/VisitForm';
import './calendar.css';

interface Visit {
  id: string;
  booking_number: string;
  customer_name: string;
  service_name: string;
  service_id: string;
  is_couple: boolean;
  service_status: string;
  payment_status: string;
  therapist_id: string | null;
  companion_therapist_id: string | null;
  room_id: string | null;
  hotel_room_number: string | null;
  bed_number: number;
  scheduled_start: string;
  scheduled_end: string;
  buffer_end: string;
}

interface Roster {
  therapist_id: string;
  start_at: string;
  end_at: string;
  availability_status: string;
  /** Istirahat terjadwal dan yang diisi terapis hari itu. */
  breaks: { start: string; end: string }[];
  /** Alasan belum menerima booking hari ini, misalnya belum mulai kerja. */
  blocked: string | null;
}

interface DailySchedule {
  outlet_id: string;
  target_date: string;
  days: number;
  day_start: string;
  day_end: string;
  therapists: SpaTherapist[];
  rooms: SpaRoom[];
  rosters: Roster[];
  bookings: Visit[];
}

const minutes = 60000;
/** Ukuran dalam piksel; harus sama dengan calendar.css. */
const headHeight = 54, weekdayHeight = 34, minCell = 72, minRow = 6.5;
const fullEvent = 39, shortEvent = 17, eventGap = 2;
const displayStatus: Record<string, string> = {
  PENDING: 'Menunggu', CONFIRMED: 'Dikonfirmasi', CHECKED_IN: 'Check-in',
  IN_TREATMENT: 'Perawatan', COMPLETED: 'Selesai',
};

const weekdays = ['Sen', 'Sel', 'Rab', 'Kam', 'Jum', 'Sab', 'Min'];
function monthStart(day:string) { return day.slice(0,7) + '-01'; }
function nextMonth(day:string, step:number) {
  const first = new Date(monthStart(day) + 'T12:00Z');
  first.setUTCMonth(first.getUTCMonth() + step);
  return first.toISOString().slice(0,10);
}
function formatDate(day:string, month:boolean) {
  return new Date(day+'T12:00Z').toLocaleDateString('id-ID', {
    timeZone:'UTC', month:'long', year:'numeric', ...(!month && { weekday:'long', day:'numeric' }),
  });
}

export default function BookingCalendar({initialMonth=false}:{initialMonth?:boolean}) {
  const [month, setMonth] = useState(initialMonth);
  const { outlets, selectedOutletId, selectedOutlet, selectOutlet, refreshOutlets, outletError } = useSpaOutlets();
  const bookingRights = usePerm('/spa-wellness/bookings');
  const cashierRights = usePerm('/spa-wellness/cashier');
  const [date, setDate] = useState('');
  const [therapist, setTherapist] = useState('');
  const [schedule, setSchedule] = useState<DailySchedule | null>(null);
  const [selected, setSelected] = useState<Visit | null>(null);
  const [slot, setSlot] = useState<Slot | null>(null);
  const [version, setVersion] = useState(0);
  const [loading, setLoading] = useState(false);
  const [alert, setAlert] = useState('');
  const [message, setMessage] = useState('');
  // Tinggi yang tersedia untuk kalender, supaya satu bulan atau satu hari muat tanpa menggulir halaman.
  const [box, setBox] = useState<HTMLDivElement | null>(null);
  const [room, setRoom] = useState(0);
  useEffect(() => {
    if (!box) return;
    const watcher = new ResizeObserver(() => setRoom(box.clientHeight));
    watcher.observe(box);
    return () => watcher.disconnect();
  }, [box]);
  const zone = selectedOutlet?.timezone || 'Asia/Jakarta';
  const today = localTime(new Date(), zone).slice(0, 10);
  const day = date || today;
  const clock = (value: string) => localTime(value, zone).slice(11);
  const first = monthStart(day);
  const gridStart = shiftDate(first, -((new Date(first + 'T12:00Z').getUTCDay()+6)%7));
  const dayCount = shiftDate(gridStart,35) >= nextMonth(day,1) ? 35 : 42;
  const from = month ? gridStart : day;
  const days = month ? dayCount : 1;
  const navigate = (step:number) => setDate(month ? nextMonth(day,step) : shiftDate(day,step));
  function openDay(date:string) { setDate(date); setMonth(false); }

  useEffect(() => {
    if (!selectedOutletId) return;
    let active = true;
    setLoading(true);
    setAlert('');
    api.get<DailySchedule>('/spa-wellness/availability?outlet_id=' + selectedOutletId + '&target_date=' + from + '&days=' + days)
      .then(data => { if (active) setSchedule(data); })
      .catch(e => { if (active) setAlert(apiErrorMessage(e, 'Gagal memuat kalender.')); })
      .finally(() => { if (active) setLoading(false); });
    return () => { active = false; };
  }, [selectedOutletId, from, days, version]);

  const data = schedule?.outlet_id === selectedOutletId && schedule.target_date === from && schedule.days === days ? schedule : null;
  const staff = data?.therapists.filter(t => !therapist || therapist === t.id) || [];
  const visits = data?.bookings || [];
  const calendarDays = new Map<string,Visit[]>();
  for (const v of visits) {
    if (therapist && ![v.therapist_id,v.companion_therapist_id].includes(therapist)) continue;
    const key = localTime(v.scheduled_start,zone).slice(0,10);
    const events = calendarDays.get(key) || [];
    events.push(v);
    calendarDays.set(key,events);
  }
  const shifts = data?.rosters || [];
  const midnight = Date.parse(data?.day_start || '') || 0;
  const dayLength = data ? (Date.parse(data.day_end) - midnight) / minutes : 1440;
  const offset = (value: string) => (Date.parse(value) - midnight) / minutes;
  const start = Math.max(0, Math.floor(Math.min(540, ...shifts.map(s => offset(s.start_at)), ...visits.map(b => offset(b.scheduled_start))) / 60) * 60);
  const end = Math.min(dayLength, Math.ceil(Math.max(1080, ...shifts.map(s => offset(s.end_at)), ...visits.map(b => offset(b.buffer_end))) / 60) * 60);
  const ticks = month ? [] : Array.from({length: (end - start) / 15}, (_, i) => start + 15 * i);
  const rowHeight = Math.max(minRow, Math.floor((room - headHeight) / (ticks.length || 1) * 100) / 100);
  const weeks = dayCount / 7;
  const eventSpace = Math.max(minCell, (room - weekdayHeight) / weeks) - 41;
  const capacity = (height: number) => Math.floor((eventSpace + eventGap) / (height + eventGap));
  /** Dua baris per booking bila muat; kalau tidak satu baris, dan sisanya diringkas. */
  const fitEvents = (count: number) => {
    if (count <= capacity(fullEvent)) return { shown: count, short: false };
    return { shown: count <= capacity(shortEvent) ? count : Math.max(0, capacity(shortEvent) - 1), short: true };
  };
  const timestamp = (m: number) => new Date(midnight + m * minutes).toISOString();
  const roomName = (b: Visit) => data?.rooms.find(r => r.id === b.room_id)?.name || 'Tanpa ruangan';
  const position = (from: string, to: string) => ({
    top: (Math.max(start, offset(from)) - start) * rowHeight / 15,
    height: Math.max(0, Math.min(end, offset(to)) - Math.max(start, offset(from))) * rowHeight / 15,
  });
  const otherVisits = visits.filter(b => !b.therapist_id);
  const newSlot = () => setSlot({start:day === today ? new Date(Math.ceil(Date.now()/900000)*900000).toISOString() : instant(day+'T09:00',zone), therapist});
  const canBook = bookingRights.canCreate && !!data && !alert;
  const canMove = selected && bookingRights.canUpdate && ['PENDING','CONFIRMED'].includes(selected.service_status)
    && ['UNPAID','DEPOSIT_PAID','PARTIALLY_PAID'].includes(selected.payment_status);
  return <SpaShell fit title="Kalender booking" subtitle={zone + ' · Jam kerja dan booking per outlet'}
    outlets={outlets} selectedOutletId={selectedOutletId} loading={loading}
    onSelectOutlet={id => { setTherapist(''); setSlot(null); setSelected(null); setMessage(''); selectOutlet(id); }}
    onRefreshOutlets={refreshOutlets} onRefreshPage={() => setVersion(v => v + 1)}
    actions={<>
      {bookingRights.canRead && <Link className={btnSecondaryCls} href="/spa-wellness/bookings?view=list"><List size={14}/> Daftar & check-in</Link>}
      {cashierRights.canRead && <Link className={btnSecondaryCls} href="/spa-wellness/cashier"><ShoppingBag size={14}/> POS</Link>}
      {canBook && <button className={btnPrimaryCls} onClick={newSlot}><Plus size={15}/> Booking</button>}
    </>}>
    <FeedbackBanner error={alert || outletError} success={message} onClear={() => { setAlert(''); setMessage(''); }}/>
    <div className="erp-card spa-schedule">
      <div className="spa-daybar">
        <button className={btnSecondaryCls} onClick={() => openDay(today)}>Hari ini</button>
        <button className="erp-btn-icon" aria-label="Sebelumnya" onClick={() => navigate(-1)}><ChevronLeft size={17}/></button>
        <button className="erp-btn-icon" aria-label="Berikutnya" onClick={() => navigate(1)}><ChevronRight size={17}/></button>
        <strong className="spa-month-title">{formatDate(day,month)}</strong>
        <label className="spa-date-picker" title="Pilih tanggal"><CalendarDays size={18}/>
          <input aria-label="Tanggal jadwal" type="date" value={day} onChange={e => { if(e.target.value) openDay(e.target.value); }}/>
        </label>
        <div className="spa-view-toggle">
          <button aria-pressed={month} onClick={() => setMonth(true)}>Bulan</button>
          <button aria-pressed={!month} onClick={() => setMonth(false)}>Harian</button>
        </div>
        <select className="erp-select" aria-label="Terapis" value={therapist} onChange={e => setTherapist(e.target.value)}>
          <option value="">Semua terapis</option>
          {data?.therapists.map(t => <option key={t.id} value={t.id}>{t.full_name}</option>)}
        </select>
      </div>
      {month && data && <div className="spa-month-scroll" ref={setBox}><div className="spa-month" style={{gridTemplateRows:weekdayHeight+'px repeat('+weeks+',minmax('+minCell+'px,1fr))'}}>
        {weekdays.map(d => <strong className="spa-weekday" key={d}>{d}</strong>)}
        {Array.from({length:dayCount}, (_,i) => {
          const key = shiftDate(gridStart,i);
          const entries = calendarDays.get(key) || [];
          const other = monthStart(key) !== first;
          const { shown, short } = fitEvents(entries.length);
          return <div key={key} className={'spa-date-cell'+(other?' outside':'')+(key===today?' today':'')}>
            <button className="spa-day-link" title={formatDate(key,false)} aria-label={formatDate(key,false)} onClick={() => openDay(key)}>
              <span>{Number(key.slice(-2))}</span>{entries.length > 0 && <small>{entries.length} booking</small>}
            </button>
            <div className={'spa-day-events'+(short?' short':'')}>
              {entries.slice(0,shown).map(v => <button key={v.id} className={'spa-event '+v.service_status} onClick={() => setSelected(v)}
                title={[v.customer_name,v.service_name,roomName(v),displayStatus[v.service_status]].join(' · ')}>
                <b>{clock(v.scheduled_start)}</b> {v.customer_name}
                <small>{data.therapists.find(t=>t.id===v.therapist_id)?.full_name} · {v.service_name}</small>
              </button>)}
              {entries.length>shown && <button className="spa-more" onClick={() => openDay(key)}>{shown ? '+' + (entries.length-shown) + ' lainnya' : 'Lihat booking'}</button>}
            </div>
          </div>;
        })}
      </div></div>}
      {!month && <>
      {data && staff.length === 0 && <EmptyState message="Belum ada terapis di outlet ini."/>}
      {data && staff.length > 0 && <div className="spa-grid-scroll" ref={setBox}>
        <div className="spa-grid" style={{gridTemplateColumns:'68px repeat(' + staff.length + ',minmax(188px,1fr))'}}>
          <div className="spa-day-head spa-hours">Jam</div>
          {staff.map(t => {
            const roster = shifts.find(s => s.therapist_id === t.id);
            return <div className="spa-day-head" key={t.id}>
              <TherapistAvatar name={t.full_name} avatarUrl={t.avatar_url} size={30}/>
              <div><strong>{t.full_name}</strong>
                <small>{roster?.availability_status === 'AVAILABLE' ? clock(roster.start_at) + ' – ' + clock(roster.end_at) + (roster.blocked ? ' · ' + roster.blocked : '') : roster?.availability_status || 'Tanpa shift'}</small>
              </div>
            </div>;
          })}
          <div className="spa-hours">{ticks.map(m => <div key={m} style={{height:rowHeight}}>{m % (rowHeight < 9 ? 60 : 30) === 0 && clock(timestamp(m))}</div>)}</div>
          {staff.map(t => {
            const roster = shifts.find(s => s.therapist_id === t.id);
            const events = visits.filter(b => b.therapist_id === t.id || b.companion_therapist_id === t.id);
            const pauses = roster?.availability_status === 'AVAILABLE' ? roster.breaks : [];
            return <div className="spa-day-column" key={t.id}>
              {ticks.map(m => {
                const overlaps = (from:string, to:string) => m < offset(to) && m + 15 > offset(from);
                const available = Date.parse(timestamp(m)) >= Date.now() && t.status === 'ACTIVE' && roster?.availability_status === 'AVAILABLE' && !roster.blocked
                  && m >= offset(roster.start_at) && m < offset(roster.end_at)
                  && !pauses.some(p => overlaps(p.start, p.end)) && !events.some(b => overlaps(b.scheduled_start, b.buffer_end));
                const label = t.full_name + ' · ' + clock(timestamp(m));
                return <button key={m} className={'spa-tick' + (available ? ' available' : '')} disabled={!available || !canBook}
                  aria-label={label} title={label} style={{height:rowHeight}}
                  onClick={() => setSlot({start:timestamp(m), therapist:t.id})}>{available && canBook ? '+ ' + clock(timestamp(m)) : ''}</button>;
              })}
              {pauses.map(p => <div key={p.start} className="spa-gap" style={position(p.start, p.end)}>Istirahat</div>)}
              {events.map(b => {
                const place = position(b.scheduled_start, b.scheduled_end);
                const lines = Math.max(1, Math.floor((place.height - 4) / 16));
                return <div key={b.id}>
                <button className={'spa-visit ' + b.service_status} style={{...place, ...(place.height < 20 && {paddingBlock:0, lineHeight:place.height + 'px'})}}
                  title={b.customer_name + ' · ' + b.service_name} onClick={() => setSelected(b)}>
                  <strong>{clock(b.scheduled_start)} – {clock(b.scheduled_end)} · {b.customer_name}</strong>
                  {lines > 1 && <span>{b.service_name} · {roomName(b)} · {b.is_couple ? "Couple" : "Bed "+b.bed_number}</span>}
                  {lines > 2 && <span>{displayStatus[b.service_status]}{b.companion_therapist_id === t.id && ' · Pendamping'}</span>}
                </button>
                {offset(b.buffer_end) > offset(b.scheduled_end) && <div className="spa-gap" style={position(b.scheduled_end,b.buffer_end)}>Jeda hingga {clock(b.buffer_end)}</div>}
              </div>;
              })}
            </div>;
          })}
        </div>
      </div>}
      </>}
      <div className="spa-foot">
        <div className="spa-key">{Object.entries(displayStatus).map(([k,v]) => <span className={k} key={k}>{v}</span>)}</div>
        {!month && data && <div className="spa-rooms">
          {data.rooms.map(r => <span key={r.id} title={r.status}>{r.name} · {r.bed_count} bed · {visits.filter(b => b.room_id === r.id).length} booking</span>)}
          {otherVisits.map(b => <button key={b.id} className="spa-more" onClick={() => setSelected(b)}>Belum ditugaskan · {b.customer_name}</button>)}
        </div>}
      </div>
    </div>
    {selected && <SimpleModal title={selected.booking_number} open onClose={() => setSelected(null)}>
      <div className="spa-detail">
        <strong>{selected.customer_name}{selected.hotel_room_number && ' · Kamar ' + selected.hotel_room_number}</strong>
        <span>{formatDate(localTime(selected.scheduled_start,zone).slice(0,10),false)} · {selected.service_name} · {clock(selected.scheduled_start)} – {clock(selected.scheduled_end)}</span>
        <span>{roomName(selected)} · Bed {selected.bed_number}</span>
        <span>{data?.therapists.filter(t => [selected.therapist_id,selected.companion_therapist_id].includes(t.id)).map(t => t.full_name).join(' & ')}</span>
        <div><StatusBadge status={selected.service_status}/> <StatusBadge status={selected.payment_status}/></div>
        <div className="spa-daybar">
          {canMove && <button className={btnSecondaryCls} onClick={() => {
            setSlot({start:selected.scheduled_start, therapist:selected.therapist_id || '', move:selected});
            setSelected(null);
          }}>Pindah jadwal</button>}
          {bookingRights.canRead && <Link href={'/spa-wellness/bookings?booking=' + selected.id} className={btnSecondaryCls}>Buka booking</Link>}
          {cashierRights.canRead && ['UNPAID','PARTIALLY_PAID','DEPOSIT_PAID'].includes(selected.payment_status) &&
            <Link href={'/spa-wellness/cashier?booking=' + selected.id} className={btnPrimaryCls}>Buka POS</Link>}
        </div>
      </div>
    </SimpleModal>}
    {slot && selectedOutlet && <VisitForm outlet={selectedOutlet} slot={slot} onClose={() => setSlot(null)}
      onSaved={(_, newDay, number) => {
        setSlot(null); openDay(newDay); setTherapist(''); setVersion(v => v + 1); setMessage('Booking ' + number + ' tersimpan.');
      }}/>}
  </SpaShell>;
}

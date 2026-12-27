'use client';

import { useEffect, useState } from 'react';
import { CalendarClock, CalendarPlus } from 'lucide-react';
import { api, apiErrorMessage } from '@/lib/api';
import { usePerm } from '@/components/PermissionGate';
import { Code, CrudPanel, FieldGrid, Form, Sub, Tabs } from '../components/CrudPanel';
import { SpaShell, useSpaOutlets } from '../components/SpaShell';
import { FeedbackBanner, SectionCard, StatusBadge, btnSecondaryCls, inputCls } from '../components/SpaPrimitives';
import { SpaTherapist } from '../components/spaTypes';
import { localTime } from '../components/outletTime';
import { asOptions, nameOf, useSpaLists } from '../components/useSpaLists';
import { Roster, RosterBuilder, Template } from './RosterBuilder';

const states = [['AVAILABLE', 'Tersedia'], ['OFF', 'Libur'], ['CUTI', 'Cuti'], ['IZIN', 'Izin'], ['SAKIT', 'Sakit'], ['TRAINING', 'Training']].map(([value, label]) => ({ value, label }));
const menu = '/spa-wellness/shifts';

export default function SpaShiftsPage() {
  const { outlets, selectedOutletId, selectedOutlet, selectOutlet, refreshOutlets } = useSpaOutlets();
  const zone = selectedOutlet?.timezone || 'Asia/Jakarta';
  const { canCreate } = usePerm(menu);
  const [tab, setTab] = useState('roster');
  const [version, setVersion] = useState(0);
  const [since, setSince] = useState('');
  const [building, setBuilding] = useState(false);
  const [message, setMessage] = useState('');
  const today = localTime(new Date(), zone).slice(0, 10);
  const from = since || today;
  const here = selectedOutletId && '?outlet_id=' + selectedOutletId;
  const { lists, error } = useSpaLists<{ therapists: SpaTherapist[]; templates: Template[] }>(
    { therapists: here && 'therapists' + here, templates: here && 'shift-templates' + here }, version);
  const clock = (iso: string) => localTime(iso, zone).slice(11);
  const working = lists.therapists.filter(t => t.status === 'ACTIVE');

  return <SpaShell title="Shift dan jadwal terapis" subtitle="Terapis baru bisa dipesan setelah punya jadwal di sini" outlets={outlets} selectedOutletId={selectedOutletId}
    onSelectOutlet={id => { setBuilding(false); selectOutlet(id); }} onRefreshOutlets={refreshOutlets} onRefreshPage={() => setVersion(v => v + 1)}>
    <FeedbackBanner error={error} success={message} onClear={() => setMessage('')}/>
    <Tabs value={tab} onChange={setTab} tabs={[{ value: 'roster', label: 'Jadwal terapis' }, { value: 'template', label: 'Template shift' }, { value: 'capacity', label: 'Hitung kapasitas' }]}/>
    {selectedOutletId && tab === 'roster' && <CrudPanel<Roster> key={'r' + selectedOutletId} resource="shift-rosters" menu={menu} noun="Jadwal" title="Jadwal terapis" icon={<CalendarClock size={14}/>}
      version={version} zone={zone} query={{ outlet_id: selectedOutletId }} fixed={{ outlet_id: selectedOutletId }}
      defaults={{ shift_date: today, start_at: today + 'T09:00', end_at: today + 'T17:00', availability_status: 'AVAILABLE' }}
      filter={r => r.shift_date >= from} removeNote="Jadwal yang masih punya booking aktif tidak bisa dihapus."
      search={r => nameOf(lists.therapists, r.therapist_id) + ' ' + r.shift_date}
      tools={<>
        <label style={{ display: 'flex', alignItems: 'center', gap: 6, fontSize: 12 }}>Mulai <input type="date" aria-label="Tampilkan mulai tanggal" className={inputCls} style={{ width: 150 }} value={from} onChange={e => setSince(e.target.value)}/></label>
        {canCreate && <button type="button" className={btnSecondaryCls} onClick={() => setBuilding(true)}><CalendarPlus size={14}/> Buat beberapa hari</button>}
      </>}
      fields={[
        { name: 'therapist_id', label: 'Terapis', type: 'select', required: true, fixed: true, options: asOptions(lists.therapists) },
        { name: 'shift_date', label: 'Tanggal shift', type: 'date', required: true, fixed: true },
        { name: 'start_at', label: 'Mulai', type: 'datetime', required: true },
        { name: 'end_at', label: 'Selesai', type: 'datetime', required: true },
        { name: 'break_start_at', label: 'Mulai istirahat', type: 'datetime' },
        { name: 'break_end_at', label: 'Selesai istirahat', type: 'datetime' },
        { name: 'availability_status', label: 'Status', type: 'select', required: true, options: states },
        { name: 'max_bookings', label: 'Booking paling banyak', type: 'number', min: 1, step: 1, hint: 'Kosongkan bila dihitung dari jam kerja.' },
        { name: 'is_overtime', label: 'Lembur', type: 'checkbox' },
      ]}
      columns={[
        { label: 'Terapis', render: r => <strong>{nameOf(lists.therapists, r.therapist_id)}</strong> },
        { label: 'Tanggal', render: r => new Date(r.shift_date + 'T12:00Z').toLocaleDateString('id-ID', { timeZone: 'UTC', weekday: 'short', day: 'numeric', month: 'short', year: 'numeric' }) },
        { label: 'Jam kerja', render: r => <>{clock(r.start_at)} – {clock(r.end_at)}{r.is_overtime && ' · lembur'}{r.break_start_at && r.break_end_at && <Sub>Istirahat {clock(r.break_start_at)} – {clock(r.break_end_at)}</Sub>}</> },
        { label: 'Maks. booking', align: 'center', render: r => r.max_bookings ?? '-' },
        { label: 'Status', align: 'center', render: r => <StatusBadge status={r.availability_status}/> },
      ]}/>}
    {selectedOutletId && tab === 'template' && <CrudPanel<Template> key={'t' + selectedOutletId} resource="shift-templates" menu={menu} noun="Template" title="Template shift" icon={<CalendarClock size={14}/>}
      version={version} onChanged={() => setVersion(v => v + 1)} query={{ outlet_id: selectedOutletId }} fixed={{ outlet_id: selectedOutletId }} defaults={{ start_time: '09:00', end_time: '17:00', break_minutes: '60' }}
      fields={[
        { name: 'code', label: 'Kode', required: true, placeholder: 'PAGI' },
        { name: 'name', label: 'Nama', required: true, placeholder: 'Shift pagi' },
        { name: 'start_time', label: 'Jam mulai', type: 'time', required: true },
        { name: 'end_time', label: 'Jam selesai', type: 'time', required: true },
        { name: 'break_minutes', label: 'Istirahat (menit)', type: 'number', step: 1, required: true },
        { name: 'default_max_bookings', label: 'Booking paling banyak', type: 'number', min: 1, step: 1 },
      ]}
      columns={[
        { label: 'Template', render: t => <><strong>{t.name}</strong><Sub><Code>{t.code}</Code></Sub></> },
        { label: 'Jam kerja', render: t => t.start_time.slice(0, 5) + ' – ' + t.end_time.slice(0, 5) },
        { label: 'Istirahat', align: 'right', render: t => t.break_minutes + ' menit' },
        { label: 'Maks. booking', align: 'center', render: t => t.default_max_bookings ?? '-' },
      ]}/>}
    {tab === 'capacity' && <Capacity/>}
    {building && selectedOutlet && <RosterBuilder outlet={selectedOutlet} therapists={working} templates={lists.templates} onClose={() => { setBuilding(false); setVersion(v => v + 1); }}
      onDone={text => { setBuilding(false); setMessage(text); setVersion(v => v + 1); }}/>}
  </SpaShell>;
}

function Capacity() {
  const [form, setForm] = useState<Form>({ shift_minutes: '480', break_minutes: '60', service_duration_minutes: '60', buffer_minutes: '15' });
  const [result, setResult] = useState<number | null>(null);
  const [error, setError] = useState('');
  const query = new URLSearchParams(form as Record<string, string>).toString();

  useEffect(() => {
    let active = true;
    const timer = setTimeout(() => {
      api.get<{ max_bookings: number }>('/spa-wellness/shift-capacity?' + query)
        .then(r => { if (active) { setResult(r.max_bookings); setError(''); } })
        .catch(e => { if (active) setError(apiErrorMessage(e, 'Kapasitas tidak dapat dihitung.')); });
    }, 300);
    return () => { active = false; clearTimeout(timer); };
  }, [query]);

  return <SectionCard title="Berapa booking muat dalam satu shift?" action={<span className="chip chip-info">{result ?? '-'} booking per terapis</span>}>
    <FeedbackBanner error={error} onClear={() => setError('')}/>
    <FieldGrid form={form} patch={next => setForm(f => ({ ...f, ...next }))} fields={[
      { name: 'shift_minutes', label: 'Lama shift (menit)', type: 'number', step: 1, required: true },
      { name: 'break_minutes', label: 'Istirahat (menit)', type: 'number', step: 1, required: true },
      { name: 'service_duration_minutes', label: 'Lama treatment (menit)', type: 'number', min: 1, step: 1, required: true },
      { name: 'buffer_minutes', label: 'Jeda bersih-bersih (menit)', type: 'number', step: 1, required: true },
    ]}/>
  </SectionCard>;
}

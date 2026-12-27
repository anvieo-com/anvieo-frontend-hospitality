'use client';

import { useState } from 'react';
import { api, apiErrorMessage } from '@/lib/api';
import { FieldGrid, Form } from '../components/CrudPanel';
import { FeedbackBanner, SimpleModal, btnPrimaryCls, btnSecondaryCls } from '../components/SpaPrimitives';
import { SpaOutlet, SpaTherapist } from '../components/spaTypes';
import { instant, localTime, shiftDate } from '../components/outletTime';
import { asOptions } from '../components/useSpaLists';

export interface Template { id: string; code: string; name: string; start_time: string; end_time: string; break_minutes: number; default_max_bookings: number | null; is_active: boolean }
export interface Roster {
  id: string; therapist_id: string; shift_date: string; template_id: string | null; start_at: string; end_at: string;
  break_start_at: string | null; break_end_at: string | null; availability_status: string; max_bookings: number | null; is_overtime: boolean;
}
const week = ['Min', 'Sen', 'Sel', 'Rab', 'Kam', 'Jum', 'Sab'].map((label, i) => ({ value: String(i), label }));
const weekday = (day: string) => String(new Date(day + 'T12:00Z').getUTCDay());

/** Jadwal beberapa terapis untuk rentang tanggal, dari satu template shift. */
export function RosterBuilder({ outlet, therapists, templates, onClose, onDone }: {
  outlet: SpaOutlet; therapists: SpaTherapist[]; templates: Template[]; onClose: () => void; onDone: (message: string) => void;
}) {
  const zone = outlet.timezone || 'Asia/Jakarta';
  const today = localTime(new Date(), zone).slice(0, 10);
  const [form, setForm] = useState<Form>({
    template: templates[0]?.id || '', from: today, to: shiftDate(today, 6), pause: '', people: therapists.map(t => t.id), days: ['1', '2', '3', '4', '5', '6', '0'],
  });
  const [progress, setProgress] = useState('');
  const [error, setError] = useState('');
  const template = templates.find(t => t.id === form.template);
  const days: string[] = [];
  if (form.from && form.to) {
    for (let day = String(form.from); day <= String(form.to) && days.length < 62; day = shiftDate(day, 1)) if ((form.days as string[]).includes(weekday(day))) days.push(day);
  }
  const people = form.people as string[];

  async function save(e: React.FormEvent) {
    e.preventDefault();
    if (!template || progress) return;
    setError('');
    let made = 0, kept = 0;
    try {
      setProgress('Memeriksa jadwal yang sudah ada…');
      const taken = new Set((await api.get<Roster[]>('/spa-wellness/shift-rosters?outlet_id=' + outlet.id)).map(r => r.therapist_id + r.shift_date));
      const at = (day: string, time: string) => instant((time < template.start_time.slice(0, 5) ? shiftDate(day, 1) : day) + 'T' + time, zone);
      for (const day of days) {
        for (const person of people) {
          if (taken.has(person + day)) { kept++; continue; }
          const pause = form.pause && template.break_minutes > 0 ? at(day, String(form.pause)) : null;
          await api.post('/spa-wellness/shift-rosters', {
            outlet_id: outlet.id, therapist_id: person, shift_date: day, template_id: template.id,
            start_at: instant(day + 'T' + template.start_time.slice(0, 5), zone), end_at: at(day, template.end_time.slice(0, 5)),
            break_start_at: pause, break_end_at: pause && new Date(Date.parse(pause) + template.break_minutes * 60000).toISOString(),
            max_bookings: template.default_max_bookings,
          });
          made++;
          setProgress(made + ' jadwal dibuat…');
        }
      }
      onDone(made + ' jadwal dibuat.' + (kept ? ' ' + kept + ' sudah ada sebelumnya dan tidak diubah.' : ''));
    } catch (err) {
      setError((made ? made + ' jadwal sudah dibuat, lalu berhenti. ' : '') + apiErrorMessage(err, 'Jadwal tidak dapat dibuat.'));
      setProgress('');
    }
  }

  return <SimpleModal open width={720} title="Buat jadwal terapis" onClose={onClose}>
    <form onSubmit={save} style={{ display: 'grid', gap: 14 }}>
      <FeedbackBanner error={error} onClear={() => setError('')}/>
      <FieldGrid form={form} patch={next => setForm(f => ({ ...f, ...next }))} fields={[
        { name: 'template', label: 'Template shift', type: 'select', required: true, hint: templates.length ? undefined : 'Buat template shift dulu.',
          options: templates.map(t => ({ value: t.id, label: t.name + ' · ' + t.start_time.slice(0, 5) + ' – ' + t.end_time.slice(0, 5) })) },
        { name: 'pause', label: 'Mulai istirahat', type: 'time', hint: template ? 'Lamanya ' + template.break_minutes + ' menit. Kosongkan bila tidak ditentukan.' : undefined },
        { name: 'from', label: 'Dari tanggal', type: 'date', required: true },
        { name: 'to', label: 'Sampai tanggal', type: 'date', required: true, hint: 'Paling lama 62 hari sekali buat.' },
        { name: 'days', label: 'Hari kerja', type: 'multi', options: [...week.slice(1), week[0]] },
        { name: 'people', label: 'Terapis', type: 'multi', options: asOptions(therapists) },
      ]}/>
      <div style={{ display: 'flex', gap: 8, justifyContent: 'flex-end', alignItems: 'center' }}>
        <span style={{ marginRight: 'auto', fontSize: 12.5, color: 'var(--text-sub)' }}>{progress || people.length + ' terapis × ' + days.length + ' hari'}</span>
        <button type="button" className={btnSecondaryCls} onClick={onClose}>Batal</button>
        <button disabled={!!progress || !template || !people.length || !days.length} className={btnPrimaryCls}>Buat jadwal</button>
      </div>
    </form>
  </SimpleModal>;
}

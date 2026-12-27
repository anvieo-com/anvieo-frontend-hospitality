'use client';

import { useState } from 'react';
import Link from 'next/link';
import { CalendarCheck, ListChecks } from 'lucide-react';
import { api, apiErrorMessage } from '@/lib/api';
import { usePerm } from '@/components/PermissionGate';
import { CrudPanel, Sub } from '../components/CrudPanel';
import { SpaShell, useSpaOutlets } from '../components/SpaShell';
import { FeedbackBanner, SimpleModal, StatusBadge, btnPrimaryCls, btnSecondaryCls, btnSmPrimaryCls } from '../components/SpaPrimitives';
import { SlotChoice, SlotPicker } from '../components/SlotPicker';
import { SpaCustomer, SpaOutlet, SpaService, SpaTherapist } from '../components/spaTypes';
import { instant, localTime } from '../components/outletTime';
import { asOptions, nameOf, useSpaLists } from '../components/useSpaLists';

interface Entry {
  id: string; customer_id: string; service_id: string; preferred_therapist_id: string | null; desired_date: string; desired_time_start: string;
  desired_time_end: string; status: string; claim_before: string | null; converted_booking_id: string | null;
}
const waiting = (e: Entry) => ['MENUNGGU', 'DITAWARKAN'].includes(e.status);

export default function SpaWaitlistPage() {
  const { outlets, selectedOutletId, selectedOutlet, selectOutlet, refreshOutlets } = useSpaOutlets();
  const zone = selectedOutlet?.timezone || 'Asia/Jakarta';
  const { canUpdate } = usePerm('/spa-wellness/waitlist');
  const [version, setVersion] = useState(0);
  const [history, setHistory] = useState(false);
  const [claim, setClaim] = useState<Entry | null>(null);
  const [message, setMessage] = useState('');
  const here = selectedOutletId && '?outlet_id=' + selectedOutletId;
  const { lists, error } = useSpaLists<{ customers: SpaCustomer[]; services: SpaService[]; therapists: SpaTherapist[] }>(
    { customers: here && 'customers' + here, services: 'services', therapists: here && 'therapists' + here });
  const service = claim && lists.services.find(s => s.id === claim.service_id);

  return <SpaShell title="Daftar tunggu" subtitle="Pelanggan yang menunggu jam kosong" outlets={outlets} selectedOutletId={selectedOutletId}
    onSelectOutlet={id => { setClaim(null); selectOutlet(id); }} onRefreshOutlets={refreshOutlets} onRefreshPage={() => setVersion(v => v + 1)}>
    <FeedbackBanner error={error} success={message} onClear={() => setMessage('')}/>
    {selectedOutletId && <CrudPanel<Entry> key={selectedOutletId} resource="waitlist" menu="/spa-wellness/waitlist" noun="Antrean" title="Antrean" icon={<ListChecks size={14}/>}
      version={version} zone={zone} query={{ outlet_id: selectedOutletId }} fixed={{ outlet_id: selectedOutletId }}
      defaults={{ desired_date: localTime(new Date(), zone).slice(0, 10), desired_time_start: '13:00', desired_time_end: '15:00' }}
      removeLabel="Batalkan" removeNote="Pelanggan keluar dari antrean. Riwayatnya tetap tersimpan." canEdit={waiting} canRemove={waiting}
      filter={e => history || waiting(e)}
      tools={<label style={{ display: 'flex', alignItems: 'center', gap: 6, fontSize: 12 }}><input type="checkbox" checked={history} onChange={e => setHistory(e.target.checked)}/> Tampilkan riwayat</label>}
      search={e => nameOf(lists.customers, e.customer_id) + ' ' + nameOf(lists.services, e.service_id)}
      fields={[
        { name: 'customer_id', label: 'Pelanggan', type: 'select', required: true, fixed: true, options: asOptions(lists.customers) },
        { name: 'service_id', label: 'Treatment', type: 'select', required: true, options: asOptions(lists.services) },
        { name: 'desired_date', label: 'Tanggal', type: 'date', required: true },
        { name: 'desired_time_start', label: 'Paling awal', type: 'time', required: true },
        { name: 'desired_time_end', label: 'Paling akhir', type: 'time', required: true },
        { name: 'preferred_therapist_id', label: 'Terapis pilihan', type: 'select', placeholder: 'Bebas', options: asOptions(lists.therapists) },
      ]}
      rowActions={e => canUpdate && waiting(e) && <button type="button" className={btnSmPrimaryCls} onClick={() => setClaim(e)}><CalendarCheck size={12}/> Carikan jam</button>}
      columns={[
        { label: 'Pelanggan', render: e => <><strong>{nameOf(lists.customers, e.customer_id)}</strong><Sub>{nameOf(lists.services, e.service_id)}</Sub></> },
        { label: 'Waktu yang diinginkan', render: e => <>{e.desired_date}<Sub>{e.desired_time_start.slice(0, 5)} – {e.desired_time_end.slice(0, 5)}</Sub></> },
        { label: 'Terapis', render: e => e.preferred_therapist_id ? nameOf(lists.therapists, e.preferred_therapist_id) : 'Bebas' },
        { label: 'Status', align: 'center', render: e => <><StatusBadge status={e.status}/>
          {e.status === 'DITAWARKAN' && e.claim_before && <Sub>sampai {localTime(e.claim_before, zone).slice(11)}</Sub>}
          {e.converted_booking_id && <Sub><Link href={'/spa-wellness/bookings?booking=' + e.converted_booking_id}>Buka booking</Link></Sub>}</> },
      ]}/>}
    {claim && service && selectedOutlet && <ClaimDialog entry={claim} name={nameOf(lists.customers, claim.customer_id)} service={service} outlet={selectedOutlet}
      onClose={() => setClaim(null)} onDone={number => { setClaim(null); setMessage('Booking ' + number + ' dibuat dari antrean.'); setVersion(v => v + 1); }}/>}
  </SpaShell>;
}

function ClaimDialog({ entry, name, service, outlet, onClose, onDone }: {
  entry: Entry; name: string; service: SpaService; outlet: SpaOutlet; onClose: () => void; onDone: (number: string) => void;
}) {
  const [choice, setChoice] = useState<SlotChoice>(() => {
    const wanted = instant(entry.desired_date + 'T' + entry.desired_time_start.slice(0, 5), outlet.timezone || 'Asia/Jakarta');
    const start = Date.parse(wanted) > Date.now() ? wanted : new Date(Math.ceil(Date.now() / 900000) * 900000).toISOString();
    return { duration: service.duration_minutes, start, therapist: entry.preferred_therapist_id || '', companion: '', room: '', bed: 1 };
  });
  const [ready, setReady] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');

  async function save() {
    setBusy(true);
    try {
      const result = await api.post<{ booking_number: string }>('/spa-wellness/waitlist/' + entry.id + '/claim', {
        scheduled_start: choice.start, therapist_id: choice.therapist, companion_therapist_id: choice.companion || null,
        room_id: choice.room, bed_number: choice.bed, duration_minutes: choice.duration,
      });
      onDone(result.booking_number);
    } catch (e) {
      setError(apiErrorMessage(e, 'Booking tidak dapat dibuat.'));
      setBusy(false);
    }
  }

  return <SimpleModal open width={860} title={name + ' · ' + service.name} onClose={onClose}>
    <div style={{ display: 'grid', gap: 14 }}>
      <FeedbackBanner error={error} onClear={() => setError('')}/>
      <p className="erp-hint">Diminta {entry.desired_date}, {entry.desired_time_start.slice(0, 5)} – {entry.desired_time_end.slice(0, 5)}.</p>
      <SlotPicker outlet={outlet} service={service} value={choice} onChange={setChoice} onReady={setReady}/>
      <div style={{ display: 'flex', gap: 8, justifyContent: 'flex-end' }}>
        <button type="button" className={btnSecondaryCls} onClick={onClose}>Batal</button>
        <button type="button" disabled={!ready || busy} className={btnPrimaryCls} onClick={save}>{busy ? 'Menyimpan…' : 'Jadikan booking'}</button>
      </div>
    </div>
  </SimpleModal>;
}

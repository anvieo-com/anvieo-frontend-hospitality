'use client';

import { useEffect, useState } from 'react';
import { Gift, UserPlus, Users, X } from 'lucide-react';
import { api, apiErrorMessage } from '@/lib/api';
import { usePerm } from '@/components/PermissionGate';
import { Code, CrudPanel, Sub } from '../components/CrudPanel';
import { SpaShell, useSpaOutlets } from '../components/SpaShell';
import { EmptyState, ErpField, FeedbackBanner, SimpleModal, StatusBadge, btnPrimaryCls, btnSmSecondaryCls, selectCls } from '../components/SpaPrimitives';
import { SpaCustomer, formatIdr } from '../components/spaTypes';
import { localTime, shiftDate } from '../components/outletTime';
import { useSpaLists } from '../components/useSpaLists';

interface SpaEvent {
  id: string; code: string; name: string; start_at: string; end_at: string; quota: number; registered_count: number; event_price: number;
  commission_scheme: string; fixed_commission_amount: number; status: string; is_active: boolean;
}
interface Guest { id: string; customer_id: string; customer_name: string; phone: string; status: string }

export default function SpaEventsPage() {
  const { outlets, selectedOutletId, selectedOutlet, selectOutlet, refreshOutlets } = useSpaOutlets();
  const zone = selectedOutlet?.timezone || 'Asia/Jakarta';
  const [version, setVersion] = useState(0);
  const [open, setOpen] = useState<SpaEvent | null>(null);
  const { lists } = useSpaLists<{ customers: SpaCustomer[] }>({ customers: selectedOutletId && 'customers?outlet_id=' + selectedOutletId });
  const tomorrow = shiftDate(localTime(new Date(), zone).slice(0, 10), 1);
  const when = (e: SpaEvent) => localTime(e.start_at, zone).replace('T', ' ') + ' – ' + localTime(e.end_at, zone).slice(11);

  return <SpaShell title="Event dan kelas" subtitle="Jadwal, kuota, dan peserta" outlets={outlets} selectedOutletId={selectedOutletId}
    onSelectOutlet={id => { setOpen(null); selectOutlet(id); }} onRefreshOutlets={refreshOutlets} onRefreshPage={() => setVersion(v => v + 1)}>
    {selectedOutletId && <CrudPanel<SpaEvent> key={selectedOutletId} resource="events" menu="/spa-wellness/events" noun="Event" title="Daftar event" icon={<Gift size={14}/>}
      version={version} zone={zone} query={{ outlet_id: selectedOutletId }} fixed={{ outlet_id: selectedOutletId }}
      defaults={{ quota: '15', event_price: '0', commission_scheme: 'normal', fixed_commission_amount: '0', start_at: tomorrow + 'T10:00', end_at: tomorrow + 'T12:00' }}
      search={e => e.code + ' ' + e.name}
      fields={[
        { name: 'code', label: 'Kode event', required: true, placeholder: 'EVT-01' },
        { name: 'name', label: 'Nama event', required: true },
        { name: 'start_at', label: 'Mulai', type: 'datetime', required: true },
        { name: 'end_at', label: 'Selesai', type: 'datetime', required: true },
        { name: 'quota', label: 'Kuota peserta', type: 'number', min: 1, step: 1, required: true },
        { name: 'event_price', label: 'Harga per peserta (Rp)', type: 'number', required: true },
        { name: 'commission_scheme', label: 'Komisi terapis', type: 'select', required: true, options: [{ value: 'normal', label: 'Mengikuti tarif biasa' }, { value: 'fixed_min', label: 'Nominal tetap' }] },
        { name: 'fixed_commission_amount', label: 'Komisi tetap (Rp)', type: 'number', required: true, when: f => f.commission_scheme === 'fixed_min' },
        { name: 'status', label: 'Status', type: 'select', only: 'edit', placeholder: 'Aktif', options: [{ value: 'ACTIVE', label: 'Aktif' }, { value: 'CLOSED', label: 'Pendaftaran ditutup' }, { value: 'CANCELLED', label: 'Dibatalkan' }] },
      ]}
      rowActions={e => <button type="button" className={btnSmSecondaryCls} onClick={() => setOpen(e)}><Users size={12}/> Peserta</button>}
      columns={[
        { label: 'Event', render: e => <><strong>{e.name}</strong><Sub><Code>{e.code}</Code></Sub></> },
        { label: 'Waktu', render: when },
        { label: 'Peserta', align: 'center', render: e => e.registered_count + ' / ' + e.quota },
        { label: 'Harga', align: 'right', render: e => formatIdr(e.event_price) },
        { label: 'Status', align: 'center', render: e => <StatusBadge status={e.status}/> },
      ]}/>}
    {open && <Guests event={open} customers={lists.customers} onClose={() => setOpen(null)} onChanged={() => setVersion(v => v + 1)}/>}
  </SpaShell>;
}

function Guests({ event, customers, onClose, onChanged }: { event: SpaEvent; customers: SpaCustomer[]; onClose: () => void; onChanged: () => void }) {
  const { canCreate, canUpdate, canDelete } = usePerm('/spa-wellness/events');
  const [guests, setGuests] = useState<Guest[] | null>(null);
  const [customer, setCustomer] = useState('');
  const [round, setRound] = useState(0);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const path = '/spa-wellness/events/' + event.id;

  useEffect(() => {
    let active = true;
    api.get<Guest[]>(path + '/registrations').then(list => { if (active) setGuests(list); })
      .catch(e => { if (active) { setGuests([]); setError(apiErrorMessage(e, 'Peserta tidak dapat dimuat.')); } });
    return () => { active = false; };
  }, [path, round]);

  async function run(action: () => Promise<unknown>) {
    setBusy(true);
    try { await action(); setCustomer(''); setError(''); setRound(n => n + 1); onChanged(); }
    catch (e) { setError(apiErrorMessage(e, 'Peserta tidak dapat disimpan.')); }
    setBusy(false);
  }

  const coming = guests?.filter(g => g.status !== 'CANCELLED') || [];
  const free = customers.filter(c => !coming.some(g => g.customer_id === c.id));
  const accepts = ['ACTIVE', 'PUBLISHED'].includes(event.status) && coming.length < event.quota;
  return <SimpleModal open title={'Peserta · ' + event.name} onClose={onClose}>
    <div style={{ display: 'grid', gap: 14 }}>
      <FeedbackBanner error={error} onClear={() => setError('')}/>
      {(canCreate || canUpdate) && accepts && <form style={{ display: 'flex', gap: 8, alignItems: 'flex-end' }} onSubmit={e => { e.preventDefault(); run(() => api.post(path + '/register/' + customer, {})); }}>
        <div style={{ flex: 1 }}><ErpField label="Tambah peserta">
          <select required aria-label="Tambah peserta" className={selectCls} value={customer} onChange={e => setCustomer(e.target.value)}>
            <option value="">Pilih pelanggan</option>
            {free.map(c => <option key={c.id} value={c.id}>{c.full_name} · {c.phone}</option>)}
          </select>
        </ErpField></div>
        <button disabled={busy} className={btnPrimaryCls}><UserPlus size={14}/> Daftarkan</button>
      </form>}
      {!accepts && <p className="erp-hint">{coming.length >= event.quota ? 'Kuota sudah penuh.' : 'Pendaftaran event ini sudah ditutup.'}</p>}
      {guests?.length === 0 && <EmptyState message="Belum ada peserta."/>}
      {guests && guests.length > 0 && <table className="erp-table erp-table-compact"><tbody>{guests.map(g => <tr key={g.id}>
        <td><strong>{g.customer_name}</strong><Sub>{g.phone}</Sub></td>
        <td style={{ textAlign: 'center' }}><StatusBadge status={g.status}/></td>
        <td style={{ textAlign: 'right' }}>{canDelete && g.status !== 'CANCELLED' && <button type="button" disabled={busy} className="erp-btn-icon erp-btn-icon-danger" title="Batalkan pendaftaran"
          aria-label={'Batalkan pendaftaran ' + g.customer_name} onClick={() => run(() => api.delete(path + '/registrations/' + g.id))}><X size={14}/></button>}</td>
      </tr>)}</tbody></table>}
    </div>
  </SimpleModal>;
}

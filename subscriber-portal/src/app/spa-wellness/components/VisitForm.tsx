'use client';

import { useEffect, useState } from 'react';
import { api, apiErrorMessage } from '@/lib/api';
import { ErpField, FeedbackBanner, SimpleModal, btnPrimaryCls, btnSecondaryCls, inputCls, selectCls } from './SpaPrimitives';
import { formatIdr, InHouseHotelFolio, SpaCustomer, SpaOutlet, SpaService, treatmentPrice } from './spaTypes';
import { localTime } from './outletTime';
import { SlotChoice, SlotPicker } from './SlotPicker';

export type Slot = {
  start: string;
  therapist?: string;
  move?: {
    id: string; booking_number: string; room_id: string | null; companion_therapist_id?: string | null;
    service_id: string; bed_number: number; scheduled_start: string; scheduled_end: string;
  };
};

export function VisitForm({ outlet, slot, onClose, onSaved }: {
  outlet: SpaOutlet;
  slot: Slot;
  onClose: () => void;
  onSaved: (id: string, day: string, number: string) => void;
}) {
  const move = slot.move;
  const [people, setPeople] = useState<SpaCustomer[]>([]);
  const [folios, setFolios] = useState<InHouseHotelFolio[]>([]);
  const [services, setServices] = useState<SpaService[]>([]);
  const [customer, setCustomer] = useState('');
  const [newName, setNewName] = useState('');
  const [phone, setPhone] = useState('');
  const [serviceId, setServiceId] = useState(move?.service_id || '');
  const [choice, setChoice] = useState<SlotChoice>({
    start:slot.start, therapist:slot.therapist || '', companion:move?.companion_therapist_id || '',
    room:move?.room_id || '', bed:move?.bed_number || 1,
    duration:move ? (Date.parse(move.scheduled_end)-Date.parse(move.scheduled_start))/60000 : 0,
  });
  const [reason, setReason] = useState('');
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);
  const [ready, setReady] = useState(false);
  const [reload, setReload] = useState(0);
  const service = services.find(s => s.id === serviceId);

  useEffect(() => {
    let active = true;
    Promise.all([
      api.get<SpaService[]>('/spa-wellness/services'),
      move ? [] : api.get<SpaCustomer[]>('/spa-wellness/customers?outlet_id=' + outlet.id),
      move ? [] : api.get<InHouseHotelFolio[]>('/spa-wellness/front-desk/in-house'),
    ]).then(([menu, customers, inHouse]) => {
      if (!active) return;
      setServices(menu);
      setPeople(customers);
      setFolios(inHouse);
    }).catch(e => { if (active) setError(apiErrorMessage(e, 'Gagal memuat data booking.')); });
    return () => { active = false; };
  }, [outlet.id, move]);

  async function save(e: React.FormEvent) {
    e.preventDefault();
    if (busy || !ready || !service) return;
    setBusy(true);
    setError('');
    const resources = {therapist_id:choice.therapist, room_id:choice.room,
      bed_number:choice.bed, duration_minutes:choice.duration};
    const day = localTime(choice.start,outlet.timezone).slice(0,10);
    try {
      if (move) {
        const result = await api.post<{new_booking_id:string; new_booking_number:string}>(
          '/spa-wellness/bookings/' + move.id + '/reschedule',
          { ...resources, new_scheduled_start:choice.start, reason:reason.trim() },
        );
        onSaved(result.new_booking_id, day, result.new_booking_number);
        return;
      }
      let client = customer;
      if (client === 'new') {
        const created = await api.post<SpaCustomer>('/spa-wellness/customers', {
          outlet_id:outlet.id, customer_code:'CS-' + crypto.randomUUID().slice(0,12),
          full_name:newName.trim(), phone:phone.trim(),
        });
        client = created.id;
        setPeople(list => [...list, created]);
        setCustomer(client);
      }
      const guest = folios.find(f => 'hotel-' + f.folio_id === client);
      const result = await api.post<{id:string; booking_number:string}>('/spa-wellness/bookings', {
        ...resources, outlet_id:outlet.id, service_id:serviceId,
        customer_id:guest ? null : client, hotel_folio_id:guest?.folio_id,
        hotel_reservation_id:guest?.reservation_id, hotel_room_number:guest?.room_number,
        companion_therapist_id:service.is_pair_service ? choice.companion : null,
        scheduled_start:choice.start, channel:'WALK_IN', confirm_immediately:true,
        cutoff_override_reason:reason.trim() || null,
      });
      onSaved(result.id, day, result.booking_number);
    } catch (err) {
      setError(apiErrorMessage(err, 'Booking gagal disimpan.'));
      setReady(false);
      setReload(value => value + 1);
      setBusy(false);
    }
  }

  return <SimpleModal open width={860} title={move ? 'Pindah jadwal · ' + move.booking_number : 'Booking baru · ' + outlet.name} onClose={() => { if (!busy) onClose(); }}>
    <form onSubmit={save} style={{display:'grid',gap:16}}>
      <FeedbackBanner error={error} />
      {!move ? <ErpField label="Treatment">
        <select required value={serviceId} className={selectCls} onChange={e => {
          const next = services.find(s => s.id === e.target.value);
          setServiceId(e.target.value);
          setReady(false);
          setChoice(value => ({...value, duration:next?.duration_minutes || 0, room:'', bed:1, companion:''}));
        }}>
          <option value="">Pilih treatment</option>
          {services.map(s => <option key={s.id} value={s.id}>{s.name} · {s.duration_minutes} menit · {formatIdr(s.base_price)}</option>)}
        </select>
      </ErpField> : <strong>{service?.name || 'Memuat treatment…'}</strong>}
      {service && <>
        <SlotPicker key={service.id+'-'+reload} outlet={outlet} service={service} value={choice} moving={move?.id}
          fixedCompanion={move?.companion_therapist_id} onChange={value => {setChoice(value); setReady(false);}}
          onReady={setReady}/>
        {!move && <small>Harga treatment {formatIdr(treatmentPrice(service,choice.duration))} sebelum pajak dan promo</small>}
      </>}
      {!move && <>
        <ErpField label="Pelanggan">
          <select className={selectCls} required value={customer} onChange={e => setCustomer(e.target.value)}>
            <option value="">Pilih pelanggan atau tamu hotel</option>
            <option value="new">+ Daftarkan pelanggan baru</option>
            <optgroup label="Tamu hotel">{folios.map(f => <option key={f.folio_id} value={'hotel-' + f.folio_id}>Kamar {f.room_number} · {f.guest_name}</option>)}</optgroup>
            <optgroup label="Pelanggan spa">{people.map(p => <option key={p.id} value={p.id}>{p.full_name} · {p.customer_code}</option>)}</optgroup>
          </select>
        </ErpField>
        {customer === 'new' && <div className="erp-form-row">
          <ErpField label="Nama"><input required className={inputCls} value={newName} onChange={e => setNewName(e.target.value)} /></ErpField>
          <ErpField label="Telepon"><input required type="tel" className={inputCls} value={phone} onChange={e => setPhone(e.target.value)} /></ErpField>
        </div>}
      </>}
      <ErpField label={move ? 'Alasan pindah jadwal' : 'Alasan jika memesan mendadak'}>
        <input required={!!move} className={inputCls} value={reason} onChange={e => setReason(e.target.value)} />
      </ErpField>
      <div style={{display:'flex',gap:8,justifyContent:'flex-end'}}>
        <button type="button" disabled={busy} onClick={onClose} className={btnSecondaryCls}>Batal</button>
        <button type="submit" disabled={busy || !ready} className={btnPrimaryCls}>
          {busy ? 'Menyimpan…' : move ? 'Pindah jadwal' : 'Simpan booking'}
        </button>
      </div>
    </form>
  </SimpleModal>;
}

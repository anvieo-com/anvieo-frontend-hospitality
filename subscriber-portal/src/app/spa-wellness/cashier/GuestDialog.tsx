'use client';

import { useState } from 'react';
import { Search } from 'lucide-react';
import { EmptyState, ErpField, SimpleModal, btnPrimaryCls, btnSecondaryCls, inputCls } from '../components/SpaPrimitives';
import { InHouseHotelFolio, SpaCustomer } from '../components/spaTypes';
import { Guest } from './posTypes';

const tabs = [['customer', 'Pelanggan'], ['hotel', 'Tamu hotel'], ['new', 'Pelanggan baru']] as const;

export function GuestDialog({ customers, folios, onPick, onClose }: {
  customers: SpaCustomer[];
  folios: InHouseHotelFolio[];
  onPick: (guest: Guest) => void;
  onClose: () => void;
}) {
  const [tab, setTab] = useState<typeof tabs[number][0]>('customer');
  const [search, setSearch] = useState('');
  const [name, setName] = useState('');
  const [phone, setPhone] = useState('');
  const match = (...parts: (string | null | undefined)[]) => parts.join(' ').toLowerCase().includes(search.trim().toLowerCase());
  const rows: Guest[] = tab === 'hotel'
    ? folios.filter(f => match(f.room_number, f.guest_name, f.folio_no)).map(f => ({ kind: 'hotel', id: f.folio_id, name: f.guest_name, detail: `Kamar ${f.room_number || '-'} · ${f.folio_no}` }))
    : customers.filter(c => match(c.full_name, c.phone, c.customer_code)).map(c => ({
      kind: 'customer', id: c.id, name: c.full_name, detail: [c.phone, c.tier, c.allergies && 'Alergi: ' + c.allergies].filter(Boolean).join(' · ') }));
  return <SimpleModal open title="Pilih tamu" onClose={onClose}>
    <div className="pos-dialog">
      <div className="pos-tabs">{tabs.map(([id, label]) => <button type="button" key={id} aria-pressed={tab === id} onClick={() => setTab(id)}>{label}</button>)}</div>
      {tab === 'new' ? <form className="pos-dialog" onSubmit={e => { e.preventDefault(); onPick({ kind: 'new', name: name.trim(), detail: phone.trim() }); }}>
        <ErpField label="Nama"><input autoFocus required minLength={2} pattern=".*\S.*" className={inputCls} value={name} onChange={e => setName(e.target.value)}/></ErpField>
        <ErpField label="Nomor HP" hint="Didaftarkan sebagai pelanggan spa saat order disimpan."><input required type="tel" minLength={6} className={inputCls} value={phone} onChange={e => setPhone(e.target.value)}/></ErpField>
        <div className="pos-sheet-foot"><button type="button" className={btnSecondaryCls} onClick={onClose}>Batal</button><button className={btnPrimaryCls}>Pakai tamu ini</button></div>
      </form> : <>
        <label className="pos-search"><Search size={15}/><input autoFocus aria-label="Cari tamu" className={inputCls} placeholder={tab === 'hotel' ? 'Nomor kamar atau nama' : 'Nama, nomor HP, atau kode'} value={search} onChange={e => setSearch(e.target.value)}/></label>
        <div className="pos-guests">
          {rows.slice(0, 60).map(g => <button type="button" key={'id' in g ? g.id : ''} onClick={() => onPick(g)}><strong>{g.name}</strong><small>{g.detail}</small></button>)}
          {!rows.length && <EmptyState message={tab === 'hotel' ? 'Tidak ada tamu in-house dengan folio terbuka yang cocok.' : 'Pelanggan tidak ditemukan. Daftarkan di tab Pelanggan baru.'}/>}
        </div>
      </>}
    </div>
  </SimpleModal>;
}

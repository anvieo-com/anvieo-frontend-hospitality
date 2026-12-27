'use client';

import { useEffect, useState } from 'react';
import { api, apiErrorMessage } from '@/lib/api';

export interface RentalPayment {
  method: string;
  folioId: string;
  collectDeposit: boolean;
}

interface RoomGuest {
  folio_id: string;
  folio_no: string;
  room_number: string;
  guest_name: string;
}

export const DIRECT_METHODS = [
  { value: 'cash', label: 'Tunai' },
  { value: 'qris', label: 'QRIS' },
  { value: 'card', label: 'Kartu debit/kredit' },
  { value: 'transfer', label: 'Transfer bank' },
];

export const UNPAID: RentalPayment = { method: '', folioId: '', collectDeposit: false };

export const paymentPayload = (payment: RentalPayment) => ({
  payment_method: payment.method || null,
  folio_id: payment.method === 'room_charge' ? payment.folioId : null,
  collect_deposit: payment.collectDeposit && payment.method !== '' && payment.method !== 'room_charge',
});

export const paymentProblem = (payment: RentalPayment) =>
  payment.method === 'room_charge' && !payment.folioId ? 'Pilih kamar tamu yang akan ditagih.' : null;

export default function RentalPaymentFields({ value, onChange, deposit, optional }: {
  value: RentalPayment;
  onChange: (payment: RentalPayment) => void;
  deposit: number;
  optional?: boolean;
}) {
  const [guests, setGuests] = useState<RoomGuest[] | null>(null);
  const [error, setError] = useState('');
  const toRoom = value.method === 'room_charge';

  useEffect(() => {
    if (!toRoom || guests) return;
    api.get<{ data: RoomGuest[] }>('/rental/room-guests')
      .then(res => setGuests(res.data))
      .catch(err => setError(apiErrorMessage(err, 'Daftar tamu gagal dimuat.')));
  }, [toRoom, guests]);

  return (
    <>
      <div className="erp-field">
        <label className="erp-label" htmlFor="rental-payment-method">Pembayaran sewa</label>
        <select id="rental-payment-method" className="erp-select" value={value.method}
          onChange={e => onChange({ ...value, method: e.target.value })}>
          {optional ? <option value="">Belum dibayar</option> : <option value="" disabled>Pilih cara bayar</option>}
          {DIRECT_METHODS.map(m => <option key={m.value} value={m.value}>{m.label}</option>)}
          <option value="room_charge">Tagihkan ke kamar</option>
        </select>
      </div>
      {toRoom && (
        <div className="erp-field">
          <label className="erp-label" htmlFor="rental-payment-folio">Kamar tamu</label>
          <select id="rental-payment-folio" className="erp-select" value={value.folioId}
            onChange={e => onChange({ ...value, folioId: e.target.value })}>
            <option value="">{guests?.length === 0 ? 'Tidak ada tamu yang menginap' : 'Pilih kamar'}</option>
            {(guests ?? []).map(g => (
              <option key={g.folio_id} value={g.folio_id}>{g.room_number} - {g.guest_name} ({g.folio_no})</option>
            ))}
          </select>
          {error && <span style={{ fontSize: 12, color: '#ef4444' }}>{error}</span>}
          {deposit > 0 && (
            <span style={{ fontSize: 12, color: 'var(--text-sub)' }}>
              Uang jaminan tidak bisa ditagihkan ke kamar. Catat penerimaannya di menu Deposit.
            </span>
          )}
        </div>
      )}
      {value.method !== '' && !toRoom && deposit > 0 && (
        <label style={{ display: 'flex', alignItems: 'center', gap: 8, fontSize: 13 }}>
          <input type="checkbox" checked={value.collectDeposit}
            onChange={e => onChange({ ...value, collectDeposit: e.target.checked })} />
          Uang jaminan Rp {Math.round(deposit).toLocaleString('id-ID')} ikut diterima
        </label>
      )}
    </>
  );
}

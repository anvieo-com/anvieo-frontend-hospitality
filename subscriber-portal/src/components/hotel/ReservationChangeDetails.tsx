import React from 'react';

export interface StayChangeSource {
  reservation_no: string;
  guest_name: string;
  booking_source?: string;
  room_id?: string;
  room_number?: string;
  room_type_name?: string;
  check_in_date: string;
  check_out_date: string;
  status: string;
}
export interface StayChangeTarget {
  room_number?: string;
  room_type_name?: string;
  check_in_date: string;
  check_out_date: string;
}

const date = (value: string) => value.slice(0, 10);
const roomLabel = (value: string | undefined, type: string | undefined) => value ? [value, type].filter(Boolean).join(' · ') : 'Belum dialokasikan';
const nights = (start: string, end: string) => Math.round((Date.parse(date(end)) - Date.parse(date(start))) / 86400000);

export function expectedStay(source: StayChangeSource) {
  return {
    room_id: source.room_id || null,
    check_in_date: date(source.check_in_date),
    check_out_date: date(source.check_out_date),
    guest_name: source.guest_name,
    booking_source: source.booking_source ?? null,
    status: source.status,
  };
}

/** Wait for an explicit affirmative decision before the caller writes anything. */
export async function afterStayConfirmation(confirm: () => Promise<boolean>, persist: () => Promise<void>): Promise<boolean> {
  if (!(await confirm())) return false;
  await persist();
  return true;
}

export default function ReservationChangeDetails({ source, target }: { source: StayChangeSource; target: StayChangeTarget }) {
  const rows = [
    ['Room', roomLabel(source.room_number, source.room_type_name), roomLabel(target.room_number, target.room_type_name)],
    ['Arrival Date', date(source.check_in_date), date(target.check_in_date)],
    ['Departure Date', date(source.check_out_date), date(target.check_out_date)],
    ['Nights', String(nights(source.check_in_date, source.check_out_date)), String(nights(target.check_in_date, target.check_out_date))],
  ];
  return <div style={{ display: 'grid', gap: 10 }}>
    <div className="erp-card" style={{ padding: '10px 12px', display: 'grid', gap: 5, fontSize: 12 }}>
      <div><strong>Guest:</strong> {source.guest_name}</div>
      <div><strong>Reservation No.:</strong> {source.reservation_no || '—'}</div>
      <div><strong>Business Source:</strong> {source.booking_source || '—'}</div>
      <div><strong>Status:</strong> {source.status || '—'}</div>
    </div>
    <table className="erp-table" style={{ fontSize: 12 }}>
      <thead><tr><th>Information</th><th>Current</th><th>New</th></tr></thead>
      <tbody>{rows.map(([label, oldValue, newValue]) => <tr key={label}>
        <td style={{ fontWeight: 600 }}>{label}</td>
        <td>{oldValue}</td>
        <td style={{ fontWeight: oldValue !== newValue ? 800 : 400, color: oldValue !== newValue ? 'var(--brand)' : 'var(--text-main)' }}>{newValue}</td>
      </tr>)}</tbody>
    </table>
    <div style={{ fontSize: 11, color: 'var(--text-sub)' }}>Yes menyimpan perubahan. No membatalkan tanpa mengubah posisi atau tanggal reservasi.</div>
  </div>;
}

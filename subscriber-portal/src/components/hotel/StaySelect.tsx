'use client';

import React, { useEffect, useState } from 'react';
import { api, apiErrorMessage } from '@/lib/api';
import { fmtDate } from '@/lib/styles';

export interface StayOption {
  id: string;
  reservation_no: string;
  guest_name: string;
  room_number?: string | null;
  check_in_date: string;
  status: string;
}

interface Props {
  /** ID reservasi terpilih */
  value: string;
  onChange: (stay: StayOption | null) => void;
}

/** Pilihan tamu yang sedang menginap atau akan datang, diambil dari server */
export default function StaySelect({ value, onChange }: Props) {
  const [stays, setStays] = useState<StayOption[] | null>(null);
  const [error, setError] = useState('');

  useEffect(() => {
    let active = true;
    Promise.all(['in_house', 'confirmed'].map((s) => api.get<StayOption[]>(`/hotel/reservations?status=${s}`)))
      .then((lists) => active && setStays(lists.flatMap((l) => l || [])))
      .catch((err) => active && setError(apiErrorMessage(err, 'Daftar tamu belum bisa dimuat')));
    return () => {
      active = false;
    };
  }, []);

  const placeholder = error || (stays === null ? 'Memuat tamu...' : stays.length ? 'Pilih tamu' : 'Tidak ada tamu menginap atau akan datang');

  return (
    <select className="erp-select" value={value} onChange={(e) => onChange(stays?.find((s) => s.id === e.target.value) || null)} required>
      <option value="">{placeholder}</option>
      {(stays || []).map((s) => (
        <option key={s.id} value={s.id}>
          {[s.room_number && `Kamar ${s.room_number}`, s.guest_name, s.reservation_no, s.status === 'in_house' ? 'menginap' : `tiba ${fmtDate(s.check_in_date)}`].filter(Boolean).join(' · ')}
        </option>
      ))}
    </select>
  );
}

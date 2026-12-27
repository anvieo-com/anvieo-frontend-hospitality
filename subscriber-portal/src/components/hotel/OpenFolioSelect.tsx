'use client';

import React, { useEffect, useState } from 'react';
import { api, apiErrorMessage } from '@/lib/api';

interface OpenFolio {
  id: string;
  folio_no: string;
  guest_name?: string | null;
  room_number?: string | null;
}

interface Props {
  /** Nomor folio terpilih */
  value: string;
  onChange: (folioNo: string) => void;
}

/** Pilihan folio tamu yang masih terbuka, diambil dari server */
export default function OpenFolioSelect({ value, onChange }: Props) {
  const [folios, setFolios] = useState<OpenFolio[] | null>(null);
  const [error, setError] = useState('');

  useEffect(() => {
    let active = true;
    api
      .get<OpenFolio[]>('/hotel/folios?status=open')
      .then((res) => active && setFolios(res || []))
      .catch((err) => active && setError(apiErrorMessage(err, 'Daftar folio belum bisa dimuat')));
    return () => {
      active = false;
    };
  }, []);

  const placeholder = error || (folios === null ? 'Memuat folio...' : folios.length ? 'Pilih folio tamu' : 'Tidak ada folio terbuka');

  return (
    <select className="erp-select" value={value} onChange={(e) => onChange(e.target.value)} required>
      <option value="">{placeholder}</option>
      {(folios || []).map((f) => (
        <option key={f.id} value={f.folio_no}>
          {[f.room_number && `Kamar ${f.room_number}`, f.guest_name, f.folio_no].filter(Boolean).join(' · ')}
        </option>
      ))}
    </select>
  );
}

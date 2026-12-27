'use client';

import { useState } from 'react';
import { Users } from 'lucide-react';
import { Code, CrudPanel, Field, Sub } from '../components/CrudPanel';
import { SpaShell, useSpaOutlets } from '../components/SpaShell';
import { SpaCustomer, SpaTherapist, formatIdr } from '../components/spaTypes';
import { asOptions, useSpaLists } from '../components/useSpaLists';

export default function SpaCustomersPage() {
  const { outlets, selectedOutletId, selectOutlet, refreshOutlets } = useSpaOutlets();
  const [version, setVersion] = useState(0);
  const { lists } = useSpaLists<{ therapists: SpaTherapist[] }>({ therapists: selectedOutletId && 'therapists?outlet_id=' + selectedOutletId });

  const fields: Field[] = [
    { name: 'customer_code', label: 'Kode pelanggan', required: true, placeholder: 'CUST-01' },
    { name: 'full_name', label: 'Nama lengkap', required: true },
    { name: 'phone', label: 'Nomor HP', type: 'tel', required: true },
    { name: 'email', label: 'Email', type: 'email' },
    { name: 'preferred_therapist_id', label: 'Terapis favorit', type: 'select', options: asOptions(lists.therapists) },
    { name: 'tier', label: 'Tingkat member', only: 'edit', required: true, placeholder: 'REGULAR' },
    { name: 'allergies', label: 'Alergi', placeholder: 'Mis. minyak lavender', wide: true },
    { name: 'health_notes', label: 'Catatan kesehatan', type: 'textarea', wide: true, hint: 'Hanya terbaca pemilik menu Customer.' },
    { name: 'photo_consent', label: 'Setuju difoto sebelum dan sesudah perawatan', type: 'checkbox' },
    { name: 'marketing_consent', label: 'Setuju menerima pesan promo WhatsApp', type: 'checkbox' },
  ];

  return <SpaShell title="Pelanggan spa" subtitle="Kontak, alergi, dan persetujuan pelanggan" outlets={outlets} selectedOutletId={selectedOutletId}
    onSelectOutlet={selectOutlet} onRefreshOutlets={refreshOutlets} onRefreshPage={() => setVersion(v => v + 1)}>
    {selectedOutletId && <CrudPanel<SpaCustomer> key={selectedOutletId} resource="customers" menu="/spa-wellness/customers" noun="Pelanggan" title="Daftar pelanggan"
      icon={<Users size={14}/>} version={version} query={{ outlet_id: selectedOutletId }} fixed={{ outlet_id: selectedOutletId }} fields={fields}
      search={c => [c.full_name, c.phone, c.customer_code, c.email].join(' ')}
      columns={[
        { label: 'Pelanggan', render: c => <><strong>{c.full_name}</strong><Sub><Code>{c.customer_code}</Code> · {c.phone}</Sub></> },
        { label: 'Alergi', render: c => c.allergies ? <strong style={{ color: 'var(--danger)' }}>{c.allergies}</strong> : '-' },
        { label: 'Member', render: c => <>{c.tier}<Sub>{c.loyalty_points} poin · saldo {formatIdr(c.wallet_balance)}</Sub></> },
        { label: 'Persetujuan', render: c => [c.photo_consent && 'Foto', c.marketing_consent && 'Promo WA'].filter(Boolean).join(', ') || 'Belum ada' },
      ]}/>}
  </SpaShell>;
}

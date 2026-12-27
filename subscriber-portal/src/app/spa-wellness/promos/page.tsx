'use client';

import { useState } from 'react';
import { Tag } from 'lucide-react';
import { Code, CrudPanel, Field, Sub } from '../components/CrudPanel';
import { SpaShell, useSpaOutlets } from '../components/SpaShell';
import { SpaService, formatIdr } from '../components/spaTypes';
import { localTime, shiftDate } from '../components/outletTime';
import { asOptions, nameOf, useSpaLists } from '../components/useSpaLists';

interface Promo {
  id: string; code: string; name: string; promo_type: string; discount_value: number; borne_by: string; outlet_share_pct: number; min_spend: number;
  max_discount: number | null; valid_from: string; valid_to: string; quota_total: number | null; quota_used: number; applicable_service_ids: string[]; is_active: boolean;
}
const payer: Record<string, string> = { pusat: 'Pusat', outlet: 'Outlet', shared: 'Dibagi' };

export default function SpaPromosPage() {
  const { outlets, selectedOutletId, selectedOutlet, selectOutlet, refreshOutlets } = useSpaOutlets();
  const zone = selectedOutlet?.timezone || 'Asia/Jakarta';
  const [version, setVersion] = useState(0);
  const { lists } = useSpaLists<{ services: SpaService[] }>({ services: 'services' });
  const today = localTime(new Date(), zone).slice(0, 10);

  const fields: Field[] = [
    { name: 'code', label: 'Kode promo', required: true, placeholder: 'HEMAT20', hint: 'Diketik kasir di POS.' },
    { name: 'name', label: 'Nama promo', required: true },
    { name: 'promo_type', label: 'Jenis diskon', type: 'select', required: true, options: [{ value: 'PERCENT', label: 'Persen' }, { value: 'FIXED', label: 'Nominal rupiah' }] },
    { name: 'discount_value', label: 'Nilai diskon', type: 'number', required: true },
    { name: 'min_spend', label: 'Belanja minimal (Rp)', type: 'number', required: true },
    { name: 'max_discount', label: 'Diskon paling tinggi (Rp)', type: 'number', hint: 'Kosongkan bila tidak dibatasi.', when: f => f.promo_type === 'PERCENT' },
    { name: 'valid_from', label: 'Mulai berlaku', type: 'datetime', required: true },
    { name: 'valid_to', label: 'Berakhir', type: 'datetime', required: true },
    { name: 'quota_total', label: 'Kuota pemakaian', type: 'number', min: 1, step: 1, hint: 'Kosongkan bila tidak dibatasi.' },
    { name: 'borne_by', label: 'Diskon ditanggung', type: 'select', required: true, hint: 'Bila ditanggung pusat, komisi terapis dihitung dari harga sebelum diskon.',
      options: [{ value: 'outlet', label: 'Outlet' }, { value: 'pusat', label: 'Pusat' }, { value: 'shared', label: 'Dibagi outlet dan pusat' }] },
    { name: 'outlet_share_pct', label: 'Bagian outlet (%)', type: 'percent', required: true, when: f => f.borne_by === 'shared' },
    { name: 'applicable_service_ids', label: 'Hanya untuk treatment', type: 'multi', options: asOptions(lists.services), hint: 'Tidak memilih apa pun berarti berlaku untuk semua treatment.' },
  ];

  return <SpaShell title="Promo dan voucher" subtitle="Kode diskon untuk booking dan POS" outlets={outlets} selectedOutletId={selectedOutletId}
    onSelectOutlet={selectOutlet} onRefreshOutlets={refreshOutlets} onRefreshPage={() => setVersion(v => v + 1)}>
    {selectedOutletId && <CrudPanel<Promo> key={selectedOutletId} resource="promos" menu="/spa-wellness/promos" noun="Promo" title="Daftar promo" icon={<Tag size={14}/>}
      version={version} zone={zone} query={{ outlet_id: selectedOutletId }} fixed={{ outlet_id: selectedOutletId }} fields={fields}
      defaults={{ promo_type: 'PERCENT', borne_by: 'outlet', min_spend: '0', outlet_share_pct: '50', valid_from: today + 'T00:00', valid_to: shiftDate(today, 30) + 'T23:59' }}
      prepare={(values, form) => {
        const next = { ...values };
        if (typeof next.code === 'string') next.code = next.code.toUpperCase();
        if ('borne_by' in next || 'outlet_share_pct' in next) {
          const share = form.borne_by === 'pusat' ? 0 : form.borne_by === 'outlet' ? 100 : Number(form.outlet_share_pct);
          next.outlet_share_pct = share;
          next.pusat_share_pct = 100 - share;
        }
        return next;
      }}
      search={p => p.code + ' ' + p.name}
      columns={[
        { label: 'Promo', render: p => <><strong>{p.name}</strong><Sub><Code>{p.code}</Code>{p.applicable_service_ids?.length > 0 && ' · ' + p.applicable_service_ids.map(id => nameOf(lists.services, id)).join(', ')}</Sub></> },
        { label: 'Diskon', align: 'right', render: p => <><strong>{p.promo_type === 'PERCENT' ? p.discount_value + '%' : formatIdr(p.discount_value)}</strong>{p.min_spend > 0 && <Sub>min. {formatIdr(p.min_spend)}</Sub>}</> },
        { label: 'Masa berlaku', render: p => {
          const late = Date.parse(p.valid_to) < Date.now();
          return <>{localTime(p.valid_from, zone).slice(0, 10)} s/d {localTime(p.valid_to, zone).slice(0, 10)}{late && <Sub><span style={{ color: 'var(--danger)' }}>Sudah berakhir</span></Sub>}</>;
        } },
        { label: 'Terpakai', align: 'center', render: p => p.quota_used + ' / ' + (p.quota_total ?? 'tanpa batas') },
        { label: 'Ditanggung', render: p => payer[p.borne_by] || p.borne_by },
      ]}/>}
  </SpaShell>;
}

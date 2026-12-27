'use client';

import { useState } from 'react';
import { ShieldCheck, ShieldOff, Tablet } from 'lucide-react';
import { api, apiErrorMessage } from '@/lib/api';
import { usePerm } from '@/components/PermissionGate';
import { Code, CrudPanel, Sub } from '../components/CrudPanel';
import { SpaShell, useSpaOutlets } from '../components/SpaShell';
import { FeedbackBanner, StatusBadge, btnSmDangerCls, btnSmSecondaryCls } from '../components/SpaPrimitives';
import { formatDateTime } from '../components/spaTypes';

interface Device { id: string; device_code: string; device_name: string; device_type: string; serial_number: string | null; status: string; activated_at: string | null }
const types = [{ value: 'cashier_tablet', label: 'Tablet kasir' }, { value: 'therapist_mobile', label: 'Ponsel terapis' }, { value: 'kiosk', label: 'Kios front desk' }];

export default function SpaDevicesPage() {
  const { outlets, selectedOutletId, selectOutlet, refreshOutlets } = useSpaOutlets();
  const { canUpdate } = usePerm('/spa-wellness/devices');
  const [version, setVersion] = useState(0);
  const [error, setError] = useState('');

  async function setAccess(device: Device, status: string) {
    try {
      await api.patch('/spa-wellness/devices/' + device.id, { status });
      setError('');
      setVersion(v => v + 1);
    } catch (e) { setError(apiErrorMessage(e, 'Akses perangkat tidak dapat diubah.')); }
  }

  return <SpaShell title="Perangkat outlet" subtitle="Tablet kasir, ponsel terapis, dan kios" outlets={outlets} selectedOutletId={selectedOutletId}
    onSelectOutlet={selectOutlet} onRefreshOutlets={refreshOutlets} onRefreshPage={() => setVersion(v => v + 1)}>
    <FeedbackBanner error={error} onClear={() => setError('')}/>
    {selectedOutletId && <CrudPanel<Device> key={selectedOutletId} resource="devices" menu="/spa-wellness/devices" noun="Perangkat" title="Daftar perangkat"
      icon={<Tablet size={14}/>} version={version} query={{ outlet_id: selectedOutletId }} fixed={{ outlet_id: selectedOutletId }} defaults={{ device_type: 'cashier_tablet' }}
      removeNote="Perangkat dihapus dari daftar. Bila hanya hilang sementara, cabut aksesnya saja."
      search={d => [d.device_code, d.device_name, d.serial_number].join(' ')}
      fields={[
        { name: 'device_code', label: 'Kode perangkat', required: true, placeholder: 'TAB-KASIR-1' },
        { name: 'device_name', label: 'Nama perangkat', required: true },
        { name: 'device_type', label: 'Jenis', type: 'select', required: true, options: types },
        { name: 'serial_number', label: 'Nomor seri' },
      ]}
      rowActions={d => canUpdate && (d.status === 'ACTIVE'
        ? <button type="button" className={btnSmDangerCls} onClick={() => setAccess(d, 'REVOKED')}><ShieldOff size={12}/> Cabut akses</button>
        : <button type="button" className={btnSmSecondaryCls} onClick={() => setAccess(d, 'ACTIVE')}><ShieldCheck size={12}/> Beri akses lagi</button>)}
      columns={[
        { label: 'Perangkat', render: d => <><strong>{d.device_name}</strong><Sub><Code>{d.device_code}</Code>{d.serial_number && ' · ' + d.serial_number}</Sub></> },
        { label: 'Jenis', render: d => types.find(t => t.value === d.device_type)?.label || d.device_type },
        { label: 'Diaktifkan', render: d => formatDateTime(d.activated_at) },
        { label: 'Akses', align: 'center', render: d => <StatusBadge status={d.status}/> },
      ]}/>}
  </SpaShell>;
}

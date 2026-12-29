'use client';

import { usePerm } from '@/components/PermissionGate';
import MonitoringTable from '../components/MonitoringTable';
import { formatTime } from '../components/SettingRow';

const ACTIVATION = {
  activated: { label: 'Sudah Aktivasi', chip: 'chip-success' },
  ready: { label: 'Akun Siap, Wajah Belum Terverifikasi', chip: 'chip-info' },
  pending: { label: 'Aktivasi Dalam Proses', chip: 'chip-warning' },
  not_activated: { label: 'Belum Aktivasi', chip: '' },
};

interface EmployeeAccount {
  id: string;
  employee_number: string;
  employee_name: string;
  activation: keyof typeof ACTIVATION;
  employee_active: boolean;
  account_enabled: boolean | null;
  last_login_at: string | null;
}

export default function MobileUsersPage() {
  const { canRead } = usePerm('/mobile-app/users');
  if (!canRead) return null;

  return (
    <MonitoringTable<EmployeeAccount>
      endpoint="/mobile-app/users"
      title="Akun Karyawan"
      description="Status aktivasi dan login terakhir aplikasi karyawan. Waktu mengikuti zona waktu perangkat."
      filterParam="activation"
      filterLabel="Semua Status Aktivasi"
      filterOptions={ACTIVATION}
      columns={['NIK', 'Nama Karyawan', 'Aktivasi', 'Akses Akun', 'Login Terakhir']}
      empty="Belum ada data karyawan."
      renderRow={account => {
        const status = ACTIVATION[account.activation];
        const inactive = !account.employee_active || account.account_enabled === false;
        const registered = account.activation === 'ready' || account.activation === 'activated';
        const access = inactive ? 'Nonaktif' : account.account_enabled && registered ? 'Aktif' : '—';
        return (
          <tr key={account.id}>
            <td>{account.employee_number}</td>
            <td>{account.employee_name}</td>
            <td><span className={`chip ${status.chip}`}>{status.label}</span></td>
            <td>{access}</td>
            <td>{account.last_login_at ? formatTime(account.last_login_at) : 'Belum Pernah Login'}</td>
          </tr>
        );
      }}
    />
  );
}

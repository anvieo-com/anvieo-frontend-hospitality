'use client';

import { usePerm } from '@/components/PermissionGate';
import MonitoringTable from '../components/MonitoringTable';
import UnlockButton from '../components/UnlockButton';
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
  account_id: number | null;
  failed_logins: number;
  locked_until: string | null;
}

export default function MobileUsersPage() {
  const { canRead, canUpdate } = usePerm('/mobile-app/users');
  if (!canRead) return null;

  return (
    <MonitoringTable<EmployeeAccount>
      endpoint="/mobile-app/users"
      title="Akun Karyawan"
      description="Status aktivasi, salah password, dan login terakhir. Akun yang terkunci tampil paling atas."
      filterParam="activation"
      filterLabel="Semua Status Aktivasi"
      filterOptions={ACTIVATION}
      columns={['NIK', 'Nama Karyawan', 'Aktivasi', 'Akses Akun', 'Salah Password', 'Login Terakhir']}
      empty="Belum ada data karyawan."
      renderRow={(account, refresh) => {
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
            <td>
              {account.locked_until || account.failed_logins > 0 ? (
                <div style={{ display: 'flex', flexWrap: 'wrap', alignItems: 'center', gap: 8 }}>
                  {account.locked_until
                    ? <span className="chip chip-danger">Terkunci sampai {formatTime(account.locked_until)}</span>
                    : <span className="chip chip-warning">{account.failed_logins}× salah</span>}
                  {canUpdate && account.account_id !== null && (
                    <UnlockButton accountId={account.account_id} name={account.employee_name} label={account.locked_until ? 'Buka kunci' : 'Nolkan'} onDone={refresh} />
                  )}
                </div>
              ) : '—'}
            </td>
            <td>{account.last_login_at ? formatTime(account.last_login_at) : 'Belum Pernah Login'}</td>
          </tr>
        );
      }}
    />
  );
}

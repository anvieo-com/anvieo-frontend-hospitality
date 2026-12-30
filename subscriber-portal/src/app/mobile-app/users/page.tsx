'use client';

import { useState } from 'react';
import { usePerm } from '@/components/PermissionGate';
import { DeleteButton, ResetPasswordButton, StatusButton } from '../components/AccountActions';
import { Person } from '../components/Avatar';
import { ACTIONS, RowActions } from '../components/ListFrame';
import MonitoringTable from '../components/MonitoringTable';
import UnlockButton from '../components/UnlockButton';
import { formatTime } from '../components/SettingRow';

const ACTIVATION = {
  activated: { label: 'Sudah Aktivasi', chip: 'chip-success' },
  ready: { label: 'Wajah Belum Terverifikasi', chip: 'chip-info' },
  pending: { label: 'Aktivasi Dalam Proses', chip: 'chip-warning' },
  not_activated: { label: 'Belum Aktivasi', chip: '' },
};
const VIEWS = { accounts: 'Akun', deletions: 'Riwayat Penghapusan' };

interface EmployeeAccount {
  id: string;
  employee_number: string;
  employee_name: string;
  photo: string | null;
  activation: keyof typeof ACTIVATION;
  employee_active: boolean;
  account_enabled: boolean | null;
  last_login_at: string | null;
  account_id: number | null;
  failed_logins: number;
  locked_until: string | null;
  must_change_password: boolean;
}

interface Deletion {
  id: number;
  employee_number: string;
  employee_name: string;
  reason: string;
  activity: Record<string, number>;
  deleted_by: string;
  deleted_by_email: string | null;
  deleted_at: string;
}

const access = (account: EmployeeAccount) => {
  if (!account.employee_active) return { label: 'Karyawan Nonaktif', chip: 'chip-danger' };
  if (account.account_id === null) return null;
  return account.account_enabled ? { label: 'Aktif', chip: 'chip-success' } : { label: 'Nonaktif', chip: 'chip-danger' };
};

const removed = (activity: Record<string, number>) =>
  Object.entries(activity).filter(([, count]) => count > 0).map(([label, count]) => `${label} ${count.toLocaleString('id-ID')}`).join(', ');

export default function MobileUsersPage() {
  const { canRead, canUpdate, canDelete } = usePerm('/mobile-app/users');
  const [view, setView] = useState<keyof typeof VIEWS>('accounts');
  if (!canRead) return null;

  const tabs = (
    <div role="group" aria-label="Tampilan" style={{ display: 'flex', gap: 2, padding: 3, marginLeft: 'auto', borderRadius: 8, border: '1px solid var(--border)', background: 'var(--bg)' }}>
      {Object.entries(VIEWS).map(([key, label]) => (
        <button key={key} type="button" aria-pressed={view === key} onClick={() => setView(key as keyof typeof VIEWS)}
          style={{
            height: 28, padding: '0 12px', border: 'none', borderRadius: 6, fontSize: 12, fontWeight: 600, cursor: 'pointer', whiteSpace: 'nowrap',
            background: view === key ? 'var(--brand-light)' : 'transparent', color: view === key ? 'var(--brand)' : 'var(--text-sub)',
          }}>{label}</button>
      ))}
    </div>
  );

  if (view === 'deletions') {
    return (
      <MonitoringTable<Deletion>
        key="deletions"
        endpoint="/mobile-app/users/deletions"
        title="Akun Karyawan"
        description="Siapa yang menghapus akun, kapan, dan alasannya"
        searchPlaceholder="Cari karyawan atau penghapus"
        columns={['Akun yang Dihapus', 'Alasan', 'Data yang Ikut Terhapus', 'Dihapus Oleh', 'Waktu']}
        unit="penghapusan"
        empty="Belum ada akun yang dihapus."
        toolbar={tabs}
        renderRow={item => (
          <tr key={item.id}>
            <td><Person name={item.employee_name} sub={item.employee_number} /></td>
            <td style={{ maxWidth: 320, overflowWrap: 'anywhere' }}>{item.reason}</td>
            <td style={{ maxWidth: 260, color: 'var(--text-sub)' }}>{removed(item.activity) || 'Tidak ada aktivitas'}</td>
            <td><Person name={item.deleted_by} sub={item.deleted_by_email} size={28} /></td>
            <td style={{ whiteSpace: 'nowrap' }}>{formatTime(item.deleted_at)}</td>
          </tr>
        )}
      />
    );
  }

  return (
    <MonitoringTable<EmployeeAccount>
      key="accounts"
      endpoint="/mobile-app/users"
      title="Akun Karyawan"
      description="Akun aplikasi karyawan. Yang terkunci tampil paling atas."
      filter={{ param: 'activation', label: 'Semua Status Aktivasi', options: ACTIVATION }}
      columns={['Karyawan', 'Aktivasi', 'Akses', 'Salah Password', 'Login Terakhir', ACTIONS]}
      unit="karyawan"
      empty="Belum ada data karyawan."
      toolbar={tabs}
      renderRow={(account, refresh) => {
        const activation = ACTIVATION[account.activation];
        const status = access(account);
        const ref = account.account_id !== null && {
          id: account.account_id, name: account.employee_name, number: account.employee_number, photo: account.photo,
        };
        const failed = !!account.locked_until || account.failed_logins > 0;
        return (
          <tr key={account.id}>
            <td><Person name={account.employee_name} sub={account.employee_number} photo={account.photo} /></td>
            <td><span className={`chip ${activation.chip}`} style={activation.chip ? undefined : { background: 'var(--surface-hover)', color: 'var(--text-sub)' }}>{activation.label}</span></td>
            <td>
              {status ? <span className={`chip ${status.chip}`}>{status.label}</span> : '—'}
              {account.must_change_password && <div style={{ marginTop: 4, fontSize: 11, color: 'var(--text-sub)', whiteSpace: 'nowrap' }}>Belum ganti password</div>}
            </td>
            <td>
              {!failed ? '—' : account.locked_until
                ? <span className="chip chip-danger">Terkunci sampai {formatTime(account.locked_until)}</span>
                : <span className="chip chip-warning">{account.failed_logins}× salah</span>}
            </td>
            <td style={{ whiteSpace: 'nowrap', color: account.last_login_at ? undefined : 'var(--text-sub)' }}>
              {account.last_login_at ? formatTime(account.last_login_at) : 'Belum pernah'}
            </td>
            <td>
              {ref ? (
                <RowActions>
                  {canUpdate && failed && (
                    <UnlockButton accountId={ref.id} name={ref.name} label={account.locked_until ? 'Buka kunci' : 'Nolkan'} onDone={refresh} />
                  )}
                  {canUpdate && account.employee_active && ['activated', 'ready'].includes(account.activation) && (
                    <ResetPasswordButton account={ref} onDone={refresh} />
                  )}
                  {canUpdate && account.employee_active && <StatusButton account={ref} enabled={!!account.account_enabled} onDone={refresh} />}
                  {canDelete && <DeleteButton account={ref} onDone={refresh} />}
                </RowActions>
              ) : <RowActions><span style={{ color: 'var(--text-sub)' }}>Belum punya akun</span></RowActions>}
            </td>
          </tr>
        );
      }}
    />
  );
}

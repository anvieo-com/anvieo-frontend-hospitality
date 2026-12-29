'use client';

import { useRef, useState } from 'react';
import { Trash2 } from 'lucide-react';
import { usePerm } from '@/components/PermissionGate';
import { useToast } from '@/components/ToastProvider';
import { api, apiErrorMessage } from '@/lib/api';
import { Person } from '../components/Avatar';
import { ACTIONS, RowActions } from '../components/ListFrame';
import MonitoringTable from '../components/MonitoringTable';
import UnlockButton from '../components/UnlockButton';
import { formatTime } from '../components/SettingRow';

const OUTCOMES = {
  success: { label: 'Login Berhasil', chip: 'chip-success' },
  registered: { label: 'Registrasi dan Login Berhasil', chip: 'chip-success' },
  invalid_password: { label: 'Kata Sandi Salah', chip: 'chip-danger' },
  locked: { label: 'Akun Terkunci', chip: 'chip-warning' },
  inactive: { label: 'Akun Nonaktif', chip: 'chip-warning' },
  unregistered: { label: 'Registrasi Belum Selesai', chip: 'chip-warning' },
  device_mismatch: { label: 'Perangkat Berbeda', chip: 'chip-warning' },
};

interface LoginLog {
  id: number;
  employee_number: string;
  employee_name: string | null;
  outcome: keyof typeof OUTCOMES;
  attempts: number;
  first_at: string;
  occurred_at: string;
  /** Keadaan akun saat ini; hanya diisi di baris teratas tiap akun. */
  account?: AccountState | null;
}

interface AccountState {
  id: number;
  failed_logins: number;
  locked: boolean;
  locked_until: string | null;
}

/** Baris riwayat mencatat kejadian; teks ini menjelaskan apakah akunnya masih terkunci sekarang. */
const lockStatus = ({ failed_logins, locked, locked_until }: AccountState, outcome: LoginLog['outcome']) => {
  if (locked) return `Terkunci sampai ${formatTime(locked_until)}`;
  if (failed_logins > 0) return `Tidak terkunci, hitungan salah password: ${failed_logins}`;
  if (outcome !== 'locked' && outcome !== 'invalid_password') return '';
  if (locked_until) return `Kunci berakhir ${formatTime(locked_until)}`;
  return outcome === 'locked' ? 'Kunci sudah dibuka' : '';
};

export default function MobileLoginLogsPage() {
  const { canRead, canDelete } = usePerm('/mobile-app/login-logs');
  const { canUpdate: canUnlock } = usePerm('/mobile-app/users');
  const { showToast } = useToast();
  const [clearing, setClearing] = useState(false);
  const dialog = useRef<HTMLDialogElement>(null);
  if (!canRead) return null;

  const clearLogs = async (reload: () => void) => {
    setClearing(true);
    try {
      const { deleted } = await api.delete<{ deleted: number }>('/mobile-app/login-logs');
      dialog.current?.close();
      showToast(`${deleted.toLocaleString('id-ID')} entri riwayat dihapus.`);
      reload();
    } catch (e) {
      showToast(apiErrorMessage(e, 'Gagal menghapus riwayat login.'), 'error');
    } finally {
      setClearing(false);
    }
  };

  return (
    <MonitoringTable<LoginLog>
      endpoint="/mobile-app/login-logs"
      title="Riwayat Login"
      description="Salah password beruntun digabung menjadi satu baris. Status kunci tampil di baris teratas tiap akun."
      filter={{ param: 'outcome', label: 'Semua Hasil', options: OUTCOMES }}
      columns={['Waktu', 'Karyawan', 'Hasil', 'Status Kunci', ACTIONS]}
      unit="entri"
      empty="Belum ada riwayat login."
      renderRow={(event, refresh, photos) => {
        const outcome = OUTCOMES[event.outcome];
        const { account } = event;
        const status = account ? lockStatus(account, event.outcome) : '';
        const name = event.employee_name || event.employee_number;
        return (
          <tr key={event.id}>
            <td style={{ whiteSpace: 'nowrap' }}>
              {formatTime(event.occurred_at)}
              {event.attempts > 1 && <div style={{ fontSize: 11, color: 'var(--text-sub)', marginTop: 1 }}>Mulai {formatTime(event.first_at)}</div>}
            </td>
            <td><Person name={name} sub={event.employee_name ? event.employee_number : null} photo={photos[event.employee_number]} /></td>
            <td><span className={`chip ${outcome?.chip || ''}`}>{outcome?.label || event.outcome}{event.attempts > 1 && ` ${event.attempts}×`}</span></td>
            <td style={{ color: 'var(--text-sub)' }}>{status || '—'}</td>
            <td>
              {canUnlock && account && (account.locked || account.failed_logins > 0) && (
                <RowActions><UnlockButton accountId={account.id} name={name} label={account.locked ? 'Buka kunci' : 'Nolkan'} onDone={refresh} /></RowActions>
              )}
            </td>
          </tr>
        );
      }}
      actions={({ reload, loading, error }) => canDelete && (
        <>
          <button className="erp-btn erp-btn-danger" type="button" disabled={loading || !!error || clearing}
            onClick={() => dialog.current?.showModal()}><Trash2 size={14} /> Bersihkan Riwayat</button>
          <dialog ref={dialog} aria-labelledby="clear-mobile-logs-title" aria-describedby="clear-mobile-logs-description"
            onCancel={event => { if (clearing) event.preventDefault(); }}
            style={{ margin: 'auto', padding: 0, border: 0, borderRadius: 12, width: 'min(440px, 95vw)' }}>
            <div className="erp-modal">
              <div className="erp-modal-header">
                <h2 id="clear-mobile-logs-title" className="erp-modal-title">Bersihkan semua riwayat login?</h2>
              </div>
              <p id="clear-mobile-logs-description" className="erp-modal-body">
                Semua entri riwayat login Mobile App perusahaan ini akan dihapus permanen, termasuk entri di luar filter.
                Akun dan waktu login terakhir tetap tersimpan.
              </p>
              <div className="erp-modal-footer">
                <button className="erp-btn" type="button" autoFocus disabled={clearing}
                  onClick={() => dialog.current?.close()}>Batal</button>
                <button className="erp-btn erp-btn-danger" type="button" disabled={clearing}
                  onClick={() => void clearLogs(reload)}>{clearing ? 'Menghapus…' : 'Hapus Semua'}</button>
              </div>
            </div>
          </dialog>
        </>
      )}
    />
  );
}

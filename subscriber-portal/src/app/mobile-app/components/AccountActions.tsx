'use client';

import { useEffect, useRef, useState, type FormEvent, type ReactNode } from 'react';
import { createPortal } from 'react-dom';
import { AlertTriangle, CircleCheck, CircleSlash, KeyRound, Trash2, X } from 'lucide-react';
import { useToast } from '@/components/ToastProvider';
import { api, apiErrorMessage } from '@/lib/api';
import { Person } from './Avatar';

export interface AccountRef {
  id: number;
  name: string;
  number: string;
  photo?: string | null;
}

interface ActivityPreview {
  employee_active: boolean;
  activity: Record<string, number>;
  verifier: string;
  verifier_email: string | null;
  otp_required: boolean;
}

const MIN_REASON = 10;

/** Dirender di body: tombolnya ada di sel tabel, yang gaya dan tumpukannya tidak boleh ikut ke jendela ini. */
function Modal({ title, width = 460, error, busy, onClose, onSubmit, footer, children }: {
  title: string; width?: number; error?: string; busy: boolean; onClose: () => void; onSubmit: () => void; footer: ReactNode; children: ReactNode;
}) {
  useEffect(() => {
    const onKey = (event: KeyboardEvent) => { if (event.key === 'Escape' && !busy) onClose(); };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [busy, onClose]);

  return createPortal(
    <div className="erp-modal-overlay">
      <form className="erp-modal" role="dialog" aria-modal="true" aria-label={title} style={{ maxWidth: width }}
        onSubmit={(event: FormEvent) => { event.preventDefault(); onSubmit(); }}>
        <div className="erp-modal-header">
          <span className="erp-modal-title">{title}</span>
          <button type="button" className="erp-modal-close" aria-label="Tutup" disabled={busy} onClick={onClose}><X size={16} /></button>
        </div>
        <div className="erp-modal-body" style={{ display: 'flex', flexDirection: 'column', gap: 16, fontSize: 13, lineHeight: 1.5, color: 'var(--text-main)' }}>{children}</div>
        {error && <div role="alert" style={{ padding: '10px 24px', borderTop: '1px solid var(--border)', fontSize: 13, fontWeight: 600, color: 'var(--danger)' }}>{error}</div>}
        <div className="erp-modal-footer">{footer}</div>
      </form>
    </div>,
    document.body,
  );
}

/** Menonaktifkan menutup akses tanpa menghapus apa pun; bisa dibatalkan kapan saja. */
export function StatusButton({ account, enabled, onDone }: { account: AccountRef; enabled: boolean; onDone: () => void }) {
  const { showToast } = useToast();
  const [asking, setAsking] = useState(false);
  const [busy, setBusy] = useState(false);

  const save = async () => {
    setBusy(true);
    try {
      await api.put(`/mobile-app/users/${account.id}/status`, { enabled: !enabled });
      showToast(enabled ? `Akun ${account.name} dinonaktifkan.` : `Akun ${account.name} aktif kembali.`);
      setAsking(false);
      onDone();
    } catch (e) {
      showToast(apiErrorMessage(e, 'Gagal mengubah status akun.'), 'error');
    } finally {
      setBusy(false);
    }
  };

  return (
    <>
      <button type="button" className="erp-btn erp-btn-sm erp-btn-secondary" disabled={busy} style={{ whiteSpace: 'nowrap' }}
        aria-label={`${enabled ? 'Nonaktifkan' : 'Aktifkan'} ${account.name}`} onClick={() => (enabled ? setAsking(true) : void save())}>
        {enabled ? <><CircleSlash size={13} /> Nonaktifkan</> : <><CircleCheck size={13} /> Aktifkan</>}
      </button>
      {asking && (
        <Modal title="Nonaktifkan akun?" busy={busy} onClose={() => setAsking(false)} onSubmit={save} footer={(
          <>
            <button type="button" className="erp-btn erp-btn-secondary" disabled={busy} onClick={() => setAsking(false)}>Batal</button>
            <button type="submit" className="erp-btn erp-btn-danger" autoFocus disabled={busy}>{busy ? 'Menyimpan…' : 'Nonaktifkan'}</button>
          </>
        )}>
          <Person name={account.name} sub={account.number} photo={account.photo} size={40} />
          <p>Karyawan ini langsung tidak bisa memakai aplikasi, termasuk untuk absen. Data dan riwayatnya tetap ada, dan akunnya bisa diaktifkan lagi.</p>
        </Modal>
      )}
    </>
  );
}

export function ResetPasswordButton({ account, onDone }: { account: AccountRef; onDone: () => void }) {
  const [open, setOpen] = useState(false);
  return (
    <>
      <button type="button" className="erp-btn erp-btn-sm erp-btn-secondary" style={{ whiteSpace: 'nowrap' }}
        aria-label={`Reset password ${account.name}`} onClick={() => setOpen(true)}><KeyRound size={13} /> Reset password</button>
      {open && <ResetPasswordDialog account={account} endpoint={`/mobile-app/users/${account.id}/reset-password`} onClose={() => setOpen(false)} onDone={onDone} />}
    </>
  );
}

/** Password sementaranya ditentukan server dan hanya tampil di sini, untuk disampaikan ke karyawan. */
export function ResetPasswordDialog({ account, endpoint, onClose, onDone }: {
  account: AccountRef; endpoint: string; onClose: () => void; onDone: () => void;
}) {
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const [password, setPassword] = useState('');

  const reset = async () => {
    if (password) return onClose();
    setBusy(true);
    setError('');
    try {
      const res = await api.put(endpoint);
      setPassword(res.data.temporary_password);
      onDone();
    } catch (e) {
      setError(apiErrorMessage(e, 'Gagal mereset password.'));
    } finally {
      setBusy(false);
    }
  };

  return (
    <Modal title={password ? 'Password sudah direset' : 'Reset password?'} error={error} busy={busy} onClose={onClose} onSubmit={reset} footer={password ? (
      <button type="submit" className="erp-btn erp-btn-primary" autoFocus>Selesai</button>
    ) : (
      <>
        <button type="button" className="erp-btn erp-btn-secondary" disabled={busy} onClick={onClose}>Batal</button>
        <button type="submit" className="erp-btn erp-btn-primary" autoFocus disabled={busy}>{busy ? 'Mereset…' : 'Reset password'}</button>
      </>
    )}>
      <Person name={account.name} sub={account.number} photo={account.photo} size={40} />
      {password ? (
        <>
          <div style={{ padding: '14px 16px', borderRadius: 8, border: '1px solid var(--border)', background: 'var(--bg)' }}>
            <div style={{ fontSize: 12, color: 'var(--text-sub)' }}>Password sementara</div>
            <div style={{ fontSize: 22, fontWeight: 700, letterSpacing: 1, userSelect: 'all' }}>{password}</div>
          </div>
          <p>Sampaikan password ini ke karyawan. Setelah masuk, aplikasi langsung memintanya membuat password baru.</p>
        </>
      ) : (
        <p>Password lama tidak berlaku lagi dan aplikasinya di HP akan keluar. Karyawan masuk dengan password sementara, lalu wajib membuat password baru sebelum bisa absen.</p>
      )}
    </Modal>
  );
}

export function DeleteButton({ account, onDone }: { account: AccountRef; onDone: () => void }) {
  const [open, setOpen] = useState(false);
  return (
    <>
      <button type="button" className="erp-btn-icon erp-btn-icon-sm erp-btn-icon-danger" title="Hapus akun" aria-label={`Hapus akun ${account.name}`}
        onClick={() => setOpen(true)}><Trash2 size={14} /></button>
      {open && <DeleteDialog account={account} onClose={() => setOpen(false)} onDone={() => { setOpen(false); onDone(); }} />}
    </>
  );
}

function DeleteDialog({ account, onClose, onDone }: { account: AccountRef; onClose: () => void; onDone: () => void }) {
  const { showToast } = useToast();
  const [preview, setPreview] = useState<ActivityPreview>();
  const [reason, setReason] = useState('');
  const [password, setPassword] = useState('');
  const [otp, setOtp] = useState('');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const passwordInput = useRef<HTMLInputElement>(null);

  // Setelah ditolak, langsung bisa mengetik password lagi.
  useEffect(() => { if (error && !busy) passwordInput.current?.focus(); }, [error, busy]);

  useEffect(() => {
    const controller = new AbortController();
    api.get<{ data: ActivityPreview }>(`/mobile-app/users/${account.id}/activity`, { signal: controller.signal })
      .then(response => setPreview(response.data))
      .catch(e => { if (!controller.signal.aborted) setError(apiErrorMessage(e, 'Gagal memeriksa aktivitas akun.')); });
    return () => controller.abort();
  }, [account.id]);

  const ready = !!preview && reason.trim().length >= MIN_REASON && !!password && (!preview.otp_required || !!otp.trim());

  const remove = async () => {
    if (!ready || busy) return;
    setBusy(true);
    setError('');
    try {
      await api.delete(`/mobile-app/users/${account.id}`, {
        body: JSON.stringify({ reason: reason.trim(), password, otp_code: otp.trim() || null }),
      });
      showToast(`Akun ${account.name} dan seluruh aktivitasnya dihapus.`);
      onDone();
    } catch (e) {
      setPassword('');
      setOtp('');
      setError(apiErrorMessage(e, 'Gagal menghapus akun.'));
      setBusy(false);
    }
  };

  return (
    <Modal title="Hapus akun secara permanen" width={660} error={error} busy={busy} onClose={onClose} onSubmit={remove} footer={(
      <>
        <button type="button" className="erp-btn erp-btn-secondary" disabled={busy} onClick={onClose}>Batal</button>
        <button type="submit" className="erp-btn erp-btn-danger" disabled={!ready || busy} style={{ opacity: !ready || busy ? 0.5 : 1 }}>
          <Trash2 size={14} /> {busy ? 'Menghapus…' : 'Hapus Permanen'}
        </button>
      </>
    )}>
      <Person name={account.name} sub={account.number} photo={account.photo} size={40} />

      <div>
        <p>Akun ini dan semua datanya di bawah akan hilang dan <strong>tidak bisa dikembalikan</strong>. Data karyawan, jadwal shift, kuota cuti, dan slip gaji tidak ikut terhapus.</p>
        <dl style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(200px, 1fr))', gap: '0 24px', marginTop: 10 }}>
          {preview && Object.entries(preview.activity).map(([label, count]) => (
            <div key={label} style={{ display: 'flex', justifyContent: 'space-between', gap: 12, padding: '6px 0', borderBottom: '1px solid var(--border)' }}>
              <dt style={{ color: 'var(--text-sub)' }}>{label}</dt>
              <dd style={{ fontWeight: 600, fontVariantNumeric: 'tabular-nums' }}>{count.toLocaleString('id-ID')}</dd>
            </div>
          ))}
        </dl>
        {!preview && !error && <p style={{ color: 'var(--text-sub)', marginTop: 10 }}>Menghitung aktivitas…</p>}
      </div>

      {preview?.employee_active && (
        <div style={{ display: 'flex', gap: 10, padding: 12, borderRadius: 8, background: 'var(--warning-light)' }}>
          <AlertTriangle size={16} aria-hidden="true" style={{ color: 'var(--warning)', flexShrink: 0, marginTop: 2 }} />
          <span>Karyawan ini masih aktif. Absensi yang terhapus dihitung tidak hadir di payroll yang belum dihitung, dan ia bisa mendaftar lagi di aplikasi. Untuk menutup aksesnya saja, pakai Nonaktifkan.</span>
        </div>
      )}

      <div className="erp-field">
        <label className="erp-label" htmlFor="delete-reason">Alasan penghapusan</label>
        <textarea id="delete-reason" className="erp-textarea" autoFocus required maxLength={500} rows={2} disabled={busy}
          style={{ height: 'auto', padding: '8px 12px', resize: 'vertical' }} placeholder="Contoh: karyawan mengundurkan diri per 31 Desember"
          value={reason} onChange={event => setReason(event.target.value)} />
        <span className="erp-hint">Minimal {MIN_REASON} huruf. Tersimpan di Riwayat Penghapusan bersama nama Anda.</span>
      </div>

      {preview && (
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(220px, 1fr))', gap: '12px 24px', paddingTop: 16, borderTop: '1px solid var(--border)' }}>
          <div>
            <div style={{ fontSize: 12, color: 'var(--text-sub)', marginBottom: 6 }}>Dihapus oleh</div>
            <Person name={preview.verifier} sub={preview.verifier_email} size={32} />
          </div>
          <div className="erp-field">
            <label className="erp-label" htmlFor="delete-password">Password portal Anda</label>
            <input id="delete-password" ref={passwordInput} className="erp-input" type="password" autoComplete="current-password" required disabled={busy}
              value={password} onChange={event => setPassword(event.target.value)} />
          </div>
          {preview.otp_required && (
            <div className="erp-field">
              <label className="erp-label" htmlFor="delete-otp">Kode verifikasi dua langkah</label>
              <input id="delete-otp" className="erp-input" autoComplete="one-time-code" inputMode="numeric" maxLength={20} required disabled={busy}
                value={otp} onChange={event => setOtp(event.target.value)} />
            </div>
          )}
        </div>
      )}
    </Modal>
  );
}

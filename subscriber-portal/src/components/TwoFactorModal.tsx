'use client';

import { useEffect, useState, type FormEvent } from 'react';
import { createPortal } from 'react-dom';
import { api, apiErrorMessage } from '@/lib/api';
import { qrMatrix } from '@/lib/qr';

interface Status { enabled: boolean; enabled_at: string | null; recovery_codes_left: number }
interface Setup { secret: string; otpauth_url: string }

function QrCode({ text }: { text: string }) {
  const grid = qrMatrix(text);
  const size = grid.length + 8;
  const path = grid.flatMap((row, r) => row.map((dark, c) => (dark ? `M${c + 4} ${r + 4}h1v1h-1z` : ''))).join('');
  return (
    <svg viewBox={`0 0 ${size} ${size}`} width={220} height={220} role="img" aria-label="Kode QR untuk aplikasi autentikator" shapeRendering="crispEdges" data-keep-color>
      <rect width={size} height={size} fill="#ffffff" /><path d={path} fill="#000000" />
    </svg>
  );
}

export default function TwoFactorModal({ onClose }: { onClose: () => void }) {
  const [status, setStatus] = useState<Status | null>(null);
  const [setup, setSetup] = useState<Setup | null>(null);
  const [codes, setCodes] = useState<string[] | null>(null);
  const [code, setCode] = useState('');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');

  useEffect(() => {
    api.get<Status>('/auth/two-factor').then(setStatus).catch(err => setError(apiErrorMessage(err, 'Status verifikasi gagal dimuat.')));
  }, []);

  async function run(action: () => Promise<void>, fallback: string) {
    if (busy) return;
    setBusy(true);
    setError('');
    try {
      await action();
      setCode('');
    } catch (err) {
      setError(apiErrorMessage(err, fallback));
    } finally {
      setBusy(false);
    }
  }

  function submit(event: FormEvent) {
    event.preventDefault();
    if (setup) {
      void run(async () => {
        const result = await api.post<{ recovery_codes: string[] }>('/auth/two-factor/enable', { code });
        setCodes(result.recovery_codes);
        setSetup(null);
      }, 'Kode gagal diperiksa.');
    } else {
      void run(async () => {
        await api.post('/auth/two-factor/disable', { code });
        setStatus({ enabled: false, enabled_at: null, recovery_codes_left: 0 });
      }, 'Verifikasi dua langkah gagal dinonaktifkan.');
    }
  }

  const codeField = (label: string) => (
    <label className="erp-field"><span className="erp-label">{label}</span>
      <input className="erp-input" required autoFocus minLength={6} maxLength={20} autoComplete="one-time-code" value={code} onChange={e => setCode(e.target.value)} /></label>
  );

  return createPortal(
    <div className="erp-modal-overlay" style={{ zIndex: 99999 }}>
      <section className="erp-modal" style={{ maxWidth: 480 }} role="dialog" aria-modal="true" aria-labelledby="two-factor-title">
        <div className="erp-modal-header"><h2 id="two-factor-title" className="erp-modal-title">Verifikasi dua langkah</h2></div>
        <form onSubmit={submit} style={{ display: 'flex', flexDirection: 'column', minHeight: 0 }}>
          <div className="erp-modal-body flex flex-col gap-3">
            {codes ? <>
              <p>Verifikasi dua langkah aktif. Simpan kode cadangan ini di tempat aman; kode tidak ditampilkan lagi.</p>
              <ul className="grid grid-cols-2 gap-2 font-mono">{codes.map(item => <li key={item}>{item}</li>)}</ul>
              <p className="erp-hint">Setiap kode bisa dipakai sekali untuk masuk saat ponsel tidak ada.</p>
            </> : setup ? <>
              <p>Pindai dengan Google Authenticator, Microsoft Authenticator, atau aplikasi sejenis.</p>
              <div className="self-center"><QrCode text={setup.otpauth_url} /></div>
              <p className="erp-hint">Tidak bisa memindai? Masukkan kunci ini: <span className="font-mono" style={{ overflowWrap: 'anywhere' }}>{setup.secret}</span></p>
              {codeField('6 angka yang tampil di aplikasi')}
            </> : status?.enabled ? <>
              <p>Aktif. Setiap login meminta kode dari aplikasi autentikator. Sisa kode cadangan {status.recovery_codes_left}.</p>
              {codeField('Kode saat ini untuk menonaktifkan')}
            </> : status && <p>Setelah password, login akan meminta 6 angka dari aplikasi autentikator di ponsel Anda.</p>}
            {!status && !error && <p role="status">Memuat…</p>}
            {error && <p role="alert">{error}</p>}
          </div>
          <div className="erp-modal-footer">
            <button type="button" className="erp-btn" disabled={busy} onClick={onClose}>{codes ? 'Sudah saya simpan' : 'Tutup'}</button>
            {!codes && (setup ? <button type="submit" className="erp-btn erp-btn-primary" disabled={busy}>Aktifkan</button>
              : status?.enabled ? <button type="submit" className="erp-btn erp-btn-danger" disabled={busy}>Nonaktifkan</button>
                : status && <button type="button" className="erp-btn erp-btn-primary" disabled={busy} onClick={() => void run(async () => setSetup(await api.post<Setup>('/auth/two-factor/setup')), 'Pengaturan gagal dimulai.')}>Mulai</button>)}
          </div>
        </form>
      </section>
    </div>,
    document.body,
  );
}

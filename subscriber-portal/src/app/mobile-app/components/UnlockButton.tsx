'use client';

import { useState } from 'react';
import { Unlock } from 'lucide-react';
import { useToast } from '@/components/ToastProvider';
import { api, apiErrorMessage } from '@/lib/api';

/** Membuka kunci akun sekaligus mengembalikan hitungan salah password ke nol. */
export default function UnlockButton({ accountId, name, label, onDone }: { accountId: number; name: string; label: string; onDone: () => void }) {
  const { showToast } = useToast();
  const [busy, setBusy] = useState(false);

  const unlock = async () => {
    setBusy(true);
    try {
      await api.put(`/mobile-app/users/${accountId}/unlock`);
      showToast(`Kunci ${name} dibuka, hitungan salah password kembali ke nol.`);
      onDone();
    } catch (e) {
      showToast(apiErrorMessage(e, 'Gagal membuka kunci akun.'), 'error');
    } finally {
      setBusy(false);
    }
  };

  return (
    <button type="button" className="erp-btn erp-btn-sm erp-btn-primary" style={{ whiteSpace: 'nowrap' }} disabled={busy}
      aria-label={`${label} ${name}`} onClick={unlock}><Unlock size={13} /> {label}</button>
  );
}

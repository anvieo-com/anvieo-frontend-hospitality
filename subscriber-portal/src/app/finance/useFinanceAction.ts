import { useState } from 'react';
import { apiErrorMessage } from '@/lib/api';

export const todayJakarta = () => new Intl.DateTimeFormat('en-CA', { timeZone: 'Asia/Jakarta' }).format(new Date());

/** Menjalankan satu penyimpanan pada satu waktu beserta pesan berhasil atau penolakannya. */
export function useFinanceAction() {
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const [notice, setNotice] = useState('');

  async function run(action: () => Promise<string | void>, fallback: string): Promise<boolean> {
    if (busy) return false;
    setBusy(true);
    setError('');
    setNotice('');
    try {
      setNotice((await action()) || '');
      return true;
    } catch (err) {
      setError(apiErrorMessage(err, fallback));
      return false;
    } finally {
      setBusy(false);
    }
  }

  return { busy, error, notice, run, setError };
}

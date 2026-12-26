'use client';

import { useCallback, useEffect, useState, type FormEvent } from 'react';
import { api, type Currency, type CurrencyRate, type ForexPosition } from '@/lib/accountingApi';
import { apiErrorMessage } from '@/lib/api';
import { fmtCurrency } from '@/lib/styles';
import { usePerm } from '@/components/PermissionGate';
import LoadingOverlay from '@/components/LoadingOverlay';
import { todayJakarta, useFinanceAction } from '../useFinanceAction';

const amount = (value: number) => new Intl.NumberFormat('id-ID', { minimumFractionDigits: 2, maximumFractionDigits: 6 }).format(value);
const blankRate = () => ({ code: '', name: '', rate_date: todayJakarta(), rate: '' });

export default function CurrenciesPage() {
  const page = usePerm('/finance/currencies');
  const journals = usePerm('/finance/journals');
  const canChange = page.canCreate || page.canUpdate || journals.canCreate;
  const [currencies, setCurrencies] = useState<Currency[]>([]);
  const [positions, setPositions] = useState<ForexPosition[]>([]);
  const [history, setHistory] = useState<{ code: string; rates: CurrencyRate[] } | null>(null);
  const [asOf, setAsOf] = useState(todayJakarta);
  const [rate, setRate] = useState(blankRate);
  const [opening, setOpening] = useState<Record<string, string>>({});
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState('');
  const { busy, error, notice, run, setError } = useFinanceAction();

  const load = useCallback(async () => {
    if (!asOf) return;
    setLoading(true);
    setLoadError('');
    try {
      const [list, preview] = await Promise.all([api.listCurrencies(), api.previewRevaluation(asOf)]);
      setCurrencies(list);
      setPositions(preview);
    } catch (err) {
      setLoadError(apiErrorMessage(err, 'Data valas gagal dimuat.'));
    } finally {
      setLoading(false);
    }
  }, [asOf]);

  useEffect(() => { void load(); }, [load]);

  async function saveRate(event: FormEvent) {
    event.preventDefault();
    const done = await run(async () => {
      await api.saveCurrencyRate({ ...rate, name: rate.name || undefined });
      return `Kurs ${rate.code} per ${rate.rate_date} tersimpan.`;
    }, 'Kurs gagal disimpan.');
    if (done) {
      setRate(blankRate());
      setHistory(null);
      await load();
    }
  }

  async function saveOpening(position: ForexPosition) {
    const done = await run(async () => {
      await api.setForeignOpening(position.account_id, opening[position.account_id]);
      return `Saldo ${position.currency} ${position.account_name} tersimpan.`;
    }, 'Saldo valas gagal disimpan.');
    if (done) await load();
  }

  async function revalue() {
    const done = await run(async () => {
      const result = await api.postRevaluation(asOf);
      return result.voucher_number
        ? `Revaluasi terjurnal ${result.voucher_number}: laba kurs ${fmtCurrency(result.gain)}, rugi kurs ${fmtCurrency(result.loss)}.`
        : 'Tidak ada selisih kurs yang perlu dijurnal.';
    }, 'Revaluasi gagal dijalankan.');
    if (done) await load();
  }

  async function showHistory(code: string) {
    try {
      setHistory({ code, rates: await api.listCurrencyRates(code) });
    } catch (err) {
      setError(apiErrorMessage(err, 'Riwayat kurs gagal dimuat.'));
    }
  }

  const difference = positions.reduce((sum, row) => sum + (row.difference ?? 0), 0);

  return (
    <div className="erp-page">
      <LoadingOverlay loading={loading} text="Memuat data valas…" />
      <header className="erp-topbar">
        <div>
          <h1 className="erp-topbar-title">Kurs & Revaluasi Valas</h1>
          <p className="erp-topbar-sub">Kurs tengah harian dan penyesuaian saldo akun bermata uang asing ke rupiah.</p>
        </div>
      </header>
      <div className="erp-scroll flex flex-col gap-4">
        {(loadError || error) && <p role="alert">{loadError || error}</p>}
        {notice && <p role="status">{notice}</p>}

        <section className="erp-card" aria-labelledby="revaluation">
          <div className="flex flex-wrap items-end justify-between gap-3 p-4!">
            <div>
              <h2 id="revaluation" className="font-semibold">Revaluasi saldo</h2>
              <p className="erp-topbar-sub">Menyesuaikan nilai rupiah ke kurs tanggal ini. Bisa diulang; hanya selisih baru yang dijurnal.</p>
            </div>
            <div className="flex flex-wrap items-end gap-2">
              <label className="erp-field"><span className="erp-label">Per tanggal</span><input type="date" className="erp-input" value={asOf} onChange={e => setAsOf(e.target.value)} /></label>
              {canChange && <button type="button" className="erp-btn erp-btn-primary" onClick={() => void revalue()}
                disabled={busy || loading || !asOf || !positions.length || positions.some(row => row.problem)}>Jurnal selisih {fmtCurrency(difference)}</button>}
            </div>
          </div>
          <div className="erp-grid-scroll">
            <table className="erp-table">
              <thead><tr><th>Akun</th><th className="text-right">Saldo valas</th><th className="text-right">Nilai buku</th><th className="text-right">Kurs</th><th className="text-right">Nilai baru</th><th className="text-right">Selisih</th></tr></thead>
              <tbody>
                {!positions.length && <tr><td colSpan={6}>Belum ada akun aset atau kewajiban bermata uang asing. Mata uang akun diatur di Bagan Akun.</td></tr>}
                {positions.map(row => <tr key={row.account_id}>
                  <td>{row.account_code} · {row.account_name}
                    {row.problem && <span className="erp-hint block">{row.problem}</span>}
                    {row.needs_opening && canChange && <span className="mt-2! flex flex-wrap items-center gap-2">
                      <input type="number" step="any" className="erp-input" style={{ maxWidth: 180 }} aria-label={`Saldo ${row.currency} ${row.account_name}`} placeholder={`Saldo dalam ${row.currency}`}
                        value={opening[row.account_id] ?? ''} onChange={e => setOpening({ ...opening, [row.account_id]: e.target.value })} />
                      <button type="button" className="erp-btn erp-btn-sm" disabled={busy || !opening[row.account_id]} onClick={() => void saveOpening(row)}>Simpan saldo</button>
                    </span>}
                  </td>
                  <td className="text-right tabular-nums whitespace-nowrap">{row.currency} {amount(row.foreign_balance)}</td>
                  <td className="text-right tabular-nums whitespace-nowrap">{fmtCurrency(row.book_value)}</td>
                  <td className="text-right tabular-nums whitespace-nowrap">{row.rate === null ? '—' : amount(row.rate)}{row.rate_date && <span className="erp-hint block">{row.rate_date}</span>}</td>
                  <td className="text-right tabular-nums whitespace-nowrap">{row.revalued === null ? '—' : fmtCurrency(row.revalued)}</td>
                  <td className="text-right tabular-nums whitespace-nowrap">{row.difference === null ? '—' : fmtCurrency(row.difference)}</td>
                </tr>)}
              </tbody>
            </table>
          </div>
        </section>

        {canChange && <form className="erp-card p-4!" onSubmit={saveRate} aria-labelledby="new-rate">
          <h2 id="new-rate" className="mb-3! font-semibold">Catat kurs</h2>
          <div className="erp-form-row items-end">
            <label className="erp-field"><span className="erp-label">Kode mata uang</span>
              <input required pattern="[A-Za-z]{3}" title="Tiga huruf, misalnya USD" maxLength={3} list="currency-codes" className="erp-input" value={rate.code} onChange={e => setRate({ ...rate, code: e.target.value.toUpperCase() })} />
              <datalist id="currency-codes">{currencies.map(row => <option key={row.code} value={row.code}>{row.name}</option>)}</datalist></label>
            {rate.code.length === 3 && !currencies.some(row => row.code === rate.code) &&
              <label className="erp-field"><span className="erp-label">Nama mata uang baru</span><input required className="erp-input" value={rate.name} onChange={e => setRate({ ...rate, name: e.target.value })} /></label>}
            <label className="erp-field"><span className="erp-label">Tanggal kurs</span><input type="date" required className="erp-input" value={rate.rate_date} onChange={e => setRate({ ...rate, rate_date: e.target.value })} /></label>
            <label className="erp-field"><span className="erp-label">Rupiah per 1 {rate.code || 'unit'}</span><input type="number" required min="0.000001" step="any" className="erp-input" value={rate.rate} onChange={e => setRate({ ...rate, rate: e.target.value })} /></label>
            <button type="submit" className="erp-btn erp-btn-primary" disabled={busy}>Simpan kurs</button>
          </div>
        </form>}

        <section className="erp-card" aria-labelledby="rates">
          <h2 id="rates" className="p-4! font-semibold">Kurs terakhir</h2>
          <table className="erp-table">
            <thead><tr><th>Mata uang</th><th className="text-right">Kurs</th><th>Tanggal</th><th>Riwayat</th></tr></thead>
            <tbody>
              {!currencies.length && <tr><td colSpan={4}>Belum ada mata uang asing.</td></tr>}
              {currencies.map(row => <tr key={row.code}>
                <td>{row.code} · {row.name}</td><td className="text-right tabular-nums">{row.rate === null ? '—' : amount(row.rate)}</td><td>{row.rate_date ?? '—'}</td>
                <td><button type="button" className="erp-btn erp-btn-sm" onClick={() => void showHistory(row.code)}>Lihat</button></td>
              </tr>)}
            </tbody>
          </table>
        </section>
      </div>

      {history && <div className="erp-modal-overlay">
        <section className="erp-modal" style={{ maxWidth: 480 }} role="dialog" aria-modal="true" aria-labelledby="rate-history">
          <div className="erp-modal-header"><h2 id="rate-history" className="erp-modal-title">Riwayat kurs {history.code}</h2></div>
          <div className="erp-modal-body"><table className="erp-table">
            <thead><tr><th>Tanggal</th><th className="text-right">Kurs</th></tr></thead>
            <tbody>{history.rates.map(row => <tr key={row.id}><td>{row.rate_date}</td><td className="text-right tabular-nums">{amount(row.rate)}</td></tr>)}</tbody>
          </table></div>
          <div className="erp-modal-footer"><button type="button" className="erp-btn" onClick={() => setHistory(null)}>Tutup</button></div>
        </section>
      </div>}
    </div>
  );
}

'use client';

import Link from 'next/link';
import { useSearchParams } from 'next/navigation';
import { Suspense, useCallback, useEffect, useState } from 'react';
import LoadingOverlay from '@/components/LoadingOverlay';
import { Select2 } from '@/components/Select2';
import { api as finance } from '@/lib/accountingApi';
import { api, apiErrorMessage } from '@/lib/api';
import { exportGenericTableToExcel, exportGenericTableToWord } from '@/lib/reportExportHelper';

const money = new Intl.NumberFormat('id-ID', { minimumFractionDigits: 2, maximumFractionDigits: 2 });
const PAGE_SIZE = 100;

interface Account { id: string; account_code: string; account_name: string; is_header: boolean }
interface LedgerLine {
  id: string; voucher_number: string; voucher_date: string; description: string | null;
  debit: string; credit: string; balance: string;
}
interface Ledger {
  account_code: string; account_name: string; start_date: string; end_date: string;
  opening_balance: string; total_debit: string; total_credit: string; closing_balance: string;
  total_lines: number; page: number; lines: LedgerLine[];
}

export default function GeneralLedgerPage() {
  return <Suspense fallback={<LoadingOverlay loading text="Memuat buku besar…" />}><GeneralLedger /></Suspense>;
}

function GeneralLedger() {
  const params = useSearchParams();
  const today = new Intl.DateTimeFormat('en-CA', { timeZone: 'Asia/Jakarta' }).format(new Date());
  const [accounts, setAccounts] = useState<Account[]>([]);
  const [filter, setFilter] = useState({
    account: params.get('account') ?? '',
    start: params.get('start') || `${today.slice(0, 4)}-01-01`,
    end: params.get('end') || today,
  });
  const [applied, setApplied] = useState(filter);
  const [ledger, setLedger] = useState<Ledger | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const fetchLedger = useCallback((request: typeof filter, page: number, size: number) => api.get<Ledger>(
    `/finance/reports/general-ledger?${new URLSearchParams({
      account_id: request.account, start_date: request.start, end_date: request.end, page: String(page), page_size: String(size),
    })}`,
  ), []);

  const load = useCallback(async (request: typeof filter, page = 1) => {
    if (!request.account) return;
    setLoading(true);
    setError('');
    setApplied(request);
    try {
      setLedger(await fetchLedger(request, page, PAGE_SIZE));
    } catch (err) {
      setLedger(null);
      setError(apiErrorMessage(err, 'Buku besar gagal dimuat.'));
    } finally {
      setLoading(false);
    }
  }, [fetchLedger]);

  useEffect(() => {
    const requested = params.get('account');
    void (async () => {
      try {
        setAccounts((await finance.listAccounts()).filter((account: Account) => !account.is_header));
      } catch (err) {
        setError(apiErrorMessage(err, 'Daftar akun gagal dimuat.'));
      }
      if (requested) {
        await load({ account: requested, start: params.get('start') || `${today.slice(0, 4)}-01-01`, end: params.get('end') || today });
      } else {
        setLoading(false);
      }
    })();
  }, [load, params, today]);

  const period = ledger ? `${ledger.start_date} s.d. ${ledger.end_date}` : '';

  async function exportTable(write: typeof exportGenericTableToExcel | typeof exportGenericTableToWord) {
    if (!ledger) return;
    setLoading(true);
    setError('');
    try {
      const lines: LedgerLine[] = [];
      for (let page = 1; lines.length < ledger.total_lines; page += 1) {
        const part = await fetchLedger(applied, page, 5000);
        if (!part.lines.length) break;
        lines.push(...part.lines);
      }
      write({
        filename: `Buku_Besar_${ledger.account_code}_${ledger.start_date}_${ledger.end_date}`,
        title: `BUKU BESAR ${ledger.account_code} ${ledger.account_name}`,
        subtitle: period,
        headers: ['Tanggal', 'No. Bukti', 'Keterangan', 'Debit (Rp)', 'Kredit (Rp)', 'Saldo (Rp)'],
        rows: [
          [ledger.start_date, '', 'Saldo awal', '', '', Number(ledger.opening_balance)],
          ...lines.map(line => [line.voucher_date, line.voucher_number, line.description ?? '', Number(line.debit), Number(line.credit), Number(line.balance)]),
        ],
        totals: ['', '', 'Saldo akhir', Number(ledger.total_debit), Number(ledger.total_credit), Number(ledger.closing_balance)],
      });
    } catch (err) {
      setError(apiErrorMessage(err, 'Buku besar gagal diekspor.'));
    } finally {
      setLoading(false);
    }
  }

  const pageCount = ledger ? Math.max(1, Math.ceil(ledger.total_lines / PAGE_SIZE)) : 1;

  return (
    <div className="erp-page">
      <LoadingOverlay loading={loading} text="Memuat buku besar…" />
      <header className="erp-topbar">
        <div>
          <Link href="/finance/reports" className="erp-topbar-sub">Laporan Keuangan</Link>
          <h1 className="erp-topbar-title">Buku Besar</h1>
        </div>
        {ledger && <div className="flex gap-2">
          <button className="erp-btn" disabled={loading} onClick={() => void exportTable(exportGenericTableToExcel)}>Excel</button>
          <button className="erp-btn" disabled={loading} onClick={() => void exportTable(exportGenericTableToWord)}>Word</button>
        </div>}
      </header>
      <div className="erp-scroll space-y-4">
        <form className="erp-form-row items-end" onSubmit={event => { event.preventDefault(); void load(filter); }}>
          <div className="erp-field"><span className="erp-label">Akun</span><Select2
            value={filter.account} onChange={account => setFilter({ ...filter, account })} placeholder="Pilih akun"
            options={accounts.map(account => ({ value: account.id, label: `${account.account_code} · ${account.account_name}` }))}
          /></div>
          <label className="erp-field"><span className="erp-label">Tanggal awal</span><input className="erp-input" type="date" required value={filter.start} onChange={e => setFilter({ ...filter, start: e.target.value })} /></label>
          <label className="erp-field"><span className="erp-label">Tanggal akhir</span><input className="erp-input" type="date" required value={filter.end} onChange={e => setFilter({ ...filter, end: e.target.value })} /></label>
          <button className="erp-btn erp-btn-primary justify-self-start" disabled={loading || !filter.account}>Terapkan</button>
        </form>
        {error && <p role="alert" className="erp-card p-4">{error}</p>}
        {!ledger && !error && !loading && <p className="erp-hint">Pilih akun untuk melihat mutasinya.</p>}
        {ledger && <section className="erp-card">
          <div style={{ padding: 16 }}><h2 className="erp-topbar-title">{ledger.account_code} · {ledger.account_name}</h2><p className="erp-topbar-sub">{period}</p></div>
          <div className="erp-finance-grid">
          <div className="erp-grid-scroll" role="region" aria-label="Tabel buku besar" tabIndex={0}>
            <table className="erp-table">
              <thead><tr><th>Tanggal</th><th>No. bukti</th><th>Keterangan</th><th className="text-right">Debit</th><th className="text-right">Kredit</th><th className="text-right">Saldo</th></tr></thead>
              <tbody>
                {ledger.page === 1 && <tr><td>{ledger.start_date}</td><td /><td className="font-semibold">Saldo awal</td><td /><td /><td className="text-right tabular-nums">{money.format(Number(ledger.opening_balance))}</td></tr>}
                {ledger.lines.map(line => <tr key={line.id}>
                  <td className="whitespace-nowrap">{line.voucher_date}</td><td>{line.voucher_number}</td><td>{line.description}</td>
                  <td className="text-right tabular-nums">{Number(line.debit) ? money.format(Number(line.debit)) : ''}</td>
                  <td className="text-right tabular-nums">{Number(line.credit) ? money.format(Number(line.credit)) : ''}</td>
                  <td className="text-right tabular-nums">{money.format(Number(line.balance))}</td>
                </tr>)}
              </tbody>
              <tfoot><tr className="font-semibold"><td colSpan={3}>Saldo akhir</td>
                <td className="text-right tabular-nums">{money.format(Number(ledger.total_debit))}</td>
                <td className="text-right tabular-nums">{money.format(Number(ledger.total_credit))}</td>
                <td className="text-right tabular-nums">{money.format(Number(ledger.closing_balance))}</td></tr></tfoot>
            </table>
          </div>
          <nav className="erp-card-footer erp-finance-grid-footer" style={{ position: 'static' }} aria-label="Navigasi buku besar">
            <span>{ledger.total_lines} mutasi</span>
            <div className="erp-finance-grid-controls">
              <button type="button" className="erp-btn" disabled={loading || ledger.page <= 1} onClick={() => void load(applied, ledger.page - 1)}>Sebelumnya</button>
              <span>{ledger.page} / {pageCount}</span>
              <button type="button" className="erp-btn" disabled={loading || ledger.page >= pageCount} onClick={() => void load(applied, ledger.page + 1)}>Berikutnya</button>
            </div>
          </nav>
          </div>
        </section>}
      </div>
    </div>
  );
}

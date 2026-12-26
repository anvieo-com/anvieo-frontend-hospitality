'use client';

import Link from 'next/link';
import { useCallback, useEffect, useState } from 'react';
import { usePerm } from '@/components/PermissionGate';
import { usePermission } from '@/components/PermissionProvider';
import LoadingOverlay from '@/components/LoadingOverlay';
import { api, apiErrorMessage } from '@/lib/api';

const setupUrl = '/settings/profile?tab=accounting';

const rupiah = new Intl.NumberFormat('id-ID', { style: 'currency', currency: 'IDR', minimumFractionDigits: 2 });

function dateInJakarta() {
  return new Intl.DateTimeFormat('en-CA', { timeZone: 'Asia/Jakarta' }).format(new Date());
}

interface IncomeSummary {
  total_revenue: string;
  net_income: string;
}

interface BalanceSummary {
  total_assets: string;
  total_liabilities: string;
}

const additionalTools = [
  ['/finance/analytics', 'Analitik Keuangan'],
  ['/finance/consolidation', 'Laporan Grup'],
  ['/finance/inventory', 'Persediaan Finance'],
  ['/finance/pos', 'POS Finance'],
  ['/finance/assets', 'Aset Tetap Finance'],
  ['/finance/payroll', 'Payroll Finance'],
  ['/finance/manufacturing', 'Perakitan & BOM'],
] as const;

export default function FinanceDashboardPage() {
  const { canRead: canReadReports } = usePerm('/finance/reports');
  const { canRead: canReadJournals } = usePerm('/finance/journals');
  const { canRead: canReadSetup } = usePerm('/settings/profile');
  const { canRead: canReadAudit } = usePerm('/hotel/night-audit');
  const { hasPermission } = usePermission();
  const tools = additionalTools.filter(([path]) => hasPermission(path, 'read'));
  const today = dateInJakarta();
  const [startDate, setStartDate] = useState(today.slice(0, 7) + '-01');
  const [endDate, setEndDate] = useState(today);
  const [loading, setLoading] = useState(false);
  const [setupState, setSetupState] = useState<'pending' | 'opening_balance_pending' | 'active' | 'existing'>();
  const [error, setError] = useState('');
  const [summary, setSummary] = useState<{ income: IncomeSummary; balance: BalanceSummary; start: string; end: string } | null>(null);

  useEffect(() => {
    if (!canReadSetup) return;
    const controller = new AbortController();
    api.get<{ setup_state: typeof setupState }>('/finance/companies/onboarding-status', { signal: controller.signal })
      .then(data => { if (!controller.signal.aborted) setSetupState(data.setup_state); })
      .catch(() => { if (!controller.signal.aborted) setSetupState(undefined); });
    return () => controller.abort();
  }, [canReadSetup]);

  const fetchData = useCallback(async (start: string, end: string) => {
    setSummary(null);
    if (!start || !end || start > end) {
      setError('Isi rentang tanggal yang valid.');
      return;
    }
    setLoading(true);
    setError('');
    try {
      const [income, balance] = await Promise.all([
        api.get<IncomeSummary>('/finance/reports/income-statement?' + new URLSearchParams({ start_date: start, end_date: end })),
        api.get<BalanceSummary>('/finance/reports/balance-sheet?' + new URLSearchParams({ as_of_date: end })),
      ]);
      setSummary({ income, balance, start, end });
    } catch (err) {
      setError(apiErrorMessage(err, 'Ringkasan akuntansi gagal dimuat.'));
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    if (canReadReports) void fetchData(today.slice(0, 7) + '-01', today);
  }, [canReadReports, fetchData, today]);

  return (
    <div className="erp-page">
      <LoadingOverlay loading={loading} text="Memuat ringkasan akuntansi…" />
      <header className="erp-topbar">
        <div>
          <h1 className="erp-topbar-title">Akuntansi</h1>
          <p className="erp-topbar-sub">Ringkasan dari jurnal yang sudah dibukukan</p>
        </div>
        <nav className="flex flex-wrap gap-2" aria-label="Menu Akuntansi">
          {canReadJournals && <Link href="/finance/journals" className="erp-btn">Jurnal Umum</Link>}
          {canReadReports && <Link href="/finance/reports" className="erp-btn">Laporan Keuangan</Link>}
          {canReadSetup && <Link href={setupUrl} className="erp-btn">Pengaturan Akuntansi</Link>}
          {canReadAudit && <Link href="/hotel/night-audit" className="erp-btn">Night Audit</Link>}
        </nav>
      </header>
      <div className="erp-scroll space-y-4">
        {canReadSetup && (setupState === 'pending' || setupState === 'opening_balance_pending') && (
          <section className="erp-card mb-4! flex flex-wrap items-center justify-between gap-3 p-4!">
            <div>
              <h2 className="font-semibold">{setupState === 'pending' ? 'Pembukuan perlu diaktifkan' : 'Pembukuan menunggu saldo awal'}</h2>
              <p className="erp-topbar-sub mt-1!">{setupState === 'pending'
                ? 'Selesaikan pengaturan Akuntansi sebelum membukukan jurnal pertama.'
                : 'Impor saldo awal pada tanggal mulai agar jurnal transaksi dapat dibukukan.'}</p>
            </div>
            <Link href={setupUrl} className="erp-btn erp-btn-primary">Lanjutkan persiapan</Link>
          </section>
        )}
        {canReadReports ? (
          <>
            <form className="erp-form-row items-end" onSubmit={(event) => {
              event.preventDefault();
              void fetchData(startDate, endDate);
            }}>
              <label className="erp-field">
                <span className="erp-label">Tanggal awal</span>
                <input className="erp-input" type="date" value={startDate} onChange={(event) => setStartDate(event.target.value)} required />
              </label>
              <label className="erp-field">
                <span className="erp-label">Tanggal akhir</span>
                <input className="erp-input" type="date" value={endDate} onChange={(event) => setEndDate(event.target.value)} required />
              </label>
              <button className="erp-btn erp-btn-primary justify-self-start" disabled={loading}>Terapkan</button>
            </form>
            {error && <p className="erp-card p-4" role="alert">{error}</p>}
            {summary && (
              <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4" style={{ marginTop: 16 }}>
                {[
                  ['Pendapatan', summary.income.total_revenue, `${summary.start} s.d. ${summary.end}`],
                  ['Laba / Rugi Bersih', summary.income.net_income, `${summary.start} s.d. ${summary.end}`],
                  ['Total Aset', summary.balance.total_assets, `Per ${summary.end}`],
                  ['Total Kewajiban', summary.balance.total_liabilities, `Per ${summary.end}`],
                ].map(([label, value, period]) => (
                  <section key={label} className="erp-card" style={{ padding: 16 }}>
                    <h2 className="erp-label">{label}</h2>
                    <p className="mt-2 text-lg font-semibold tabular-nums">{rupiah.format(Number(value))}</p>
                    <p className="erp-topbar-sub mt-1">{period}</p>
                  </section>
                ))}
              </div>
            )}
          </>
        ) : <p>Ringkasan keuangan memerlukan akses Laporan Keuangan.</p>}
        {tools.length > 0 && <details className="erp-card" style={{ marginTop: 16, padding: 12 }}>
          <summary className="cursor-pointer font-semibold">Fitur Lanjutan</summary>
          <nav className="flex flex-wrap gap-2 mt-2" aria-label="Fitur lanjutan Akuntansi">
            {tools.map(([path, label]) => <Link key={path} href={path} className="erp-btn">{label}</Link>)}
          </nav>
        </details>}
      </div>
    </div>
  );
}

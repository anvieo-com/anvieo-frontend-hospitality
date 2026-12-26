'use client';

import Link from 'next/link';
import { useCallback, useEffect, useState } from 'react';
import LoadingOverlay from '@/components/LoadingOverlay';
import { api, apiErrorMessage } from '@/lib/api';
import { exportElementToPdf, exportGenericTableToExcel, exportGenericTableToWord } from '@/lib/reportExportHelper';

const money = new Intl.NumberFormat('id-ID', { style: 'currency', currency: 'IDR', minimumFractionDigits: 2 });

interface CashLine { account_code: string; account_name: string; amount: string }

interface CashReport {
  operating_inflows: CashLine[];
  operating_outflows: CashLine[];
  total_operating_cash: string;
  investing_activities: CashLine[];
  total_investing_cash: string;
  financing_activities: CashLine[];
  total_financing_cash: string;
  start_date: string;
  end_date: string;
  beginning_cash_balance: string;
  cash_inflows: string;
  cash_outflows: string;
  net_cash_change: string;
  ending_cash_balance: string;
}

export default function CashFlowPage() {
  const today = new Intl.DateTimeFormat('en-CA', { timeZone: 'Asia/Jakarta' }).format(new Date());
  const yearStart = today.slice(0, 4) + '-01-01';
  const [startDate, setStartDate] = useState(yearStart);
  const [endDate, setEndDate] = useState(today);
  const [report, setReport] = useState<CashReport | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const fetchData = useCallback(async (start: string, end: string) => {
    setReport(null);
    setError('');
    setLoading(true);
    try {
      const params = new URLSearchParams({ start_date: start, end_date: end });
      setReport(await api.get<CashReport>(`/finance/reports/cash-flow?${params}`));
    } catch (err) {
      setError(apiErrorMessage(err, 'Arus kas gagal dimuat.'));
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => { void fetchData(yearStart, today); }, [fetchData, yearStart, today]);

  const activities = report ? [
    { title: 'Aktivitas operasi', lines: [...report.operating_inflows, ...report.operating_outflows], total: report.total_operating_cash },
    { title: 'Aktivitas investasi', lines: report.investing_activities, total: report.total_investing_cash },
    { title: 'Aktivitas pendanaan', lines: report.financing_activities, total: report.total_financing_cash },
  ] : [];
  const rows: [string, number, boolean][] = report ? [
    ['Saldo kas awal', Number(report.beginning_cash_balance), true],
    ...activities.flatMap(({ title, lines, total }): [string, number, boolean][] => [
      ...lines.map((line): [string, number, boolean] => [`${line.account_code} · ${line.account_name}`, Number(line.amount), false]),
      [`Kas bersih dari ${title.toLowerCase()}`, Number(total), true],
    ]),
    ['Perubahan bersih kas', Number(report.net_cash_change), true],
    ['Saldo kas akhir', Number(report.ending_cash_balance), true],
  ] : [];
  const period = report ? `${report.start_date} s.d. ${report.end_date}` : '';
  const filename = report ? `Arus_Kas_${report.start_date}_${report.end_date}` : 'Arus_Kas';
  const exportOptions = { filename, title: 'LAPORAN ARUS KAS', subtitle: period, headers: ['Keterangan', 'Jumlah (Rp)'], rows: rows.map(([label, amount]) => [label, amount]) };

  return (
    <div className="erp-page">
      <LoadingOverlay loading={loading} text="Memuat arus kas…" />
      <header className="erp-topbar">
        <div>
          <Link href="/finance/reports" className="erp-topbar-sub">Laporan Keuangan</Link>
          <h1 className="erp-topbar-title">Arus Kas</h1>
        </div>
        {report && (
          <div className="flex gap-2">
            <button className="erp-btn" onClick={() => exportGenericTableToExcel(exportOptions)}>Excel</button>
            <button className="erp-btn" onClick={() => exportGenericTableToWord(exportOptions)}>Word</button>
            <button className="erp-btn" onClick={() => {
              const element = document.getElementById('cash-report');
              if (element) void exportElementToPdf(element, filename, 'portrait');
            }}>PDF</button>
          </div>
        )}
      </header>
      <div className="erp-scroll space-y-4">
        <form className="erp-form-row items-end" onSubmit={(event) => { event.preventDefault(); void fetchData(startDate, endDate); }}>
          <label className="erp-field"><span className="erp-label">Tanggal awal</span><input className="erp-input" type="date" value={startDate} onChange={(e) => setStartDate(e.target.value)} required /></label>
          <label className="erp-field"><span className="erp-label">Tanggal akhir</span><input className="erp-input" type="date" value={endDate} onChange={(e) => setEndDate(e.target.value)} required /></label>
          <button className="erp-btn erp-btn-primary justify-self-start" disabled={loading}>Terapkan</button>
        </form>
        <p className="erp-topbar-sub">Dihitung dari jurnal yang menyentuh kas dan bank, dirinci menurut akun lawannya. Transfer antar rekening tidak dihitung.{report && ` Total kas masuk ${money.format(Number(report.cash_inflows))}, kas keluar ${money.format(Number(report.cash_outflows))}.`}</p>
        {error && <p role="alert" className="erp-card p-4">{error}</p>}
        {report && (
          <section id="cash-report" className="erp-card">
            <div style={{ padding: 16 }}><h2 className="erp-topbar-title">Arus Kas</h2><p className="erp-topbar-sub">{period}</p></div>
            <div className="erp-grid-scroll" role="region" aria-label="Tabel arus kas" tabIndex={0}>
              <table className="erp-table">
                <thead><tr><th scope="col">Keterangan</th><th scope="col" className="text-right">Jumlah</th></tr></thead>
                <tbody>{rows.map(([label, amount, total], index) => (
                  <tr key={index} className={total ? 'font-semibold' : undefined}><th scope="row" className={total ? undefined : 'pl-8 font-normal'}>{label}</th><td className="text-right tabular-nums">{money.format(amount)}</td></tr>
                ))}</tbody>
              </table>
            </div>
          </section>
        )}
      </div>
    </div>
  );
}

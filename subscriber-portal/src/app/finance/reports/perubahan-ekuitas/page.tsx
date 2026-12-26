'use client';

import Link from 'next/link';
import { useCallback, useEffect, useState } from 'react';
import LoadingOverlay from '@/components/LoadingOverlay';
import { api, apiErrorMessage } from '@/lib/api';
import { exportElementToPdf, exportGenericTableToExcel, exportGenericTableToWord } from '@/lib/reportExportHelper';

const money = new Intl.NumberFormat('id-ID', { minimumFractionDigits: 2, maximumFractionDigits: 2 });

interface EquityItem {
  account_code: string; account_name: string; beginning_balance: string;
  additions: string; closing_transfer: string; ending_balance: string;
}
interface EquityReport {
  start_date: string; as_of_date: string; items: EquityItem[];
  total_beginning_equity: string; total_ending_equity: string;
}

export default function EquityStatementPage() {
  const today = new Intl.DateTimeFormat('en-CA', { timeZone: 'Asia/Jakarta' }).format(new Date());
  const yearStart = `${today.slice(0, 4)}-01-01`;
  const [startDate, setStartDate] = useState(yearStart);
  const [endDate, setEndDate] = useState(today);
  const [report, setReport] = useState<EquityReport | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const fetchData = useCallback(async (start: string, end: string) => {
    setReport(null);
    setError('');
    setLoading(true);
    try {
      setReport(await api.get<EquityReport>(`/finance/reports/equity-statement?${new URLSearchParams({ start_date: start, as_of_date: end })}`));
    } catch (err) {
      setError(apiErrorMessage(err, 'Laporan perubahan ekuitas gagal dimuat.'));
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => { void fetchData(yearStart, today); }, [fetchData, yearStart, today]);

  const sum = (key: 'additions' | 'closing_transfer') => (report?.items ?? []).reduce((total, item) => total + Number(item[key]), 0);
  const period = report ? `${report.start_date} s.d. ${report.as_of_date}` : '';
  const filename = `Perubahan_Ekuitas_${report?.start_date}_${report?.as_of_date}`;
  const headers = ['Akun', 'Saldo awal', 'Perubahan', 'Pindah buku', 'Saldo akhir'];
  const totals = report ? ['Total ekuitas', Number(report.total_beginning_equity), sum('additions'), sum('closing_transfer'), Number(report.total_ending_equity)] : [];
  const exportOptions = {
    filename, title: 'LAPORAN PERUBAHAN EKUITAS', subtitle: period, headers, totals,
    rows: (report?.items ?? []).map(item => [
      item.account_name, Number(item.beginning_balance), Number(item.additions), Number(item.closing_transfer), Number(item.ending_balance),
    ]),
  };

  return (
    <div className="erp-page">
      <LoadingOverlay loading={loading} text="Memuat perubahan ekuitas…" />
      <header className="erp-topbar">
        <div>
          <Link href="/finance/reports" className="erp-topbar-sub">Laporan Keuangan</Link>
          <h1 className="erp-topbar-title">Perubahan Ekuitas</h1>
        </div>
        {report && <div className="flex gap-2">
          <button className="erp-btn" onClick={() => exportGenericTableToExcel(exportOptions)}>Excel</button>
          <button className="erp-btn" onClick={() => exportGenericTableToWord(exportOptions)}>Word</button>
          <button className="erp-btn" onClick={() => {
            const element = document.getElementById('equity-report');
            if (element) void exportElementToPdf(element, filename, 'portrait');
          }}>PDF</button>
        </div>}
      </header>
      <div className="erp-scroll space-y-4">
        <form className="erp-form-row items-end" onSubmit={event => { event.preventDefault(); void fetchData(startDate, endDate); }}>
          <label className="erp-field"><span className="erp-label">Tanggal awal</span><input className="erp-input" type="date" required value={startDate} onChange={e => setStartDate(e.target.value)} /></label>
          <label className="erp-field"><span className="erp-label">Tanggal akhir</span><input className="erp-input" type="date" required value={endDate} onChange={e => setEndDate(e.target.value)} /></label>
          <button className="erp-btn erp-btn-primary justify-self-start" disabled={loading}>Terapkan</button>
        </form>
        <p className="erp-topbar-sub">Kolom Pindah buku memuat jurnal tutup tahun yang memindahkan laba ke Laba Ditahan. Total akhirnya sama dengan ekuitas di Neraca.</p>
        {error && <p role="alert" className="erp-card p-4">{error}</p>}
        {report && <section id="equity-report" className="erp-card">
          <div style={{ padding: 16 }}><h2 className="erp-topbar-title">Perubahan Ekuitas</h2><p className="erp-topbar-sub">{period}</p></div>
          <div className="erp-grid-scroll" role="region" aria-label="Tabel perubahan ekuitas" tabIndex={0}>
            <table className="erp-table">
              <thead><tr>{headers.map((header, index) => <th key={header} className={index ? 'text-right' : undefined}>{header}</th>)}</tr></thead>
              <tbody>
                {!report.items.length && <tr><td colSpan={5}>Belum ada saldo ekuitas pada rentang ini.</td></tr>}
                {report.items.map(item => <tr key={item.account_code}>
                  <th scope="row">{item.account_name}</th>
                  {[item.beginning_balance, item.additions, item.closing_transfer, item.ending_balance].map((value, index) => (
                    <td key={index} className="text-right tabular-nums">{money.format(Number(value))}</td>
                  ))}
                </tr>)}
              </tbody>
              <tfoot><tr className="font-semibold">{totals.map((value, index) => (
                <td key={index} className={index ? 'text-right tabular-nums' : undefined}>{typeof value === 'number' ? money.format(value) : value}</td>
              ))}</tr></tfoot>
            </table>
          </div>
        </section>}
      </div>
    </div>
  );
}

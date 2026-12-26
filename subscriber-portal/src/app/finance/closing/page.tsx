'use client';

import Link from 'next/link';
import { useCallback, useEffect, useState } from 'react';
import LoadingOverlay from '@/components/LoadingOverlay';
import { usePerm } from '@/components/PermissionGate';
import { api } from '@/lib/accountingApi';
import { apiErrorMessage } from '@/lib/api';
import FinanceGrid from '../FinanceGrid';

interface Period {
  id: string;
  fiscal_year_id: string;
  period_name: string;
  start_date: string;
  end_date: string;
  is_locked: boolean;
}

interface FiscalYear {
  id: string;
  year_name: string;
}

export default function ClosingPage() {
  const monthly = usePerm('/finance/closing/bulanan');
  const yearly = usePerm('/finance/closing/tahunan');
  const [periods, setPeriods] = useState<Period[]>([]);
  const [years, setYears] = useState<FiscalYear[]>([]);
  const [year, setYear] = useState('');
  const [status, setStatus] = useState('');
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const load = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const [periodList, yearList] = await Promise.all([api.listPeriods(), api.listFiscalYears()]);
      setPeriods(periodList);
      setYears(yearList);
    } catch (err) {
      setError(apiErrorMessage(err, 'Periode fiskal gagal dimuat.'));
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => { void load(); }, [load]);

  const filtered = periods.filter(period =>
    (!year || period.fiscal_year_id === year) &&
    (!status || period.is_locked === (status === 'locked'))
  );

  return (
    <div className="erp-page">
      <LoadingOverlay loading={loading} text="Memuat periode fiskal…" />
      <header className="erp-topbar">
        <h1 className="erp-topbar-title">Tutup Buku</h1>
        <div className="flex flex-wrap gap-2">
          <button type="button" className="erp-btn" disabled={loading} onClick={() => void load()}>Muat ulang</button>
          {monthly.canRead && <Link className="erp-btn" href="/finance/closing/bulanan">Tutup buku bulanan</Link>}
          {yearly.canRead && <Link className="erp-btn" href="/finance/closing/tahunan">Tutup buku tahunan</Link>}
        </div>
      </header>
      <div className="erp-scroll">
        <div className="erp-form-row mb-4">
          <label className="erp-field"><span className="erp-label">Tahun fiskal</span>
            <select className="erp-select" value={year} onChange={e => setYear(e.target.value)}>
              <option value="">Semua tahun</option>
              {years.map(item => <option key={item.id} value={item.id}>{item.year_name}</option>)}
            </select>
          </label>
          <label className="erp-field"><span className="erp-label">Status periode</span>
            <select className="erp-select" value={status} onChange={e => setStatus(e.target.value)}>
              <option value="">Semua status</option><option value="open">Terbuka</option><option value="locked">Terkunci</option>
            </select>
          </label>
        </div>
        {error && <p className="erp-hint" role="alert">{error}</p>}
        <div className="erp-card">
          <FinanceGrid rows={filtered} label="Periode fiskal" filterKey={`${year}-${status}`}>
            {rows => <table className="erp-table">
              <thead><tr><th>Periode</th><th>Tanggal Awal</th><th>Tanggal Akhir</th><th>Status</th></tr></thead>
              <tbody>
                {!rows.length && <tr><td colSpan={4}>{error ? 'Data periode belum tersedia.' : 'Tidak ada periode yang sesuai.'}</td></tr>}
                {rows.map(period => <tr key={period.id}>
                  <td>{period.period_name}</td><td>{period.start_date}</td><td>{period.end_date}</td>
                  <td><span className={`chip ${period.is_locked ? 'chip-warning' : 'chip-success'}`}>{period.is_locked ? 'Terkunci' : 'Terbuka'}</span></td>
                </tr>)}
              </tbody>
            </table>}
          </FinanceGrid>
        </div>
      </div>
    </div>
  );
}

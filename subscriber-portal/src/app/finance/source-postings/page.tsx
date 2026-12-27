'use client';

import { useCallback, useEffect, useState } from 'react';
import { api, type SourcePosting, type SourcePostings, type StockReconciliationRow } from '@/lib/accountingApi';
import { apiErrorMessage } from '@/lib/api';
import { fmtCurrency } from '@/lib/styles';
import { usePerm } from '@/components/PermissionGate';
import LoadingOverlay from '@/components/LoadingOverlay';
import FinanceGrid from '../FinanceGrid';
import { todayJakarta, useFinanceAction } from '../useFinanceAction';

const statuses = {
  pending: ['Tertunda', 'chip-warning'],
  posted: ['Terjurnal', 'chip-success'],
  void: ['Dibatalkan', ''],
} as const;

export default function SourcePostingsPage() {
  const page = usePerm('/finance/source-postings');
  const journals = usePerm('/finance/journals');
  const canPost = page.canCreate || page.canUpdate || journals.canCreate;
  const [data, setData] = useState<SourcePostings | null>(null);
  const [stock, setStock] = useState<StockReconciliationRow[]>([]);
  const [filter, setFilter] = useState({ status: 'pending', start_date: '', end_date: '' });
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState('');
  const [retrying, setRetrying] = useState<SourcePosting | null>(null);
  const [retryDate, setRetryDate] = useState('');
  const [openingDate, setOpeningDate] = useState(todayJakarta);
  const { busy, error, notice, run } = useFinanceAction();

  const load = useCallback(async () => {
    setLoading(true);
    setLoadError('');
    try {
      const [postings, reconciliation] = await Promise.all([api.listSourcePostings(filter), api.getStockReconciliation()]);
      setData(postings);
      setStock(reconciliation);
    } catch (err) {
      setLoadError(apiErrorMessage(err, 'Jurnal operasional gagal dimuat.'));
    } finally {
      setLoading(false);
    }
  }, [filter]);

  useEffect(() => { void load(); }, [load]);

  async function retry(id?: string, date?: string) {
    const done = await run(async () => {
      const result = await api.retrySourcePostings(id, date);
      if (id && result.failed.length) throw new Error(result.failed[0].error);
      return result.failed.length
        ? `${result.posted} transaksi terjurnal, ${result.failed.length} masih tertunda. Alasannya tercantum di tabel.`
        : `${result.posted} transaksi terjurnal.`;
    }, 'Jurnal gagal diproses ulang.');
    if (done) {
      setRetrying(null);
      await load();
    }
  }

  async function postOpening() {
    const done = await run(async () => {
      await api.postStockOpening(openingDate);
      return 'Saldo awal persediaan tercatat.';
    }, 'Saldo awal persediaan gagal dicatat.');
    if (done) await load();
  }

  const rows = data?.items ?? [];
  const pendingCount = (data?.summary ?? []).filter(row => row.status === 'pending').reduce((sum, row) => sum + row.count, 0);
  const stockDiffers = stock.some(row => Math.abs(row.difference) >= 1);

  return (
    <div className="erp-page">
      <LoadingOverlay loading={loading} text="Memuat jurnal operasional…" />
      <header className="erp-topbar">
        <div>
          <h1 className="erp-topbar-title">Jurnal Operasional</h1>
          <p className="erp-topbar-sub">Jurnal otomatis dari minimarket, gudang, restoran, banquet, spa, laundry, minibar, dan rental.</p>
        </div>
        <div className="flex flex-wrap gap-2">
          <button type="button" className="erp-btn" disabled={loading} onClick={() => void load()}>Muat ulang</button>
          {canPost && pendingCount > 0 && <button type="button" className="erp-btn erp-btn-primary" disabled={busy} onClick={() => void retry()}>
            {busy ? 'Memproses…' : `Proses ${pendingCount} yang tertunda`}
          </button>}
        </div>
      </header>
      <div className="erp-scroll flex flex-col gap-4">
        {(loadError || error) && <p role="alert">{loadError || error}</p>}
        {notice && <p role="status">{notice}</p>}

        <div className="erp-form-row">
          <label className="erp-field"><span className="erp-label">Status</span>
            <select className="erp-select" value={filter.status} onChange={e => setFilter({ ...filter, status: e.target.value })}>
              <option value="">Semua</option>
              {Object.entries(statuses).map(([value, [label]]) => <option key={value} value={value}>{label}</option>)}
            </select>
          </label>
          <label className="erp-field"><span className="erp-label">Dari tanggal</span><input type="date" className="erp-input" value={filter.start_date} onChange={e => setFilter({ ...filter, start_date: e.target.value })} /></label>
          <label className="erp-field"><span className="erp-label">Sampai tanggal</span><input type="date" className="erp-input" value={filter.end_date} onChange={e => setFilter({ ...filter, end_date: e.target.value })} /></label>
        </div>

        <div className="erp-card">
          <FinanceGrid rows={rows} label="Jurnal operasional" filterKey={JSON.stringify(filter)}>
            {pageRows => <table className="erp-table">
              <thead><tr><th>Tanggal</th><th>Sumber</th><th>Nomor</th><th>Keterangan</th><th className="text-right">Nilai</th><th>Status</th><th>Jurnal</th></tr></thead>
              <tbody>
                {!pageRows.length && <tr><td colSpan={7}>{filter.status === 'pending' ? 'Tidak ada jurnal yang tertunda.' : 'Belum ada transaksi pada pilihan ini.'}</td></tr>}
                {pageRows.map(row => {
                  const [label, tone] = statuses[row.status];
                  return <tr key={row.id}>
                    <td className="whitespace-nowrap">{row.source_date}</td><td>{row.label}</td><td>{row.source_number}</td>
                    <td>{row.memo}{row.partner_name && <span className="erp-hint block">{row.partner_name}</span>}{row.status === 'pending' && row.error && <span className="erp-hint block">{row.error}</span>}</td>
                    <td className="text-right tabular-nums whitespace-nowrap">{fmtCurrency(row.amount)}</td>
                    <td><span className={`chip ${tone}`}>{label}</span></td>
                    <td>{row.voucher_number ?? (canPost && row.status === 'pending'
                      ? <button type="button" className="erp-btn erp-btn-sm" onClick={() => { setRetryDate(''); setRetrying(row); }}>Proses ulang</button> : '—')}</td>
                  </tr>;
                })}
              </tbody>
            </table>}
          </FinanceGrid>
        </div>

        <section className="erp-card" aria-labelledby="stock-reconciliation">
          <div className="p-4!">
            <h2 id="stock-reconciliation" className="font-semibold">Nilai stok dan saldo akunnya</h2>
            <p className="erp-topbar-sub">Selisih berarti ada stok atau jurnal yang berubah di luar transaksi gudang.</p>
          </div>
          <div className="erp-grid-scroll">
            <table className="erp-table">
              <thead><tr><th>Stok</th><th>Akun</th><th className="text-right">Nilai stok</th><th className="text-right">Saldo akun</th><th className="text-right">Jurnal tertunda</th><th className="text-right">Selisih</th></tr></thead>
              <tbody>{stock.map(row => <tr key={row.key}>
                <td>{row.label}</td><td>{row.account_code} · {row.account_name}</td>
                {[row.stock_value, row.ledger_value, row.pending_value, row.difference].map((value, index) => <td key={index} className="text-right tabular-nums whitespace-nowrap">{fmtCurrency(value)}</td>)}
              </tr>)}</tbody>
            </table>
          </div>
          {canPost && stockDiffers && <div className="erp-form-row items-end p-4!">
            <label className="erp-field"><span className="erp-label">Tanggal saldo awal</span><input type="date" className="erp-input" value={openingDate} onChange={e => setOpeningDate(e.target.value)} /></label>
            <button type="button" className="erp-btn" disabled={busy || !openingDate} onClick={() => void postOpening()}>Catat selisih sebagai saldo awal</button>
            <p className="erp-hint">Hanya sekali, untuk stok yang sudah ada sebelum jurnal otomatis dipakai.</p>
          </div>}
        </section>
      </div>

      {retrying && <div className="erp-modal-overlay">
        <section className="erp-modal" style={{ maxWidth: 520 }} role="dialog" aria-modal="true" aria-labelledby="retry-title">
          <div className="erp-modal-header"><h2 id="retry-title" className="erp-modal-title">Proses ulang {retrying.source_number}</h2></div>
          <form onSubmit={event => { event.preventDefault(); void retry(retrying.id, retryDate); }}>
            <div className="erp-modal-body flex flex-col gap-3">
              {retrying.error && <p>{retrying.error}</p>}
              <label className="erp-field"><span className="erp-label">Tanggal jurnal (kosong = {retrying.source_date})</span>
                <input type="date" className="erp-input" min={retrying.source_date} value={retryDate} onChange={e => setRetryDate(e.target.value)} /></label>
              <p className="erp-hint">Isi tanggal lain hanya bila periode asalnya sudah dikunci dan tidak akan dibuka lagi.</p>
              {error && <p role="alert">{error}</p>}
            </div>
            <div className="erp-modal-footer">
              <button type="button" className="erp-btn" disabled={busy} onClick={() => setRetrying(null)}>Batal</button>
              <button type="submit" className="erp-btn erp-btn-primary" disabled={busy}>{busy ? 'Memproses…' : 'Proses'}</button>
            </div>
          </form>
        </section>
      </div>}
    </div>
  );
}

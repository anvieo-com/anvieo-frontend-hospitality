'use client';

import { useCallback, useEffect, useState, type FormEvent, type ReactNode } from 'react';
import { RefreshCw, Search } from 'lucide-react';
import LoadingOverlay from '@/components/LoadingOverlay';
import { api, apiErrorMessage } from '@/lib/api';

interface PageResult<T> {
  data: T[];
  total: number;
  total_pages: number;
}

interface MonitoringTableProps<T> {
  endpoint: string;
  title: string;
  description: string;
  filterParam: string;
  filterLabel: string;
  filterOptions: Record<string, { label: string }>;
  columns: string[];
  /** refresh memuat ulang tanpa pindah halaman. */
  renderRow: (row: T, refresh: () => void) => ReactNode;
  empty: string;
  actions?: (state: { reload: () => void; loading: boolean; error: string }) => ReactNode;
}

export default function MonitoringTable<T>({
  endpoint, title, description, filterParam, filterLabel, filterOptions, columns, renderRow, empty, actions,
}: MonitoringTableProps<T>) {
  const [query, setQuery] = useState('');
  const [search, setSearch] = useState('');
  const [filter, setFilter] = useState('');
  const [page, setPage] = useState(1);
  const [revision, setRevision] = useState(0);
  const [result, setResult] = useState<PageResult<T>>();
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const load = useCallback(async (signal: AbortSignal) => {
    setLoading(true);
    setError('');
    const params = new URLSearchParams({ page: String(page), search, limit: '20' });
    if (filter) params.set(filterParam, filter);
    try {
      const response = await api.get<PageResult<T>>(`${endpoint}?${params}`, { signal });
      if (!signal.aborted) setResult(response);
    } catch (e) {
      if (signal.aborted) return;
      setResult(undefined);
      setError(apiErrorMessage(e, 'Gagal memuat data.'));
    } finally {
      if (!signal.aborted) setLoading(false);
    }
  }, [endpoint, page, search, filterParam, filter]);

  useEffect(() => {
    const controller = new AbortController();
    void load(controller.signal);
    return () => controller.abort();
  }, [load, revision]);

  const refresh = () => setRevision(value => value + 1);
  const reload = () => {
    setPage(1);
    refresh();
  };

  const applySearch = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    setSearch(query.trim());
    setPage(1);
  };

  return (
    <div className="erp-page">
      <LoadingOverlay loading={loading} />
      <div className="erp-topbar">
        <div>
          <div className="erp-topbar-title">{title}</div>
          <div className="erp-topbar-sub">{description}</div>
        </div>
        <div style={{ display: 'flex', gap: 8 }}>
          <button className="erp-btn" type="button" disabled={loading} onClick={reload}>
            <RefreshCw size={14} /> Muat Ulang
          </button>
          {actions?.({ reload, loading, error })}
        </div>
      </div>
      <div className="erp-scroll">
        <form onSubmit={applySearch} style={{ display: 'flex', flexWrap: 'wrap', gap: 8, marginBottom: 16 }}>
          <input className="erp-input" aria-label="Cari nama atau NIK" placeholder="Cari nama atau NIK"
            maxLength={100} value={query} onChange={event => setQuery(event.target.value)} />
          <button className="erp-btn" type="submit"><Search size={14} /> Cari</button>
          <select className="erp-select" aria-label={filterLabel} value={filter} onChange={event => {
            setFilter(event.target.value);
            setPage(1);
          }}>
            <option value="">{filterLabel}</option>
            {Object.entries(filterOptions).map(([value, option]) => <option key={value} value={value}>{option.label}</option>)}
          </select>
        </form>
        <div className="erp-card" style={{ overflowX: 'auto' }}>
          <table className="erp-table erp-table-compact">
            <thead><tr>{columns.map(column => <th key={column} scope="col">{column}</th>)}</tr></thead>
            <tbody>
              {result?.data.map(row => renderRow(row, refresh))}
              {!loading && !result?.data.length && (
                <tr><td colSpan={columns.length} style={{ textAlign: 'center', padding: 32 }}>
                  {error ? <span role="alert">{error}</span> : search || filter ? 'Tidak ada hasil yang sesuai.' : empty}
                </td></tr>
              )}
            </tbody>
          </table>
          {result && (
            <div className="erp-card-footer">
              <span aria-live="polite">{result.total.toLocaleString('id-ID')} hasil</span>
              <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                <button className="erp-btn erp-btn-sm" type="button" disabled={page <= 1 || loading}
                  onClick={() => setPage(page - 1)}>Sebelumnya</button>
                <span>{page} / {Math.max(result.total_pages, 1)}</span>
                <button className="erp-btn erp-btn-sm" type="button" disabled={page >= result.total_pages || loading}
                  onClick={() => setPage(page + 1)}>Berikutnya</button>
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}

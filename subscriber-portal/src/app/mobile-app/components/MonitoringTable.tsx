'use client';

import { useCallback, useEffect, useState, type ReactNode } from 'react';
import { ChevronLeft, ChevronRight, RefreshCw } from 'lucide-react';
import { api, apiErrorMessage } from '@/lib/api';
import ListFrame, { EmptyRow, FilterSelect, SearchBox } from './ListFrame';

const PAGE_SIZE = 20;
const SEARCH_DELAY = 350;

interface PageResult<T> {
  data: T[];
  total: number;
  total_pages: number;
  /** Foto per NIK, bila endpoint-nya mengirim beberapa baris untuk karyawan yang sama. */
  photos?: Record<string, string>;
}

interface MonitoringTableProps<T> {
  endpoint: string;
  title: string;
  description: string;
  filter?: { param: string; label: string; options: Record<string, { label: string }> };
  searchPlaceholder?: string;
  columns: string[];
  /** Satuan di kaki daftar, misalnya "akun". */
  unit: string;
  /** refresh memuat ulang tanpa pindah halaman. */
  renderRow: (row: T, refresh: () => void, photos: Record<string, string>) => ReactNode;
  empty: string;
  toolbar?: ReactNode;
  actions?: (state: { reload: () => void; loading: boolean; error: string }) => ReactNode;
}

export default function MonitoringTable<T>({
  endpoint, title, description, filter, searchPlaceholder = 'Cari nama atau NIK', columns, unit, renderRow, empty, toolbar, actions,
}: MonitoringTableProps<T>) {
  const [query, setQuery] = useState('');
  const [search, setSearch] = useState('');
  const [selected, setSelected] = useState('');
  const [page, setPage] = useState(1);
  const [revision, setRevision] = useState(0);
  const [result, setResult] = useState<PageResult<T>>();
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const filterParam = filter?.param;

  const load = useCallback(async (signal: AbortSignal) => {
    setLoading(true);
    setError('');
    const params = new URLSearchParams({ page: String(page), search, limit: String(PAGE_SIZE) });
    if (filterParam && selected) params.set(filterParam, selected);
    try {
      const response = await api.get<PageResult<T>>(`${endpoint}?${params}`, { signal });
      if (signal.aborted) return;
      // Baris terakhir di halaman ini baru saja dihapus: mundur ke halaman terakhir yang masih ada.
      if (!response.data.length && page > 1) setPage(Math.max(response.total_pages, 1));
      setResult(response);
    } catch (e) {
      if (signal.aborted) return;
      setResult(undefined);
      setError(apiErrorMessage(e, 'Gagal memuat data.'));
    } finally {
      if (!signal.aborted) setLoading(false);
    }
  }, [endpoint, page, search, filterParam, selected]);

  useEffect(() => {
    const controller = new AbortController();
    void load(controller.signal);
    return () => controller.abort();
  }, [load, revision]);

  useEffect(() => {
    const term = query.trim();
    if (term === search) return;
    const timer = setTimeout(() => {
      setSearch(term);
      setPage(1);
    }, SEARCH_DELAY);
    return () => clearTimeout(timer);
  }, [query, search]);

  const refresh = () => setRevision(value => value + 1);
  const reload = () => {
    setPage(1);
    refresh();
  };

  const total = result?.total ?? 0;
  const first = (page - 1) * PAGE_SIZE + 1;
  const number = (value: number) => value.toLocaleString('id-ID');

  return (
    <ListFrame title={title} description={description} columns={columns} loading={loading && !result} refreshing={loading && !!result}
      actions={(
        <>
          <button className="erp-btn erp-btn-secondary" type="button" disabled={loading} onClick={reload}><RefreshCw size={14} /> Muat Ulang</button>
          {actions?.({ reload, loading, error })}
        </>
      )}
      toolbar={(
        <>
          <SearchBox value={query} onChange={setQuery} placeholder={searchPlaceholder} />
          {filter && (
            <FilterSelect label={filter.label} options={filter.options} value={selected} onChange={value => {
              setSelected(value);
              setPage(1);
            }} />
          )}
          {toolbar}
        </>
      )}
      footer={(
        <>
          <span aria-live="polite">
            {result && (total ? `Menampilkan ${number(first)}–${number(Math.min(first + PAGE_SIZE - 1, total))} dari ${number(total)} ${unit}` : `0 ${unit}`)}
          </span>
          <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
            <button className="erp-btn erp-btn-sm erp-btn-secondary" type="button" disabled={page <= 1 || loading}
              onClick={() => setPage(page - 1)}><ChevronLeft size={13} /> Sebelumnya</button>
            <span style={{ whiteSpace: 'nowrap' }}>{page} / {Math.max(result?.total_pages ?? 1, 1)}</span>
            <button className="erp-btn erp-btn-sm erp-btn-secondary" type="button" disabled={page >= (result?.total_pages ?? 1) || loading}
              onClick={() => setPage(page + 1)}>Berikutnya <ChevronRight size={13} /></button>
          </div>
        </>
      )}>
      {result?.data.map(row => renderRow(row, refresh, result.photos ?? {}))}
      {!loading && !result?.data.length && (
        <EmptyRow columns={columns.length}>
          {error ? <span role="alert">{error}</span> : search || selected ? 'Tidak ada hasil yang sesuai.' : empty}
        </EmptyRow>
      )}
    </ListFrame>
  );
}

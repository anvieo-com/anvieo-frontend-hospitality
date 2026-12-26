'use client';

import { useEffect, useRef, useState, type ReactNode } from 'react';

interface FinanceGridProps<Row> {
  rows: readonly Row[];
  label: string;
  filterKey?: string;
  children: (pageRows: readonly Row[]) => ReactNode;
}

export default function FinanceGrid<Row>({ rows, label, filterKey = '', children }: FinanceGridProps<Row>) {
  const scrollRef = useRef<HTMLDivElement>(null);
  const [size, setSize] = useState(25);
  const [position, setPosition] = useState({ filterKey, page: 1 });
  const pageCount = Math.max(1, Math.ceil(rows.length / size));
  const page = position.filterKey === filterKey ? Math.min(position.page, pageCount) : 1;
  const start = (page - 1) * size;
  const end = Math.min(start + size, rows.length);

  useEffect(() => {
    if (scrollRef.current) scrollRef.current.scrollTop = 0;
  }, [filterKey]);

  function goToPage(next: number) {
    setPosition({ filterKey, page: next });
    if (scrollRef.current) scrollRef.current.scrollTop = 0;
  }

  return (
    <div className="erp-finance-grid">
      <div className="erp-grid-scroll" ref={scrollRef} role="region" aria-label={label} tabIndex={0}>
        {children(rows.slice(start, end))}
      </div>
      <nav className="erp-card-footer erp-finance-grid-footer" aria-label={`Navigasi ${label}`}>
        <span aria-live="polite">{rows.length ? `${start + 1}–${end} dari ${rows.length}` : '0 baris'}</span>
        <div className="erp-finance-grid-controls">
          <label>
            <span>Per halaman</span>
            <select className="erp-select" value={size} onChange={(event) => {
              setSize(Number(event.target.value));
              goToPage(1);
            }}>
              <option value={25}>25</option>
              <option value={50}>50</option>
              <option value={100}>100</option>
            </select>
          </label>
          <button type="button" className="erp-btn" disabled={page === 1} onClick={() => goToPage(page - 1)}>Sebelumnya</button>
          <span aria-label={`Halaman ${page} dari ${pageCount}`}>{page} / {pageCount}</span>
          <button type="button" className="erp-btn" disabled={page === pageCount} onClick={() => goToPage(page + 1)}>Berikutnya</button>
        </div>
      </nav>
    </div>
  );
}

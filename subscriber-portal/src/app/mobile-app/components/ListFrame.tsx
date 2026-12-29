'use client';

import type { ReactNode } from 'react';
import { Search, X } from 'lucide-react';
import LoadingOverlay from '@/components/LoadingOverlay';

/** Judul kolom tombol; isinya memakai RowActions supaya rata kanan dan sejajar antar baris. */
export const ACTIONS = 'Aksi';

export function RowActions({ children }: { children: ReactNode }) {
  return <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'flex-end', gap: 6, whiteSpace: 'nowrap' }}>{children}</div>;
}

/** Kerangka halaman daftar. Kepala halaman, pencarian, judul kolom, dan kaki diam; hanya baris tabel yang bergulir. */
export default function ListFrame({ title, description, actions, toolbar, columns, footer, loading, refreshing = false, children }: {
  title: string;
  description: string;
  actions?: ReactNode;
  toolbar: ReactNode;
  columns: string[];
  footer: ReactNode;
  loading: boolean;
  /** Baris lama tetap terlihat, diredupkan, selama hasil baru diambil. */
  refreshing?: boolean;
  children: ReactNode;
}) {
  return (
    <div className="erp-page">
      <LoadingOverlay loading={loading} />
      <div className="erp-topbar" style={{ height: 'auto', minHeight: 64, flexWrap: 'wrap', gap: '8px 16px', paddingTop: 10, paddingBottom: 10 }}>
        <div>
          <div className="erp-topbar-title">{title}</div>
          <div className="erp-topbar-sub">{description}</div>
        </div>
        <div style={{ display: 'flex', flexWrap: 'wrap', gap: 8 }}>{actions}</div>
      </div>
      <div style={{ flex: 1, minHeight: 0, padding: 16, display: 'flex' }}>
        <div className="erp-card" style={{ flex: 1, minWidth: 0, display: 'flex', flexDirection: 'column', overflow: 'hidden' }}>
          <div style={{ display: 'flex', flexWrap: 'wrap', alignItems: 'center', gap: 10, padding: '12px 16px', borderBottom: '1px solid var(--border)', flexShrink: 0 }}>
            {toolbar}
          </div>
          <div style={{ flex: 1, minHeight: 0, overflow: 'auto' }}>
            <table className="erp-table erp-table-compact" aria-busy={refreshing}
              style={{ minWidth: 860, opacity: refreshing ? 0.55 : 1, transition: 'opacity 0.15s' }}>
              <thead><tr>{columns.map(column => <th key={column} scope="col" style={column === ACTIONS ? { textAlign: 'right' } : undefined}>{column}</th>)}</tr></thead>
              <tbody>{children}</tbody>
            </table>
          </div>
          <div className="erp-card-footer" style={{ flexShrink: 0, flexWrap: 'wrap', gap: 8, minHeight: 48, fontSize: 12, color: 'var(--text-sub)' }}>{footer}</div>
        </div>
      </div>
    </div>
  );
}

export function SearchBox({ value, onChange, placeholder }: { value: string; onChange: (value: string) => void; placeholder: string }) {
  return (
    <div role="search" style={{ position: 'relative', flex: '1 1 240px', maxWidth: 380 }}>
      <Search size={15} aria-hidden="true" style={{ position: 'absolute', left: 12, top: '50%', transform: 'translateY(-50%)', color: 'var(--text-sub)', pointerEvents: 'none' }} />
      <input className="erp-input" type="text" aria-label={placeholder} placeholder={placeholder} maxLength={100}
        style={{ paddingLeft: 36, paddingRight: 36 }} value={value} onChange={event => onChange(event.target.value)}
        onKeyDown={event => { if (event.key === 'Escape') onChange(''); }} />
      {value && (
        <button type="button" aria-label="Hapus pencarian" onClick={() => onChange('')}
          style={{ position: 'absolute', right: 6, top: '50%', transform: 'translateY(-50%)', width: 26, height: 26, display: 'flex', alignItems: 'center', justifyContent: 'center', border: 'none', borderRadius: 6, background: 'transparent', color: 'var(--text-sub)', cursor: 'pointer' }}>
          <X size={14} />
        </button>
      )}
    </div>
  );
}

export function FilterSelect({ label, value, options, onChange }: {
  label: string; value: string; options: Record<string, { label: string }>; onChange: (value: string) => void;
}) {
  return (
    <select className="erp-select" aria-label={label} style={{ width: 'auto', flex: '0 1 240px' }} value={value} onChange={event => onChange(event.target.value)}>
      <option value="">{label}</option>
      {Object.entries(options).map(([key, option]) => <option key={key} value={key}>{option.label}</option>)}
    </select>
  );
}

export function EmptyRow({ columns, children }: { columns: number; children: ReactNode }) {
  return <tr><td colSpan={columns} style={{ textAlign: 'center', padding: 48, color: 'var(--text-sub)' }}>{children}</td></tr>;
}

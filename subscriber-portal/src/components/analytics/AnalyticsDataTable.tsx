'use client';

import React, { ReactNode } from 'react';

export interface ColumnDef<T> {
  key: string;
  header: string;
  width?: number | string;
  align?: 'left' | 'center' | 'right';
  render?: (row: T, index: number) => ReactNode;
}

export interface AnalyticsDataTableProps<T> {
  columns: ColumnDef<T>[];
  data: T[];
  footer?: ReactNode;
  emptyText?: string;
}

export default function AnalyticsDataTable<T extends Record<string, any>>({
  columns,
  data,
  footer,
  emptyText = 'Tidak ada data untuk ditampilkan',
}: AnalyticsDataTableProps<T>) {
  return (
    <div style={{ width: '100%', height: '100%', overflow: 'auto', position: 'relative' }}>
      <table
        style={{
          width: '100%',
          borderCollapse: 'separate',
          borderSpacing: 0,
          fontSize: '0.78rem',
          minWidth: 640,
        }}
      >
        <thead>
          <tr>
            {columns.map((col) => (
              <th
                key={col.key}
                style={{
                  position: 'sticky',
                  top: 0,
                  zIndex: 20,
                  background: 'var(--bg-hover, #f8fafc)',
                  color: 'var(--text-dark, #0f172a)',
                  fontWeight: 700,
                  fontSize: '0.71rem',
                  textTransform: 'uppercase',
                  letterSpacing: '0.04em',
                  padding: '10px 14px',
                  textAlign: col.align || 'left',
                  width: col.width,
                  borderBottom: '2px solid var(--border, #cbd5e1)',
                  whiteSpace: 'nowrap',
                }}
              >
                {col.header}
              </th>
            ))}
          </tr>
        </thead>
        <tbody>
          {data.length === 0 ? (
            <tr>
              <td
                colSpan={columns.length}
                style={{
                  padding: '32px 14px',
                  textAlign: 'center',
                  color: 'var(--text-muted, #64748b)',
                }}
              >
                {emptyText}
              </td>
            </tr>
          ) : (
            data.map((row, idx) => (
              <tr
                key={row.id || idx}
                style={{
                  background: idx % 2 === 1 ? 'rgba(0, 0, 0, 0.018)' : 'transparent',
                  transition: 'background 0.12s ease',
                }}
              >
                {columns.map((col) => {
                  const val = col.render ? col.render(row, idx) : row[col.key];
                  return (
                    <td
                      key={col.key}
                      style={{
                        padding: '9px 14px',
                        textAlign: col.align || 'left',
                        color: 'var(--text-dark, #0f172a)',
                        borderBottom: '1px solid var(--border-subtle, #f1f5f9)',
                        whiteSpace: 'nowrap',
                      }}
                    >
                      {val}
                    </td>
                  );
                })}
              </tr>
            ))
          )}
        </tbody>
        {footer && (
          <tfoot>
            <tr>
              <td
                colSpan={columns.length}
                style={{
                  position: 'sticky',
                  bottom: 0,
                  zIndex: 20,
                  background: 'var(--bg-hover, #f1f5f9)',
                  color: 'var(--text-dark, #0f172a)',
                  fontWeight: 700,
                  fontSize: '0.75rem',
                  padding: '10px 16px',
                  borderTop: '2px solid var(--border, #cbd5e1)',
                  boxShadow: '0 -2px 6px rgba(0,0,0,0.04)',
                }}
              >
                {footer}
              </td>
            </tr>
          </tfoot>
        )}
      </table>
    </div>
  );
}

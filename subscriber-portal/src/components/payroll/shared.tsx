'use client';

import { useCallback, useEffect, useState, type ReactNode } from 'react';
import { Loader2, Search, XCircle } from 'lucide-react';

export const rupiah = (n?: number | null) => `Rp ${new Intl.NumberFormat('id-ID', { maximumFractionDigits: 0 }).format(n || 0)}`;

export const tanggal = (value?: string | null) =>
  value ? new Date(`${value.slice(0, 10)}T00:00:00`).toLocaleDateString('id-ID', { day: '2-digit', month: 'short', year: 'numeric' }) : '-';

export interface Column {
  label: string;
  align?: 'left' | 'right' | 'center';
  render: (row: any) => ReactNode;
}

const TONE = {
  grey: { background: '#f1f5f9', color: '#475569' },
  amber: { background: '#fef3c7', color: '#92400e' },
  blue: { background: '#dbeafe', color: '#1e40af' },
  red: { background: '#fef2f2', color: '#991b1b' },
  green: { background: '#dcfce7', color: '#166534' },
};

const STATUS: Record<string, { label: string; tone: keyof typeof TONE }> = {
  DRAFT: { label: 'Draf', tone: 'grey' },
  PENDING: { label: 'Menunggu', tone: 'amber' },
  APPROVED: { label: 'Disetujui', tone: 'blue' },
  ACTIVE: { label: 'Berjalan', tone: 'blue' },
  REJECTED: { label: 'Ditolak', tone: 'red' },
  PAID: { label: 'Dibayar', tone: 'green' },
  PAID_OFF: { label: 'Lunas', tone: 'green' },
};

export function Pill({ tone, children }: { tone: keyof typeof TONE; children: ReactNode }) {
  return <span style={{ display: 'inline-block', padding: '2px 10px', borderRadius: 999, fontSize: 11, fontWeight: 600, whiteSpace: 'nowrap', ...TONE[tone] }}>{children}</span>;
}

export const statusLabel = (status?: string) => STATUS[(status || '').toUpperCase()]?.label || status || '-';

export function StatusBadge({ row }: { row: any }) {
  const status = (row.status || '').toUpperCase();
  return (
    <div title={row.rejection_reason || undefined}>
      <Pill tone={STATUS[status]?.tone || 'grey'}>{statusLabel(status)}</Pill>
      {row.payroll_run_id && <div style={{ fontSize: 10, color: 'var(--text-faint)', marginTop: 2 }}>Payroll run #{row.payroll_run_id}</div>}
      {status === 'REJECTED' && row.rejection_reason && (
        <div style={{ fontSize: 10, color: 'var(--text-faint)', marginTop: 2, maxWidth: 180 }}>{row.rejection_reason}</div>
      )}
    </div>
  );
}

export type Notify = (message: string, type?: 'success' | 'error') => void;

/** Pesan singkat di pojok layar; pesan gagal tampil lebih lama supaya sempat dibaca. */
export function useNotice(): [ReactNode, Notify] {
  const [notice, setNotice] = useState<{ message: string; type: 'success' | 'error' } | null>(null);
  useEffect(() => {
    if (!notice) return;
    const timer = setTimeout(() => setNotice(null), notice.type === 'error' ? 8000 : 3000);
    return () => clearTimeout(timer);
  }, [notice]);
  const notify = useCallback<Notify>((message, type = 'success') => setNotice({ message, type }), []);
  return [notice && <div key="notice" className={`erp-toast erp-toast-${notice.type}`} role="status">{notice.message}</div>, notify];
}

export function SearchBox({ value, onChange }: { value: string; onChange: (value: string) => void }) {
  return (
    <div style={{ position: 'relative' }}>
      <Search size={14} style={{ position: 'absolute', left: 10, top: '50%', transform: 'translateY(-50%)', color: '#94a3b8' }} />
      <input className="erp-input" value={value} onChange={e => onChange(e.target.value)} placeholder="Cari karyawan..." style={{ paddingLeft: 32, width: 200 }} />
    </div>
  );
}

export function DataTable({ columns, rows, actions, empty, loading }: {
  columns: Column[]; rows: any[]; actions?: (row: any) => ReactNode; empty: string; loading?: boolean;
}) {
  if (loading) return <div className="erp-empty"><Loader2 size={24} className="erp-spin" /></div>;
  if (!rows.length) return <div className="erp-empty"><p style={{ fontWeight: 600, margin: 0 }}>{empty}</p></div>;
  return (
    <div style={{ overflowX: 'auto' }}>
      <table className="erp-table erp-table-compact">
        <thead>
          <tr>
            <th style={{ width: 40 }}>No</th>
            {columns.map(c => <th key={c.label} style={{ textAlign: c.align }}>{c.label}</th>)}
            {actions && <th style={{ textAlign: 'right', position: 'sticky', right: 0 }}>Aksi</th>}
          </tr>
        </thead>
        <tbody>
          {rows.map((row, index) => (
            <tr key={row.id ?? row.employee_id ?? index}>
              <td>{index + 1}</td>
              {columns.map(c => <td key={c.label} style={{ textAlign: c.align, fontSize: 12, whiteSpace: c.align === 'right' ? 'nowrap' : undefined }}>{c.render(row)}</td>)}
              {actions && <td style={{ position: 'sticky', right: 0, background: 'var(--surface)' }}><div style={{ display: 'flex', gap: 6, justifyContent: 'flex-end' }}>{actions(row)}</div></td>}
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}

export const employeeColumn: Column = {
  label: 'Karyawan',
  render: row => (
    <>
      <div style={{ fontWeight: 600 }}>{row.employee_name || '-'}</div>
      <div style={{ fontSize: 10, color: 'var(--text-faint)' }}>{[row.nip, row.department].filter(Boolean).join(' · ')}</div>
    </>
  ),
};

export function ReasonModal({ title, busy, onClose, onSubmit }: {
  title: string; busy: boolean; onClose: () => void; onSubmit: (reason: string) => void;
}) {
  const [reason, setReason] = useState('');
  return (
    <div className="erp-overlay" onClick={onClose}>
      <div className="erp-modal" onClick={e => e.stopPropagation()} style={{ maxWidth: 420 }}>
        <div className="erp-modal-header"><span className="erp-modal-title">{title}</span></div>
        <div className="erp-modal-body">
          <label className="erp-label">Alasan <span style={{ color: '#ef4444' }}>*</span></label>
          <textarea className="erp-input" rows={3} value={reason} onChange={e => setReason(e.target.value)} placeholder="Tulis alasannya..." />
        </div>
        <div className="erp-modal-footer">
          <button className="erp-btn" onClick={onClose}>Batal</button>
          <button className="erp-btn erp-btn-danger" disabled={busy || !reason.trim()} onClick={() => onSubmit(reason.trim())}>
            {busy ? <Loader2 size={14} className="erp-spin" /> : <XCircle size={14} />} Tolak
          </button>
        </div>
      </div>
    </div>
  );
}

export function PageShell({ title, subtitle, tools, footer, notice, children }: {
  title: ReactNode; subtitle: string; tools?: ReactNode; footer?: ReactNode; notice?: ReactNode; children: ReactNode;
}) {
  return (
    <div className="erp-page" style={{ display: 'flex', flexDirection: 'column', height: '100%', overflow: 'hidden' }}>
      <div className="erp-topbar" style={{ flexShrink: 0, height: 'auto', minHeight: 64, paddingTop: 10, paddingBottom: 10, gap: 16 }}>
        <div style={{ flex: '1 1 220px' }}>
          <div className="erp-topbar-title">{title}</div>
          <div className="erp-topbar-sub">{subtitle}</div>
        </div>
        <div style={{ display: 'flex', gap: 10, alignItems: 'center', justifyContent: 'flex-end', flexWrap: 'wrap' }}>{tools}</div>
      </div>
      <div className="erp-scroll" style={{ flex: 1, overflowY: 'auto', padding: '16px 24px' }}>{children}</div>
      {footer && (
        <div className="erp-card-footer" style={{ borderTop: '1px solid var(--border)', background: 'var(--surface)', padding: '12px 24px', flexShrink: 0, display: 'flex', justifyContent: 'space-between', fontSize: 12 }}>
          {footer}
        </div>
      )}
      {notice}
    </div>
  );
}

'use client';

/** Kerangka bersama halaman GRM: judul, tab, toast, dialog, dan kartu angka. */
import React, { useCallback, useRef, useState } from 'react';
import { RefreshCw, Save, X, type LucideIcon } from 'lucide-react';
import LoadingOverlay from '@/components/LoadingOverlay';
import GrmNavTabs from '@/components/hotel/GrmNavTabs';
import ConfirmDialog, { DEFAULT_CONFIRM_STATE } from '@/components/hotel/ConfirmDialog';
import { BADGE_STYLE } from '@/lib/styles';

export type Notify = (msg: string, ok?: boolean) => void;
export type Tone = [label: string, background: string, color: string];

export const Badge = ({ tone }: { tone: Tone }) => (
  <span style={{ ...BADGE_STYLE, background: tone[1], color: tone[2], whiteSpace: 'nowrap' }}>{tone[0]}</span>
);

export function useToast(): [React.ReactNode, Notify] {
  const [toast, setToast] = useState<{ msg: string; ok: boolean } | null>(null);
  const timer = useRef<ReturnType<typeof setTimeout> | undefined>(undefined);
  const notify = useCallback<Notify>((msg, ok = true) => {
    clearTimeout(timer.current);
    setToast({ msg, ok });
    timer.current = setTimeout(() => setToast(null), 4500);
  }, []);
  return [
    toast && (
      <div className={`erp-toast ${toast.ok ? 'success' : 'error'}`} style={{ position: 'fixed', top: 20, right: 20, zIndex: 30100 }}>
        {toast.msg}
      </div>
    ),
    notify,
  ];
}

/** Dialog konfirmasi: `if (!(await ask('Hapus?', '...'))) return;` */
export function useAsk(): [React.ReactNode, (title: string, message: string, confirmLabel?: string) => Promise<boolean>] {
  const [state, setState] = useState(DEFAULT_CONFIRM_STATE);
  const answer = useRef<((ok: boolean) => void) | null>(null);
  const ask = useCallback(
    (title: string, message: string, confirmLabel = 'Ya, Hapus') =>
      new Promise<boolean>((resolve) => {
        answer.current = resolve;
        setState({ ...DEFAULT_CONFIRM_STATE, open: true, title, message, confirmLabel });
      }),
    [],
  );
  return [
    <ConfirmDialog
      key="ask"
      state={state}
      onClose={(ok) => {
        setState(DEFAULT_CONFIRM_STATE);
        answer.current?.(ok);
        answer.current = null;
      }}
    />,
    ask,
  ];
}

interface PageProps {
  icon: LucideIcon;
  title: string;
  subtitle: string;
  loading: boolean;
  onRefresh: () => void;
  actions?: React.ReactNode;
  children: React.ReactNode;
}

export function GrmPage({ icon: Icon, title, subtitle, loading, onRefresh, actions, children }: PageProps) {
  return (
    <div className="erp-page">
      <LoadingOverlay loading={loading} />
      <div className="erp-topbar">
        <div style={{ display: 'flex', alignItems: 'center', gap: 12 }}>
          <Icon size={22} color="#ec4899" />
          <div>
            <div className="erp-topbar-title">{title}</div>
            <div className="erp-topbar-sub">{subtitle}</div>
          </div>
        </div>
        <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap' }}>
          <button type="button" className="erp-btn" onClick={onRefresh} disabled={loading}>
            <RefreshCw size={14} /> Segarkan
          </button>
          {actions}
        </div>
      </div>
      <div className="erp-scroll">
        <GrmNavTabs />
        <div style={{ display: 'flex', flexDirection: 'column', gap: 16 }}>{children}</div>
      </div>
    </div>
  );
}

export const Stats = ({ items }: { items: { label: string; value: React.ReactNode; note?: string; color?: string }[] }) => (
  <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(190px, 1fr))', gap: 12 }}>
    {items.map((item) => (
      <div key={item.label} className="erp-card" style={{ padding: 16, borderLeft: `4px solid ${item.color || '#3b82f6'}` }}>
        <div style={{ fontSize: 11, fontWeight: 600, color: 'var(--text-sub)' }}>{item.label}</div>
        <div style={{ fontSize: 24, fontWeight: 700, color: item.color, marginTop: 4 }}>{item.value}</div>
        {item.note && <div style={{ fontSize: 11, color: 'var(--text-sub)', marginTop: 4 }}>{item.note}</div>}
      </div>
    ))}
  </div>
);

export const Field = ({ label, children, width }: { label: string; children: React.ReactNode; width?: number }) => (
  <label className="erp-field" style={width ? { maxWidth: width } : undefined}>
    <span className="erp-label">{label}</span>
    {children}
  </label>
);

export const EmptyRow = ({ span, text }: { span: number; text: string }) => (
  <tr>
    <td colSpan={span} style={{ textAlign: 'center', padding: 32, color: 'var(--text-sub)' }}>{text}</td>
  </tr>
);

interface ModalProps {
  title: string;
  onClose: () => void;
  /** Tanpa onSubmit dialog hanya bisa dibaca */
  onSubmit?: () => void;
  submitLabel?: string;
  busy?: boolean;
  width?: number;
  children: React.ReactNode;
}

export function Modal({ title, onClose, onSubmit, submitLabel = 'Simpan', busy, width = 560, children }: ModalProps) {
  return (
    <div className="erp-overlay">
      <form
        className="erp-modal"
        role="dialog"
        aria-label={title}
        style={{ maxWidth: width }}
        onSubmit={(e) => {
          e.preventDefault();
          if (!busy) onSubmit?.();
        }}
      >
        <div className="erp-modal-header">
          <span className="erp-modal-title">{title}</span>
          <button type="button" className="erp-modal-close" onClick={onClose} aria-label="Tutup"><X size={16} /></button>
        </div>
        <div className="erp-modal-body" style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>{children}</div>
        <div className="erp-modal-footer">
          <button type="button" className="erp-btn" onClick={onClose}>{onSubmit ? 'Batal' : 'Tutup'}</button>
          {onSubmit && (
            <button type="submit" className="erp-btn erp-btn-primary" disabled={busy}>
              <Save size={14} /> {busy ? 'Menyimpan...' : submitLabel}
            </button>
          )}
        </div>
      </form>
    </div>
  );
}

'use client';

import React, { useEffect } from 'react';
import { createPortal } from 'react-dom';
import { AlertTriangle } from 'lucide-react';

/**
 * Dialog konfirmasi pengganti untuk `window.confirm()`.
 *
 * Alasan: `window.confirm()` memblokir thread UI, tidak bisa di-style,
 * tidak konsisten dengan dark mode, dan tidak bisa waited secara bersih.
 * Komponen ini mengembalikan Promise<boolean> sehingga handler async bisa
 * melakukan `if (!(await askConfirm(...))) return;`.
 */

export interface ConfirmDialogState {
  open: boolean;
  title: string;
  message: string;
  details?: React.ReactNode;
  confirmLabel: string;
  cancelLabel: string;
  tone: 'danger' | 'brand';
}

export const DEFAULT_CONFIRM_STATE: ConfirmDialogState = {
  open: false,
  title: '',
  message: '',
  confirmLabel: 'Ya, Lanjutkan',
  cancelLabel: 'Batal',
  tone: 'danger',
};

interface ConfirmDialogProps {
  state: ConfirmDialogState;
  onClose: (result: boolean) => void;
}

export default function ConfirmDialog({ state, onClose }: ConfirmDialogProps) {
  // Tutup dengan Escape
  useEffect(() => {
    if (!state.open) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose(false);
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [state.open, onClose]);

  if (!state.open || typeof document === 'undefined') return null;

  return createPortal(
    <div
      className="erp-overlay"
      style={{
        position: 'fixed',
        top: 0,
        left: 0,
        right: 0,
        bottom: 0,
        background: 'rgba(15, 23, 42, 0.6)',
        backdropFilter: 'blur(3px)',
        zIndex: 10800,
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'center',
        padding: 20,
      }}
      onClick={() => onClose(false)}
    >
      <div
        role="alertdialog"
        aria-modal="true"
        aria-label={state.title}
        className="erp-modal"
        style={{
          width: state.details ? 580 : 440,
          maxWidth: '100%',
          background: 'var(--surface)',
          border: '1px solid var(--border)',
          borderRadius: 12,
          boxShadow: '0 20px 50px rgba(0, 0, 0, 0.32)',
          overflow: 'hidden',
        }}
        onClick={(e) => e.stopPropagation()}
      >
        <div style={{ display: 'flex', gap: 12, padding: '20px 20px 12px' }}>
          <div
            style={{
              width: 38,
              height: 38,
              borderRadius: 10,
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              flexShrink: 0,
              background: state.tone === 'danger' ? 'rgba(239, 68, 68, 0.12)' : 'rgba(37, 99, 235, 0.12)',
              color: state.tone === 'danger' ? '#dc2626' : 'var(--brand)',
            }}
          >
            <AlertTriangle size={19} />
          </div>
          <div style={{ flex: 1, minWidth: 0 }}>
            <div style={{ fontSize: 14.5, fontWeight: 800, color: 'var(--text-main)' }}>
              {state.title}
            </div>
            <div style={{ fontSize: 12.5, color: 'var(--text-sub)', marginTop: 5, lineHeight: 1.5 }}>
              {state.message}
            </div>
          </div>
        </div>
        {state.details && <div style={{ padding: '0 20px 16px', overflowY: 'auto' }}>{state.details}</div>}
        <div
          style={{
            display: 'flex',
            justifyContent: 'flex-end',
            gap: 8,
            padding: '14px 20px 18px',
            borderTop: '1px solid var(--border)',
          }}
        >
          <button
            type="button"
            className="erp-btn"
            onClick={() => onClose(false)}
            autoFocus={!!state.details}
            style={{ minWidth: 96 }}
          >
            {state.cancelLabel}
          </button>
          <button
            type="button"
            className="erp-btn erp-btn-primary"
            autoFocus={!state.details}
            onClick={() => onClose(true)}
            style={{
              minWidth: 96,
              ...(state.tone === 'danger'
                ? { background: '#dc2626', borderColor: '#dc2626', color: '#fff' }
                : {}),
            }}
          >
            {state.confirmLabel}
          </button>
        </div>
      </div>
    </div>,
    document.body
  );
}

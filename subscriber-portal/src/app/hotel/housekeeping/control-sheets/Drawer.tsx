'use client';

import React, { useEffect } from 'react';
import { createPortal } from 'react-dom';
import { X } from 'lucide-react';

/** Slider kanan yang dipakai semua formulir di halaman ini. */
export default function Drawer({ title, sub, size = '', onClose, footer, children }: {
  title: string; sub?: string; size?: string; onClose: () => void; footer?: React.ReactNode; children: React.ReactNode;
}) {
  useEffect(() => {
    const close = (e: KeyboardEvent) => { if (e.key === 'Escape' && !document.querySelector('[role="alertdialog"]')) onClose(); };
    window.addEventListener('keydown', close);
    return () => window.removeEventListener('keydown', close);
  }, [onClose]);
  return createPortal(
    <div className="erp-drawer-overlay">
      <div className={`erp-drawer ${size}`} role="dialog" aria-modal="true" aria-label={title}>
        <div className="erp-drawer-header" style={{ padding: '14px 20px' }}>
          <div>
            <div style={{ fontSize: 16, fontWeight: 800, color: 'var(--text-main)' }}>{title}</div>
            {sub && <div style={{ fontSize: 12, color: 'var(--text-sub)' }}>{sub}</div>}
          </div>
          <button type="button" className="erp-drawer-close" onClick={onClose} aria-label="Tutup"><X size={16} /></button>
        </div>
        <div className="erp-drawer-body" style={{ padding: 20 }}>{children}</div>
        {footer && <div className="erp-drawer-footer" style={{ padding: '12px 20px', alignItems: 'center', flexWrap: 'wrap' }}>{footer}</div>}
      </div>
    </div>, document.body);
}

export const Notice = ({ tone, children }: { tone: 'warn' | 'error'; children: React.ReactNode }) => (
  <div role={tone === 'error' ? 'alert' : 'status'} style={{
    padding: '9px 12px', borderRadius: 8, fontSize: 12.5, lineHeight: 1.5, border: '1px solid',
    borderColor: tone === 'error' ? 'rgba(220,38,38,.35)' : 'rgba(217,119,6,.35)', color: tone === 'error' ? '#dc2626' : '#b45309',
  }}>{children}</div>
);

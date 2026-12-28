'use client';

import React, { useEffect } from 'react';
import { createPortal } from 'react-dom';
import { Printer, X } from 'lucide-react';

export default function ReportPreviewSlider({ title, onClose, children, controls, canPrint = true }: {
  title: string; onClose: () => void; children: React.ReactNode; controls?: React.ReactNode; canPrint?: boolean;
}) {
  useEffect(() => {
    const old = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    document.body.classList.add('hotel-report-print-open');
    const onKey = (e: KeyboardEvent) => { if (e.key === 'Escape') onClose(); };
    window.addEventListener('keydown', onKey);
    return () => {
      document.body.style.overflow = old;
      document.body.classList.remove('hotel-report-print-open');
      window.removeEventListener('keydown', onKey);
    };
  }, [onClose]);
  if (typeof document === 'undefined') return null;
  return createPortal(<div className="hotel-report-print-root">
    <style>{`
      .hotel-report-print-root{position:fixed;inset:0;background:rgba(15,23,42,.7);backdrop-filter:blur(5px);display:flex;justify-content:flex-end;z-index:130000}
      .hotel-report-print-shell{width:90vw;max-width:100%;height:100%;display:flex;flex-direction:column;background:var(--surface);animation:hotel-report-slide .22s ease-out}
      .hotel-report-print-toolbar{display:flex;justify-content:space-between;align-items:center;padding:12px 18px;gap:12px;border-bottom:1px solid var(--border)}
      .hotel-report-print-scroll{position:relative;flex:1;min-height:0;overflow:auto;background:var(--bg);padding:24px}
      .hotel-report-print-paper{max-width:794px;box-sizing:border-box;margin:0 auto;padding:30px;background:#fff;color:#111827;min-height:900px;font:12px/1.5 Arial,sans-serif}
      @keyframes hotel-report-slide{from{transform:translateX(100%)}to{transform:translateX(0)}}
      @media(max-width:720px){.hotel-report-print-shell{width:100vw}.hotel-report-print-scroll{padding:8px}.hotel-report-print-paper{padding:12px}}
      @media print{
        @page{size:A4 portrait;margin:12mm}
        body.hotel-report-print-open > :not(.hotel-report-print-root){display:none!important}
        body.hotel-report-print-open{overflow:visible!important;background:white!important}
        .hotel-report-print-root,.hotel-report-print-shell,.hotel-report-print-scroll,.hotel-report-print-paper{display:block!important;position:static!important;width:auto!important;height:auto!important;min-height:0!important;max-height:none!important;max-width:none!important;overflow:visible!important;background:white!important;padding:0!important;margin:0!important;transform:none!important;backdrop-filter:none!important}
        .hotel-report-print-toolbar,.hotel-report-print-controls{display:none!important}
        .hotel-report-print-paper{print-color-adjust:exact}
        .hotel-report-print-paper thead{display:table-header-group}
        .hotel-report-print-paper tr{break-inside:avoid}
      }
    `}</style>
    <div role="dialog" aria-modal="true" aria-label={title} className="hotel-report-print-shell">
      <header className="hotel-report-print-toolbar">
        <strong>{title}</strong>
        <div style={{display:'flex',gap:8}}>
          <button type="button" className="erp-btn erp-btn-primary" disabled={!canPrint} onClick={() => window.print()}><Printer size={14}/> Cetak / PDF</button>
          <button type="button" className="erp-btn" onClick={onClose}><X size={16}/> Tutup</button>
        </div>
      </header>
      {controls && <div className="hotel-report-print-controls" style={{padding:"10px 18px",borderBottom:"1px solid var(--border)"}}>{controls}</div>}
      <div className="hotel-report-print-scroll"><article className="hotel-report-print-paper" data-paper data-keep-color>{children}</article></div>
    </div>
  </div>, document.body);
}

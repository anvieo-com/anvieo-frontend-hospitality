'use client';

import { resolveProfileAvatar } from '@/lib/localAssets';

import React from 'react';
import { AlertCircle, CheckCircle2, Search, X } from 'lucide-react';

/** Kode status server -> tulisan dan warna di layar. Kode yang belum terdaftar tampil apa adanya. */
const STATUS: Record<string, [string, 'success' | 'info' | 'purple' | 'warning' | 'danger']> = {
  COMPLETED: ['Selesai', 'success'], FINISHED: ['Selesai', 'success'], PAID: ['Lunas', 'success'], PAID_OFF: ['Lunas', 'success'],
  ELIGIBLE: ['Siap cair', 'success'], PAID_OUT: ['Sudah cair', 'success'], APPROVED: ['Disetujui', 'success'], DISETUJUI: ['Disetujui', 'success'],
  ACTIVE: ['Aktif', 'success'], PUBLISHED: ['Aktif', 'success'], AVAILABLE: ['Tersedia', 'success'], RECONCILED: ['Selesai dicocokkan', 'success'],
  REGISTERED: ['Terdaftar', 'success'], DIKLAIM: ['Jadi booking', 'success'], PROCESSED: ['Diproses', 'success'],
  CLOSED: ['Ditutup', 'info'], OPEN: ['Terbuka', 'info'], CONFIRMED: ['Dikonfirmasi', 'info'], STAGE1_APPROVED: ['Setuju tahap 1', 'info'],
  READY: ['Siap mulai', 'info'], LOW: ['Rendah', 'info'], ISSUED: ['Dikeluarkan', 'info'], RESCHEDULED: ['Dipindah', 'info'], EXHAUSTED: ['Habis', 'info'],
  CARRIED_FORWARD: ['Dibawa ke periode berikut', 'info'], TRAINING: ['Training', 'info'], KOMPENSASI: ['Kompensasi', 'info'], PACKAGE: ['Paket', 'info'],
  CHECKED_IN: ['Check-in', 'purple'], IN_TREATMENT: ['Perawatan', 'purple'], RUNNING: ['Berjalan', 'purple'], DITAWARKAN: ['Ditawarkan', 'purple'],
  PENDING: ['Menunggu', 'warning'], MENUNGGU: ['Menunggu', 'warning'], DRAFT: ['Draf', 'warning'], PAUSED: ['Dijeda', 'warning'],
  PARTIALLY_PAID: ['Dibayar sebagian', 'warning'], DEPOSIT_PAID: ['DP dibayar', 'warning'], UNPAID: ['Belum bayar', 'warning'], PENDING_PAYMENT: ['Belum bayar', 'warning'],
  PENDING_APPROVAL: ['Menunggu persetujuan', 'warning'], SUBMITTED: ['Menunggu persetujuan', 'warning'], MEDIUM: ['Sedang', 'warning'], MAINTENANCE: ['Perbaikan', 'warning'],
  OFF: ['Libur', 'warning'], CUTI: ['Cuti', 'warning'], IZIN: ['Izin', 'warning'], SAKIT: ['Sakit', 'warning'],
  PARTIALLY_REFUNDED: ['Dikembalikan sebagian', 'danger'], REFUNDED: ['Dikembalikan', 'danger'], CANCELLED: ['Dibatalkan', 'danger'], DIBATALKAN: ['Dibatalkan', 'danger'],
  KEDALUWARSA: ['Kedaluwarsa', 'danger'], NO_SHOW: ['Tidak datang', 'danger'], ABORTED: ['Dihentikan', 'danger'], ABANDONED: ['Pergi sebelum mulai', 'danger'],
  REJECTED: ['Ditolak', 'danger'], DITOLAK: ['Ditolak', 'danger'], REVERSED: ['Dibalik', 'danger'], REVOKED: ['Akses dicabut', 'danger'],
  INACTIVE: ['Nonaktif', 'danger'], FLAGGED: ['Perlu diperiksa', 'danger'], HIGH: ['Tinggi', 'danger'], CRITICAL: ['Kritis', 'danger'],
};

export const statusLabel = (status?: string | null) => STATUS[(status || '').toUpperCase()]?.[0] || status || '-';

export function StatusBadge({ status }: { status?: string | null }) {
  return <span className={`chip chip-${STATUS[(status || '').toUpperCase()]?.[1] || 'info'}`}>{statusLabel(status)}</span>;
}

export function KpiGrid({ children }: { children: React.ReactNode }) {
  return (
    <div
      style={{
        display: 'grid',
        gridTemplateColumns: 'repeat(auto-fit, minmax(220px, 1fr))',
        gap: 14,
        marginBottom: 16,
      }}
    >
      {children}
    </div>
  );
}

export function KpiCard({
  label,
  value,
  hint,
  icon,
}: {
  label: string;
  value: string | number;
  hint?: string;
  icon?: React.ReactNode;
}) {
  return (
    <div className="erp-card" style={{ padding: '14px 16px' }}>
      <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 8 }}>
        <span
          style={{
            fontSize: 11,
            fontWeight: 700,
            color: 'var(--text-sub)',
            textTransform: 'uppercase',
            letterSpacing: '0.4px',
          }}
        >
          {label}
        </span>
        {icon && (
          <span
            style={{
              width: 30,
              height: 30,
              borderRadius: 8,
              background: 'var(--brand-light)',
              color: 'var(--brand)',
              display: 'inline-flex',
              alignItems: 'center',
              justifyContent: 'center',
              flexShrink: 0,
            }}
          >
            {icon}
          </span>
        )}
      </div>
      <div
        style={{
          fontSize: 22,
          fontWeight: 800,
          color: 'var(--text-main)',
          marginTop: 6,
          lineHeight: 1.2,
        }}
      >
        {value}
      </div>
      {hint && (
        <div
          style={{
            fontSize: 11,
            color: 'var(--text-sub)',
            marginTop: 4,
            fontWeight: 500,
          }}
        >
          {hint}
        </div>
      )}
    </div>
  );
}

export function FeedbackBanner({
  error,
  success,
  onClear,
}: {
  error?: string | null;
  success?: string | null;
  onClear?: () => void;
}) {
  if (!error && !success) return null;
  return (
    <>
      {error && (
        <div
          className="erp-card"
          style={{
            marginBottom: 16,
            padding: '10px 14px',
            borderColor: 'var(--danger)',
            background: 'var(--danger-light)',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'space-between',
            gap: 12,
          }}
        >
          <div style={{ display: 'flex', alignItems: 'center', gap: 8, fontSize: 12.5, fontWeight: 600, color: 'var(--danger)' }}>
            <AlertCircle size={15} />
            <span>{error}</span>
          </div>
          {onClear && (
            <button type="button" onClick={onClear} className="erp-btn-icon erp-btn-icon-sm" title="Tutup">
              <X size={13} />
            </button>
          )}
        </div>
      )}
      <div className={`erp-toast ${error ? 'error' : 'success'}`}>
        {error ? <AlertCircle size={16} /> : <CheckCircle2 size={16} />}
        <span className="erp-toast-message">{error || success}</span>
        {onClear && (
          <button
            type="button"
            onClick={onClear}
            style={{ color: '#ffffff', opacity: 0.85, flexShrink: 0 }}
            aria-label="Tutup"
          >
            <X size={14} />
          </button>
        )}
      </div>
    </>
  );
}

export function SearchFilterBar({
  search,
  onSearchChange,
  placeholder = 'Cari data...',
  children,
}: {
  search: string;
  onSearchChange: (val: string) => void;
  placeholder?: string;
  children?: React.ReactNode;
}) {
  return (
    <div
      className="erp-card"
      style={{
        padding: '12px 16px',
        marginBottom: 16,
        display: 'flex',
        gap: 12,
        alignItems: 'center',
        flexWrap: 'wrap',
      }}
    >
      <div style={{ flex: 1, position: 'relative', minWidth: 220 }}>
        <Search
          size={14}
          style={{
            position: 'absolute',
            left: 12,
            top: '50%',
            transform: 'translateY(-50%)',
            color: 'var(--text-faint)',
            pointerEvents: 'none',
          }}
        />
        <input
          className="erp-input"
          style={{ paddingLeft: 34, fontSize: 12.5 }}
          placeholder={placeholder}
          value={search}
          onChange={(e) => onSearchChange(e.target.value)}
        />
      </div>
      {children}
    </div>
  );
}

export function SectionCard({
  title,
  subtitle,
  icon,
  action,
  footer,
  flushTable = false,
  children,
}: {
  title: string;
  subtitle?: string;
  icon?: React.ReactNode;
  action?: React.ReactNode;
  footer?: React.ReactNode;
  flushTable?: boolean;
  children: React.ReactNode;
}) {
  return (
    <div className="erp-card" style={{ overflow: 'hidden', display: 'flex', flexDirection: 'column' }}>
      <div
        className="erp-card-header"
        style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 12, flexWrap: 'wrap' }}
      >
        <div>
          <div className="erp-card-label">
            {icon}
            <span>{title}</span>
          </div>
          {subtitle && (
            <div style={{ fontSize: 11, color: 'var(--text-sub)', marginTop: 2 }}>{subtitle}</div>
          )}
        </div>
        {action && <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>{action}</div>}
      </div>
      <div style={flushTable ? { overflowX: 'auto' } : { padding: 16 }}>{children}</div>
      {footer && <div className="erp-card-footer">{footer}</div>}
    </div>
  );
}

export function SimpleModal({
  open,
  title,
  onClose,
  variant = 'modal',
  width = 560,
  children,
}: {
  open: boolean;
  title: string;
  onClose: () => void;
  variant?: 'modal' | 'drawer';
  width?: number;
  children: React.ReactNode;
}) {
  if (!open) return null;

  if (variant === 'drawer') {
    return (
      <div className="erp-drawer-overlay" onClick={onClose}>
        <div
          className="erp-drawer"
          style={{ width: '100%', minWidth: 0, maxWidth: 540 }}
          onClick={(e) => e.stopPropagation()}
        >
          <div className="erp-drawer-header">
            <div className="erp-modal-title">{title}</div>
            <button type="button" onClick={onClose} className="erp-drawer-close" title="Tutup Formulir">
              <X size={16} />
            </button>
          </div>
          <div className="erp-drawer-body">{children}</div>
        </div>
      </div>
    );
  }

  return (
    <div className="erp-overlay" onClick={onClose}>
      <div className="erp-modal" style={{ maxWidth: width }} onClick={(e) => e.stopPropagation()}>
        <div className="erp-modal-header">
          <div className="erp-modal-title">{title}</div>
          <button type="button" onClick={onClose} className="erp-modal-close" title="Tutup Modal">
            <X size={16} />
          </button>
        </div>
        <div className="erp-modal-body">{children}</div>
      </div>
    </div>
  );
}

export function ErpField({
  label,
  hint,
  children,
}: {
  label: string;
  hint?: string;
  children: React.ReactNode;
}) {
  return (
    <div className="erp-field">
      <label className="erp-label">{label}</label>
      {children}
      {hint && <span className="erp-hint">{hint}</span>}
    </div>
  );
}

export function EmptyState({ message }: { message: string }) {
  return (
    <div className="erp-empty" style={{ minHeight: 160, padding: 24, textAlign: 'center', fontSize: 12.5 }}>
      {message}
    </div>
  );
}

export function TherapistAvatar({
  name,
  avatarUrl,
  size = 34,
}: {
  name?: string | null;
  avatarUrl?: string | null;
  size?: number;
}) {
  const parts = (name || 'ST').trim().split(/\s+/).filter(Boolean);
  const initials = ((parts[0]?.[0] || '') + (parts[1]?.[0] || '')).toUpperCase() || 'ST';
  const avatarSrc = resolveProfileAvatar(avatarUrl);
  if (avatarSrc) {
    return (
      <img
        src={avatarSrc}
        alt={name || 'Avatar'}
        width={size}
        height={size}
        style={{
          width: size,
          height: size,
          borderRadius: '9999px',
          objectFit: 'cover',
          border: '1px solid var(--border)',
          flexShrink: 0,
          background: 'var(--brand-light)',
        }}
      />
    );
  }
  return (
    <span
      style={{
        width: size,
        height: size,
        borderRadius: '9999px',
        background: 'var(--brand-light)',
        color: 'var(--brand)',
        border: '1px solid var(--border)',
        display: 'inline-flex',
        alignItems: 'center',
        justifyContent: 'center',
        fontSize: Math.max(10, Math.round(size * 0.36)),
        fontWeight: 700,
        flexShrink: 0,
      }}
    >
      {initials}
    </span>
  );
}

export function fileToAvatarDataUrl(file: File, maxSize = 192): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onerror = () => reject(new Error('Gagal membaca file foto.'));
    reader.onload = () => {
      const img = new Image();
      img.onerror = () => reject(new Error('Format gambar tidak didukung.'));
      img.onload = () => {
        const scale = Math.min(1, maxSize / Math.max(img.width, img.height));
        const w = Math.max(1, Math.round(img.width * scale));
        const h = Math.max(1, Math.round(img.height * scale));
        const canvas = document.createElement('canvas');
        canvas.width = w;
        canvas.height = h;
        const ctx = canvas.getContext('2d');
        if (!ctx) {
          resolve(String(reader.result));
          return;
        }
        ctx.drawImage(img, 0, 0, w, h);
        resolve(canvas.toDataURL('image/jpeg', 0.85));
      };
      img.src = String(reader.result);
    };
    reader.readAsDataURL(file);
  });
}

export const inputCls = 'erp-input';
export const selectCls = 'erp-select';
export const btnPrimaryCls = 'erp-btn erp-btn-primary';
export const btnSecondaryCls = 'erp-btn erp-btn-secondary';
export const btnDangerCls = 'erp-btn erp-btn-danger';
export const btnSmPrimaryCls = 'erp-btn erp-btn-primary erp-btn-sm';
export const btnSmSecondaryCls = 'erp-btn erp-btn-secondary erp-btn-sm';
export const btnSmDangerCls = 'erp-btn erp-btn-danger erp-btn-sm';
export const btnIconCls = 'erp-btn-icon';

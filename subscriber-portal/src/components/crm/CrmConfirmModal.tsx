'use client';

import React from 'react';
import { X, AlertTriangle, Info, CheckCircle2, Trash2 } from 'lucide-react';

export interface CrmConfirmModalProps {
  isOpen: boolean;
  onClose: () => void;
  onConfirm: () => void | Promise<void>;
  title?: string;
  message: string | React.ReactNode;
  confirmText?: string;
  cancelText?: string;
  type?: 'danger' | 'warning' | 'info' | 'primary';
  loading?: boolean;
}

export default function CrmConfirmModal({
  isOpen,
  onClose,
  onConfirm,
  title,
  message,
  confirmText = 'Ya, Lanjutkan',
  cancelText = 'Batal',
  type = 'danger',
  loading = false,
}: CrmConfirmModalProps) {
  if (!isOpen) return null;

  const defaultTitle =
    type === 'danger'
      ? 'Konfirmasi Hapus'
      : type === 'warning'
      ? 'Peringatan'
      : 'Konfirmasi';

  const finalTitle = title || defaultTitle;

  const renderIcon = () => {
    switch (type) {
      case 'danger':
        return <Trash2 size={18} style={{ color: '#dc2626' }} />;
      case 'warning':
        return <AlertTriangle size={18} style={{ color: '#d97706' }} />;
      case 'info':
        return <Info size={18} style={{ color: '#2563eb' }} />;
      case 'primary':
      default:
        return <CheckCircle2 size={18} style={{ color: '#16a34a' }} />;
    }
  };

  const getConfirmBtnStyle = () => {
    switch (type) {
      case 'danger':
        return { background: '#dc2626', color: '#ffffff' };
      case 'warning':
        return { background: '#d97706', color: '#ffffff' };
      case 'info':
      case 'primary':
      default:
        return { background: 'var(--brand, #2563eb)', color: '#ffffff' };
    }
  };

  return (
    <div className="erp-overlay" onClick={e => e.target === e.currentTarget && !loading && onClose()}>
      <div className="erp-modal" style={{ maxWidth: 440 }} onClick={e => e.stopPropagation()}>
        <div className="erp-modal-header">
          <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
            {renderIcon()}
            <span className="erp-modal-title">{finalTitle}</span>
          </div>
          <button
            className="erp-btn-icon"
            onClick={onClose}
            disabled={loading}
            aria-label="Tutup"
          >
            <X size={16} />
          </button>
        </div>
        <div className="erp-modal-body">
          {typeof message === 'string' ? (
            <p style={{ fontSize: 13, color: 'var(--text-main)', lineHeight: 1.5 }}>
              {message}
            </p>
          ) : (
            message
          )}
        </div>
        <div className="erp-modal-footer">
          <button
            type="button"
            className="erp-btn"
            onClick={onClose}
            disabled={loading}
          >
            {cancelText}
          </button>
          <button
            type="button"
            className="erp-btn"
            style={getConfirmBtnStyle()}
            onClick={onConfirm}
            disabled={loading}
          >
            {loading ? 'Memproses...' : confirmText}
          </button>
        </div>
      </div>
    </div>
  );
}

'use client';

import React, { useEffect, useState } from 'react';
import { createPortal } from 'react-dom';
import styles from './DashboardSliderDrawer.module.css';

export interface DashboardSliderDrawerProps {
  isOpen: boolean;
  onClose: () => void;
  title: string;
  subtitle?: string;
  badge?: React.ReactNode;
  headerActions?: React.ReactNode;
  bodyStyle?: React.CSSProperties;
  children: React.ReactNode;
}

export default function DashboardSliderDrawer({
  isOpen,
  onClose,
  title,
  subtitle,
  badge,
  headerActions,
  bodyStyle,
  children,
}: DashboardSliderDrawerProps) {
  const [mounted, setMounted] = useState(false);

  useEffect(() => {
    setMounted(true);
  }, []);

  // Handle ESC key and body scroll locking
  useEffect(() => {
    if (!isOpen) return;

    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        onClose();
      }
    };

    window.addEventListener('keydown', handleKeyDown);
    const originalOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';

    return () => {
      window.removeEventListener('keydown', handleKeyDown);
      document.body.style.overflow = originalOverflow;
    };
  }, [isOpen, onClose]);

  if (!mounted || !isOpen) return null;

  return createPortal(
    <>
      <div className={styles.backdrop} onClick={onClose} aria-label="Tutup Slider" />
      <div
        className={styles.drawer}
        role="dialog"
        aria-modal="true"
        aria-label={title}
      >
        <div className={styles.header}>
          <div className={styles.titleArea}>
            <div className={styles.titleRow}>
              <h2 className={styles.title}>{title}</h2>
              {badge || <span className={styles.badge}>Tampilan Diperbesar 95%</span>}
            </div>
            {subtitle && <p className={styles.subtitle}>{subtitle}</p>}
          </div>

          <div className={styles.actions}>
            {headerActions}
            <button
              type="button"
              className={styles.closeBtn}
              onClick={onClose}
              title="Tutup (ESC)"
            >
              Tutup
            </button>
          </div>
        </div>

        <div className={styles.body} style={bodyStyle}>
          {children}
        </div>
      </div>
    </>,
    document.body
  );
}

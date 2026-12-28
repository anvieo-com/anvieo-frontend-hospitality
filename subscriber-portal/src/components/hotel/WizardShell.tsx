'use client';

import React from 'react';
import { ArrowLeft, ArrowRight, Check, X, type LucideIcon } from 'lucide-react';
import styles from './WizardShell.module.css';

export interface WizardStepInfo { title: string; desc: string }

/**
 * Kerangka bersama wizard Walk In, Reservasi, dan Booking Grup: lebar 80% layar, langkah di kiri,
 * tombol di bawah. Klik di luar jendela tidak menutupnya, supaya isian tidak hilang tanpa sengaja,
 * dan langkah yang belum dilewati tidak bisa dilompati.
 */
export default function WizardShell({ icon: Icon, title, steps, step, onStep, onNext, nextBlocked, finish, onClose, zIndex, children }: {
  icon: LucideIcon;
  title: string;
  steps: WizardStepInfo[];
  step: number;
  onStep: (step: number) => void;
  onNext: () => void;
  /** Alasan langkah ini belum bisa dilanjutkan */
  nextBlocked?: string;
  /** Tombol di langkah terakhir */
  finish: React.ReactNode;
  onClose: () => void;
  zIndex: number;
  children: React.ReactNode;
}) {
  return (
    <div className="erp-overlay" style={{ zIndex }}>
      <div className={`erp-modal ${styles.shell}`} role="dialog" aria-label={title}>
        <div className="erp-modal-header">
          <div className={styles.heading}>
            <span className={styles.headingIcon}><Icon size={18} /></span>
            <div>
              <div className="erp-modal-title">{title}</div>
              <div className={styles.sub}>Langkah {step} dari {steps.length}: {steps[step - 1]?.desc}</div>
            </div>
          </div>
          <button type="button" className="erp-modal-close" onClick={onClose} title="Tutup"><X size={16} /></button>
        </div>

        <div className={styles.main}>
          <nav className={styles.steps} aria-label="Langkah">
            {steps.map((s, i) => {
              const number = i + 1;
              const done = number < step;
              return (
                <button
                  key={s.title} type="button" disabled={number > step} onClick={() => { if (done) onStep(number); }}
                  aria-current={number === step ? 'step' : undefined}
                  className={`${styles.step} ${number === step ? styles.active : done ? styles.done : ''}`}
                >
                  <span className={styles.number}>{done ? <Check size={13} /> : number}</span>
                  <span className={styles.stepText}>
                    <strong>{s.title}</strong>
                    <span>{s.desc}</span>
                  </span>
                </button>
              );
            })}
          </nav>
          <div className={styles.body}>{children}</div>
        </div>

        <div className={`erp-modal-footer ${styles.footer}`}>
          <button type="button" className="erp-btn" onClick={onClose}>Batal</button>
          <div className={styles.actions}>
            {nextBlocked && <span className={styles.hint}>{nextBlocked}</span>}
            {step > 1 && (
              <button type="button" className="erp-btn" onClick={() => onStep(step - 1)}><ArrowLeft size={14} /> Kembali</button>
            )}
            {step < steps.length ? (
              <button type="button" className="erp-btn erp-btn-primary" disabled={Boolean(nextBlocked)} onClick={onNext}>
                Lanjut <ArrowRight size={14} />
              </button>
            ) : finish}
          </div>
        </div>
      </div>
    </div>
  );
}

import React from 'react';
import styles from './stay-view.module.css';

/**
 * Route loading fallback khusus Stay View.
 * Menggunakan kartu loader dengan progress bar garis tanpa animasi ikon berputar.
 */
export default function StayViewLoading() {
  return (
    <div className={styles.loaderOverlay}>
      <div className={styles.loaderCard}>
        <div className={styles.loaderTopBar} />

        <div style={{ display: 'flex', flexDirection: 'column', gap: 6, paddingTop: 6 }}>
          <h3 style={{ margin: 0, fontSize: 16, fontWeight: 700, color: 'var(--text-main)' }}>
            Memuat Data Operasional Hotel
          </h3>
          <p style={{ margin: 0, fontSize: 12, color: 'var(--text-sub)', lineHeight: 1.4 }}>
            Menyelaraskan 100 kamar, jadwal reservasi, dan denah lantai...
          </p>
        </div>

        <div style={{ display: 'flex', alignItems: 'center', gap: 6, flexWrap: 'wrap', justifyContent: 'center' }}>
          <span className="chip chip-info" style={{ fontSize: 10, padding: '2px 8px', borderRadius: 12 }}>
            100 Kamar Aktif
          </span>
          <span className="chip chip-neutral" style={{ fontSize: 10, padding: '2px 8px', borderRadius: 12 }}>
            Timeline Kalender
          </span>
        </div>

        <div className={styles.loaderProgressBar}>
          <div className={styles.loaderProgressTrack} />
        </div>
      </div>
    </div>
  );
}

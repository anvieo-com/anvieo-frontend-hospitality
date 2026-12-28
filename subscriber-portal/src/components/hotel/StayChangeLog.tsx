'use client';

import React, { useEffect, useMemo, useState } from 'react';
import { ArrowRight, History, X } from 'lucide-react';
import { api, apiErrorMessage } from '@/lib/api';
import styles from './StayChangeLog.module.css';

interface LogRow {
  id: string;
  action: string;
  action_label?: string;
  /** Nama isian bila baris ini perubahan satu isian; `details`, nilai lama, dan nilai barunya sudah siap dibaca */
  field?: string | null;
  details?: string;
  old_value?: string | null;
  new_value?: string | null;
  performed_by?: string;
  performed_at?: string;
}
interface Entry { row: LogRow; edits: LogRow[] }

const PAGE_SIZE = 100;
const RED = ['CHECK_OUT', 'VOID_RESERVATION', 'CANCEL_RESERVATION', 'MARK_NO_SHOW'];
const GREEN = ['CHECK_IN', 'CREATE_RESERVATION'];
const toneOf = (action: string) => (RED.includes(action) ? styles.red : GREEN.includes(action) ? styles.green : styles.blue);
const time = (value?: string) => (value ? new Date(value).getTime() : 0);
const shownTime = (value?: string) => (value
  ? new Date(value).toLocaleString('id-ID', { day: '2-digit', month: 'short', year: 'numeric', hour: '2-digit', minute: '2-digit' })
  : '-');

/** Log lama mencatat pilihan kosong ("Select") yang ikut tersimpan; nilainya tidak berubah, jadi tidak ditampilkan. */
const unchanged = (row: LogRow) => Boolean(row.field) && (row.old_value || '—') === (row.new_value || '—');

/** Isian yang diubah dalam satu kali simpan digabung menjadi satu catatan. */
const groupEdits = (rows: LogRow[]): Entry[] => {
  const entries: Entry[] = [];
  for (const row of rows) {
    const last = entries[entries.length - 1];
    if (row.field && last?.edits.length && last.row.performed_by === row.performed_by
      && Math.abs(time(last.edits[last.edits.length - 1].performed_at) - time(row.performed_at)) < 1000) last.edits.push(row);
    else entries.push({ row, edits: row.field ? [row] : [] });
  }
  return entries;
};

/** Riwayat sebuah reservasi: siapa, kapan, dan isian apa yang berubah dari apa menjadi apa. */
export default function StayChangeLog({ reservationId, title, onClose }: { reservationId: string; title?: string; onClose: () => void }) {
  const [rows, setRows] = useState<LogRow[] | null>(null);
  const [pages, setPages] = useState(1);
  const [page, setPage] = useState(1);
  const [error, setError] = useState('');
  const [person, setPerson] = useState('');
  const [editsOnly, setEditsOnly] = useState(false);

  useEffect(() => {
    let open = true;
    api.get<{ data?: LogRow[]; total_pages?: number }>(`/hotel/stay-audit-logs?limit=${PAGE_SIZE}&page=${page}&reservation_id=${reservationId}`)
      .then(res => {
        if (!open) return;
        setRows(prev => (page === 1 ? [] : prev || []).concat(res?.data || []));
        setPages(res?.total_pages || 1);
      })
      .catch(e => {
        if (!open) return;
        setRows(prev => prev || []);
        setError(apiErrorMessage(e, 'Riwayat perubahan gagal dimuat.'));
      });
    return () => { open = false; };
  }, [reservationId, page]);

  const people = useMemo(() => [...new Set((rows || []).map(r => r.performed_by || 'System'))].sort(), [rows]);
  const shown = useMemo(() => groupEdits((rows || []).filter(row => !unchanged(row))).filter(({ row, edits }) =>
    (!person || (row.performed_by || 'System') === person) && (!editsOnly || edits.length > 0)
  ), [rows, person, editsOnly]);

  return (
    <div className="erp-overlay" style={{ zIndex: 121000 }} onClick={onClose}>
      <div className="erp-modal" role="dialog" aria-label="Log perubahan reservasi" style={{ maxWidth: 860 }} onClick={e => e.stopPropagation()}>
        <div className="erp-modal-header">
          <span className="erp-modal-title" style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
            <History size={18} color="var(--brand)" /> Log Perubahan{title ? ` · ${title}` : ''}
          </span>
          <button type="button" className="erp-modal-close" aria-label="Tutup" onClick={onClose}><X size={16} /></button>
        </div>
        <div className={styles.filters}>
          <select className="erp-select" aria-label="Petugas" value={person} onChange={e => setPerson(e.target.value)} style={{ width: 220 }}>
            <option value="">Semua petugas</option>
            {people.map(name => <option key={name} value={name}>{name}</option>)}
          </select>
          <label className={styles.check}>
            <input type="checkbox" checked={editsOnly} onChange={e => setEditsOnly(e.target.checked)} /> Hanya perubahan data
          </label>
          <span className={styles.count}>{shown.length} catatan</span>
        </div>
        <div className={styles.body}>
          {rows === null && <p className={styles.empty}>Memuat riwayat...</p>}
          {error && <p className={styles.empty} role="alert">{error}</p>}
          {rows !== null && !error && shown.length === 0 && <p className={styles.empty}>Belum ada catatan.</p>}
          {shown.map(({ row, edits }) => (
            <article key={row.id} className={`${styles.entry} ${toneOf(row.action)}`}>
              <header>
                <strong>{row.action_label || row.action}</strong>
                <span>{row.performed_by || 'System'} · {shownTime(row.performed_at)}</span>
              </header>
              {edits.length > 0 ? (
                <table>
                  <thead><tr><th>Isian</th><th>Sebelum</th><th aria-hidden /><th>Sesudah</th></tr></thead>
                  <tbody>
                    {edits.map(edit => (
                      <tr key={edit.id}>
                        <td>{edit.details}</td>
                        <td className={styles.old}>{edit.old_value || '—'}</td>
                        <td><ArrowRight size={12} aria-hidden /></td>
                        <td className={styles.new}>{edit.new_value || '—'}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              ) : (
                <>
                  {row.details && <p>{row.details}</p>}
                  {(row.old_value || row.new_value) && <p className={styles.sub}>{[row.old_value, row.new_value].filter(Boolean).join(' → ')}</p>}
                </>
              )}
            </article>
          ))}
          {page < pages && <button type="button" className="erp-btn" onClick={() => setPage(page + 1)}>Muat catatan sebelumnya</button>}
        </div>
        <div className={styles.foot}>
          <button type="button" className="erp-btn" onClick={onClose}>Tutup</button>
        </div>
      </div>
    </div>
  );
}

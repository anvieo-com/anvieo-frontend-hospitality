'use client';

import React, { useEffect, useState } from 'react';
import { X } from 'lucide-react';
import { api, apiErrorMessage } from '@/lib/api';

interface Draft {
  configured: boolean;
  to: string;
  subject: string;
  text: string;
}

interface Props {
  reservationId: string;
  onClose: () => void;
  onSent: (message: string) => void;
}

/** Kirim voucher reservasi lewat email hotel. Isinya disusun server dari data reservasi. */
export default function VoucherEmailModal({ reservationId, onClose, onSent }: Props) {
  const [draft, setDraft] = useState<Draft | null>(null);
  const [to, setTo] = useState('');
  const [subject, setSubject] = useState('');
  const [note, setNote] = useState('');
  const [error, setError] = useState('');
  const [sending, setSending] = useState(false);

  useEffect(() => {
    let active = true;
    api.get<Draft>(`/hotel/reservations/${reservationId}/voucher-email`)
      .then((d) => {
        if (!active) return;
        setDraft(d);
        setTo(d.to || '');
        setSubject(d.subject);
      })
      .catch((e) => active && setError(apiErrorMessage(e, 'Isi voucher tidak dapat dimuat.')));
    return () => { active = false; };
  }, [reservationId]);

  const body = draft ? (note.trim() ? `${draft.text}\n\n${note.trim()}` : draft.text) : '';

  const send = async () => {
    setSending(true);
    setError('');
    try {
      await api.post(`/hotel/reservations/${reservationId}/voucher-email`, { to: to.trim(), subject, note: note.trim() || undefined });
      onSent(`Voucher terkirim ke ${to.trim()}.`);
      onClose();
    } catch (e) {
      setError(apiErrorMessage(e, 'Email tidak terkirim.'));
    } finally {
      setSending(false);
    }
  };

  return (
    <div className="erp-overlay" style={{ zIndex: 126000 }} onClick={onClose}>
      <div className="erp-modal" style={{ maxWidth: 560 }} onClick={(e) => e.stopPropagation()}>
        <div className="erp-modal-header">
          <div className="erp-modal-title">Kirim Voucher lewat Email</div>
          <button type="button" className="erp-modal-close" onClick={onClose} aria-label="Tutup"><X size={16} /></button>
        </div>
        <div className="erp-modal-body" style={{ padding: 20, display: 'flex', flexDirection: 'column', gap: 12, maxHeight: '65vh', overflowY: 'auto' }}>
          {draft && !draft.configured && (
            <div style={{ fontSize: 12.5, color: 'var(--danger)' }}>
              Email server belum diatur, jadi voucher belum bisa dikirim dari sini. Buka lewat aplikasi email Anda, atau minta administrator mengisi pengaturan SMTP.
            </div>
          )}
          <div className="erp-field">
            <label className="erp-label" htmlFor="voucher-to">Email Tamu *</label>
            <input id="voucher-to" type="email" className="erp-input" value={to} onChange={(e) => setTo(e.target.value)} />
          </div>
          <div className="erp-field">
            <label className="erp-label" htmlFor="voucher-subject">Subjek</label>
            <input id="voucher-subject" className="erp-input" value={subject} onChange={(e) => setSubject(e.target.value)} />
          </div>
          <div className="erp-field">
            <label className="erp-label" htmlFor="voucher-note">Catatan Tambahan</label>
            <textarea id="voucher-note" className="erp-input" rows={2} value={note} onChange={(e) => setNote(e.target.value)} />
          </div>
          <pre style={{ margin: 0, padding: 12, fontSize: 12, whiteSpace: 'pre-wrap', border: '1px solid var(--border)', borderRadius: 6 }}>
            {body || (error ? '' : 'Memuat...')}
          </pre>
          {error && <div style={{ fontSize: 12.5, color: 'var(--danger)' }}>{error}</div>}
        </div>
        <div className="erp-modal-footer">
          <button type="button" className="erp-btn" onClick={onClose}>Tutup</button>
          {draft && !draft.configured ? (
            <a
              className="erp-btn erp-btn-primary"
              href={`mailto:${encodeURIComponent(to.trim())}?subject=${encodeURIComponent(subject)}&body=${encodeURIComponent(body)}`}
            >
              Buka Aplikasi Email
            </a>
          ) : (
            <button type="button" className="erp-btn erp-btn-primary" disabled={!draft || !to.trim() || sending} onClick={send}>
              {sending ? 'Mengirim...' : 'Kirim'}
            </button>
          )}
        </div>
      </div>
    </div>
  );
}

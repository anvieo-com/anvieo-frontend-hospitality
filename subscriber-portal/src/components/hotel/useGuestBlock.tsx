'use client';

import React, { useCallback, useRef, useState } from 'react';
import { ShieldAlert, X } from 'lucide-react';
import { api, apiErrorMessage } from '@/lib/api';

const MIN_NOTE = 10;

/**
 * Menyimpan reservasi atau check-in yang mungkin tertahan daftar hitam (DNR).
 * Status 428 dari server berarti boleh dilanjutkan dengan catatan; penolakan lain diteruskan ke pemanggil.
 */
export function useGuestBlock(zIndex = 130000) {
  const [question, setQuestion] = useState<string | null>(null);
  const [note, setNote] = useState('');
  const answer = useRef<((note: string | null) => void) | null>(null);

  const send = useCallback(async <T = any,>(method: 'post' | 'patch', url: string, body: Record<string, unknown>): Promise<T> => {
    try {
      return await api[method]<T>(url, body);
    } catch (e) {
      if (!(e instanceof Error) || !e.message.startsWith('428')) throw e;
      setNote('');
      setQuestion(apiErrorMessage(e, 'Tamu ini cocok dengan catatan daftar hitam.'));
      const reply = await new Promise<string | null>(resolve => { answer.current = resolve; });
      setQuestion(null);
      if (!reply) throw new Error('Dibatalkan. Tamu ini belum diproses karena cocok dengan catatan daftar hitam.');
      return api[method]<T>(url, { ...body, guest_block_note: reply });
    }
  }, []);

  const post = useCallback(<T = any,>(url: string, body: Record<string, unknown>) => send<T>('post', url, body), [send]);
  const patch = useCallback(<T = any,>(url: string, body: Record<string, unknown>) => send<T>('patch', url, body), [send]);

  const close = (value: string | null) => {
    answer.current?.(value);
    answer.current = null;
  };

  const dialog = question && (
    <div className="erp-overlay" style={{ zIndex }}>
      <div className="erp-modal" style={{ maxWidth: 480 }} onClick={e => e.stopPropagation()}>
        <div className="erp-modal-header">
          <div className="erp-modal-title" style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
            <ShieldAlert size={16} color="#d97706" /> Periksa Daftar Hitam
          </div>
          <button type="button" className="erp-modal-close" aria-label="Tutup" onClick={() => close(null)}><X size={16} /></button>
        </div>
        <div className="erp-modal-body" style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
          <div style={{ fontSize: 13, lineHeight: 1.5 }}>{question}</div>
          <div className="erp-field">
            <label className="erp-label" htmlFor="guest-block-note">Catatan *</label>
            <textarea
              id="guest-block-note"
              className="erp-input"
              rows={3}
              autoFocus
              value={note}
              placeholder="Contoh: KTP sudah dicocokkan, bukan orang yang sama"
              onChange={e => setNote(e.target.value)}
              style={{ height: 76, padding: 8 }}
            />
          </div>
          <div style={{ fontSize: 11, color: 'var(--text-sub)' }}>Catatan dan nama petugas masuk ke jejak audit reservasi.</div>
        </div>
        <div className="erp-modal-footer">
          <button type="button" className="erp-btn" onClick={() => close(null)}>Batal</button>
          <button type="button" className="erp-btn erp-btn-primary" disabled={note.trim().length < MIN_NOTE} onClick={() => close(note.trim())}>
            Lanjutkan
          </button>
        </div>
      </div>
    </div>
  );

  return { post, patch, dialog };
}

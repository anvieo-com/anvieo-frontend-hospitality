'use client';

import React, { useCallback, useEffect, useState } from 'react';
import { X } from 'lucide-react';
import { api, apiErrorMessage } from '@/lib/api';

interface KeyCard {
  id: string;
  card_uid: string;
  valid_until: string;
  status: 'active' | 'expired' | 'returned' | 'lost';
  issued_by: string | null;
  needs_update: boolean;
}

interface Props {
  reservationId: string;
  roomNumber: string;
  guestName: string;
  inHouse: boolean;
  canUpdate?: boolean;
  onClose: () => void;
}

const STATUS: Record<KeyCard['status'], { label: string; chip: string }> = {
  active: { label: 'Aktif', chip: 'chip-success' },
  expired: { label: 'Berakhir, belum kembali', chip: 'chip-warning' },
  returned: { label: 'Dikembalikan', chip: '' },
  lost: { label: 'Hilang', chip: 'chip-danger' },
};

const when = (iso: string) =>
  new Date(iso).toLocaleString('id-ID', { day: '2-digit', month: 'short', year: 'numeric', hour: '2-digit', minute: '2-digit' });

/** Kartu kunci yang diserahkan ke tamu. Pengisian kode pintunya sendiri tetap di aplikasi bawaan encoder. */
export default function KeyCardModal({ reservationId, roomNumber, guestName, inHouse, canUpdate, onClose }: Props) {
  const [cards, setCards] = useState<KeyCard[] | null>(null);
  const [uid, setUid] = useState('');
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState<{ text: string; ok: boolean } | null>(null);

  const load = useCallback(async () => {
    try {
      setCards(await api.get<KeyCard[]>(`/hotel/key-cards?reservation_id=${reservationId}`));
    } catch (e) {
      setCards([]);
      setMessage({ text: apiErrorMessage(e, 'Daftar kartu tidak dapat dimuat.'), ok: false });
    }
  }, [reservationId]);

  // eslint-disable-next-line react-hooks/set-state-in-effect -- memuat daftar saat jendela dibuka
  useEffect(() => { void load(); }, [load]);

  const run = async (action: () => Promise<unknown>, done: string) => {
    setBusy(true);
    try {
      await action();
      setMessage({ text: done, ok: true });
      await load();
      return true;
    } catch (e) {
      setMessage({ text: apiErrorMessage(e, 'Server menolak perubahan ini.'), ok: false });
      return false;
    } finally {
      setBusy(false);
    }
  };

  const issue = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!uid.trim()) return;
    const saved = await run(
      () => api.post('/hotel/key-cards', { reservation_id: reservationId, card_uid: uid.trim() }),
      `Kartu ${uid.trim().toUpperCase()} dicatat untuk Kamar ${roomNumber}.`
    );
    if (saved) setUid('');
  };

  const close = (card: KeyCard, status: 'returned' | 'lost') =>
    run(
      () => api.post(`/hotel/key-cards/${card.id}/close`, { status }),
      status === 'lost'
        ? `Kartu ${card.card_uid} dicatat hilang. Matikan juga kartunya di aplikasi encoder.`
        : `Kartu ${card.card_uid} sudah diterima kembali.`
    );

  return (
    <div className="erp-overlay" style={{ zIndex: 10400 }} onClick={onClose}>
      <div className="erp-modal" style={{ maxWidth: 620 }} onClick={(e) => e.stopPropagation()}>
        <div className="erp-modal-header">
          <div className="erp-modal-title">Kartu Kunci Kamar {roomNumber}</div>
          <button type="button" className="erp-modal-close" onClick={onClose} aria-label="Tutup"><X size={16} /></button>
        </div>
        <div className="erp-modal-body" style={{ padding: 20, display: 'flex', flexDirection: 'column', gap: 14 }}>
          <div style={{ fontSize: 12.5, color: 'var(--text-sub)' }}>
            {guestName}. Isi kode pintunya di aplikasi bawaan encoder, lalu tempelkan kartu ke pembaca USB atau ketik nomornya di sini.
          </div>

          {inHouse ? (
            <form onSubmit={issue} style={{ display: 'flex', gap: 8, alignItems: 'flex-end' }}>
              <div className="erp-field" style={{ flex: 1 }}>
                <label className="erp-label" htmlFor="key-card-uid">Nomor Kartu (UID)</label>
                <input
                  id="key-card-uid" className="erp-input" autoFocus autoComplete="off" value={uid}
                  disabled={!canUpdate} onChange={(e) => setUid(e.target.value)}
                />
              </div>
              <button type="submit" className="erp-btn erp-btn-primary" disabled={busy || !canUpdate || !uid.trim()}>Serahkan Kartu</button>
            </form>
          ) : (
            <div style={{ fontSize: 12.5 }}>Kartu baru bisa diserahkan setelah tamu Check-In.</div>
          )}

          {message && <div style={{ fontSize: 12.5, color: message.ok ? 'var(--success)' : 'var(--danger)' }}>{message.text}</div>}

          <div style={{ overflowX: 'auto' }}>
            <table className="erp-table">
              <thead><tr><th>Nomor Kartu</th><th>Berlaku Sampai</th><th>Status</th><th>Aksi</th></tr></thead>
              <tbody>
                {!cards?.length && (
                  <tr><td colSpan={4} style={{ textAlign: 'center' }}>{cards ? 'Belum ada kartu yang diserahkan.' : 'Memuat...'}</td></tr>
                )}
                {cards?.map((card) => (
                  <tr key={card.id}>
                    <td>{card.card_uid}</td>
                    <td>
                      {when(card.valid_until)}
                      {card.needs_update && (
                        <div style={{ color: 'var(--danger)', fontSize: 11 }}>Masa inap berubah, program ulang kartu ini.</div>
                      )}
                    </td>
                    <td><span className={`chip ${STATUS[card.status].chip}`}>{STATUS[card.status].label}</span></td>
                    <td style={{ whiteSpace: 'nowrap' }}>
                      {(card.status === 'active' || card.status === 'expired') && (
                        <>
                          <button type="button" className="erp-btn" disabled={busy || !canUpdate} onClick={() => close(card, 'returned')}>Kembali</button>{' '}
                          <button type="button" className="erp-btn" disabled={busy || !canUpdate} onClick={() => close(card, 'lost')}>Hilang</button>
                        </>
                      )}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      </div>
    </div>
  );
}

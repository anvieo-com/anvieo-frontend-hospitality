'use client';

import React, { useEffect, useRef, useState } from 'react';
import { X } from 'lucide-react';
import { api, apiErrorMessage } from '@/lib/api';

export type ReleaseKind = 'cancelled' | 'no_show' | 'void';

export interface ReleaseTarget {
  id: string;
  reservation_no?: string;
  guest_name: string;
  room_number?: string | null;
  check_in_date?: string;
  check_out_date?: string;
  grand_total?: number;
}

export interface ReleaseResult {
  status: string;
  number: string;
  folio_no: string | null;
  deposit: number;
  fee: number;
  refunded: number;
  refunds: { method: string; amount: number }[];
  forfeited: number;
  collected: number;
  balance: number;
}

interface Props {
  kind: ReleaseKind;
  target: ReleaseTarget;
  canVoid?: boolean;
  onClose: () => void;
  onDone: (result: ReleaseResult, reason: string) => void;
}

/** Cara bayar yang dikenal jurnal hotel di server */
export const PAYMENT_METHODS = [
  { value: 'cash', label: 'Tunai' },
  { value: 'card', label: 'Kartu Debit / Kredit' },
  { value: 'qris', label: 'QRIS' },
  { value: 'transfer', label: 'Transfer Bank' },
];

const methodLabel = (method: string) => PAYMENT_METHODS.find((m) => m.value === method)?.label || method;
const rupiah = (n: number) => `Rp ${Number(n || 0).toLocaleString('id-ID')}`;

const TEXT: Record<ReleaseKind, { title: string; action: string; note: string; reasons: string[] }> = {
  cancelled: {
    title: 'Pembatalan Reservasi',
    action: 'Batalkan Reservasi',
    note: 'Kamarnya langsung bisa dijual lagi.',
    reasons: [
      'Permintaan Tamu', 'Perubahan Rencana Perjalanan', 'Kondisi Medis / Darurat',
      'Penerbangan / Transportasi Batal', 'Double Booking / Kesalahan Jadwal', 'Lainnya',
    ],
  },
  no_show: {
    title: 'Tandai No-Show',
    action: 'Tandai No-Show',
    note: 'Tamu tidak datang. Kamarnya langsung bisa dijual lagi.',
    reasons: ['Tamu tidak datang tanpa kabar', 'Tamu tidak bisa dihubungi', 'Tamu terlambat melewati batas', 'Lainnya'],
  },
  void: {
    title: 'Void Reservasi',
    action: 'Void Reservasi',
    note: 'Untuk reservasi yang salah dibuat. Tidak ada biaya, dan uang mukanya dikembalikan penuh.',
    reasons: [
      'Kesalahan Input Petugas Front Desk', 'Duplikasi Data Reservasi', 'Salah Pilih Kamar / Tanggal Fatal',
      'Reservasi Uji Coba / Training System', 'Lainnya',
    ],
  },
};

/** Batal, no-show, atau void beserta biaya dan pengembalian uang mukanya. Angkanya dihitung server. */
export default function ReleaseReservationModal({ kind, target, canVoid, onClose, onDone }: Props) {
  const text = TEXT[kind];
  const [reason, setReason] = useState(text.reasons[0]);
  const [notes, setNotes] = useState('');
  const [number, setNumber] = useState('');
  const [fee, setFee] = useState(0);
  const [remainder, setRemainder] = useState<'refund' | 'forfeit' | 'keep'>('refund');
  const [method, setMethod] = useState('');
  const [preview, setPreview] = useState<ReleaseResult | null>(null);
  const [error, setError] = useState('');
  const [saving, setSaving] = useState(false);
  const previewSeq = useRef(0);

  const request = { kind, reason, notes: notes.trim() || undefined, number: number.trim() || undefined, fee, remainder, method: method || undefined };

  useEffect(() => {
    const seq = ++previewSeq.current;
    setPreview(null);
    const timer = setTimeout(async () => {
      try {
        const result = await api.post<ReleaseResult>(`/hotel/reservations/${target.id}/release`, {
          kind, reason, fee, remainder, method: method || undefined, preview: true,
        });
        if (seq !== previewSeq.current) return;
        setPreview(result);
        setError('');
      } catch (e) {
        if (seq !== previewSeq.current) return;
        setError(apiErrorMessage(e, 'Hitungan biaya tidak dapat dimuat.'));
      }
    }, 250);
    return () => clearTimeout(timer);
  }, [target.id, kind, reason, fee, remainder, method]);

  const nights = Math.max(1, Math.round(
    (new Date(target.check_out_date || '').getTime() - new Date(target.check_in_date || '').getTime()) / 86400000
  ) || 1);
  const total = Math.round(Number(target.grand_total || 0));
  const deposit = preview?.deposit ?? 0;
  const hasRemainder = deposit > fee;
  const needsMethod = Boolean(preview) && (hasRemainder ? remainder === 'refund' : fee > deposit);

  const submit = async () => {
    setSaving(true);
    try {
      const result = await api.post<ReleaseResult>(`/hotel/reservations/${target.id}/release`, request);
      onDone(result, notes.trim() ? `${reason} (${notes.trim()})` : reason);
    } catch (e) {
      setError(apiErrorMessage(e, 'Server menolak perubahan ini. Data tidak berubah.'));
    } finally {
      setSaving(false);
    }
  };

  const summary: [string, string][] = preview
    ? [
        ['Uang muka tersimpan', rupiah(preview.deposit)],
        ...(kind === 'void' ? [] : [['Biaya', rupiah(preview.fee)] as [string, string]]),
        ...preview.refunds.map((r) => [`Dikembalikan (${methodLabel(r.method)})`, rupiah(r.amount)] as [string, string]),
        ...(preview.forfeited > 0 ? [['Uang muka hangus', rupiah(preview.forfeited)] as [string, string]] : []),
        ...(preview.collected > 0 ? [['Dibayar sekarang', rupiah(preview.collected)] as [string, string]] : []),
        ...(preview.balance > 0 ? [['Masih terutang', rupiah(preview.balance)] as [string, string]] : []),
        ...(preview.balance < 0 ? [['Tetap tersimpan di folio', rupiah(-preview.balance)] as [string, string]] : []),
      ]
    : [];

  return (
    <div className="erp-overlay" style={{ zIndex: 11200 }} onClick={onClose}>
      <div className="erp-modal" style={{ maxWidth: 520 }} onClick={(e) => e.stopPropagation()}>
        <div className="erp-modal-header">
          <div className="erp-modal-title">{text.title}</div>
          <button type="button" className="erp-modal-close" onClick={onClose} aria-label="Tutup">
            <X size={16} />
          </button>
        </div>

        <div className="erp-modal-body" style={{ display: 'flex', flexDirection: 'column', gap: 12, padding: 20, maxHeight: '65vh', overflowY: 'auto' }}>
          <div style={{ fontSize: 12.5 }}>
            <strong>{target.reservation_no}</strong> · {target.guest_name} · Kamar {target.room_number || '-'}
            <div style={{ color: 'var(--text-sub)', marginTop: 2 }}>
              {target.check_in_date?.slice(0, 10)} s/d {target.check_out_date?.slice(0, 10)}. {text.note}
            </div>
          </div>

          <div className="erp-field">
            <label className="erp-label" htmlFor="release-reason">Alasan *</label>
            <select id="release-reason" className="erp-select" value={reason} onChange={(e) => setReason(e.target.value)}>
              {text.reasons.map((r) => <option key={r} value={r}>{r}</option>)}
            </select>
          </div>
          <div className="erp-field">
            <label className="erp-label" htmlFor="release-notes">Catatan</label>
            <input id="release-notes" className="erp-input" value={notes} maxLength={300} onChange={(e) => setNotes(e.target.value)} />
          </div>
          {kind === 'cancelled' && (
            <div className="erp-field">
              <label className="erp-label" htmlFor="release-number">No. Pembatalan</label>
              <input
                id="release-number" className="erp-input" value={number} maxLength={50}
                placeholder={preview?.number || 'Otomatis'} onChange={(e) => setNumber(e.target.value)}
              />
            </div>
          )}

          {kind !== 'void' && (
            <div className="erp-field">
              <label className="erp-label" htmlFor="release-fee">Biaya {kind === 'no_show' ? 'No-Show' : 'Pembatalan'} (Rp)</label>
              <div style={{ display: 'flex', gap: 6, flexWrap: 'wrap' }}>
                <input
                  id="release-fee" className="erp-input" inputMode="numeric" style={{ width: 150, textAlign: 'right' }}
                  value={fee ? fee.toLocaleString('id-ID') : ''} placeholder="0"
                  onChange={(e) => setFee(Number(e.target.value.replace(/\D/g, '')) || 0)}
                />
                <button type="button" className="erp-btn" onClick={() => setFee(0)}>Tanpa biaya</button>
                <button type="button" className="erp-btn" disabled={!total} onClick={() => setFee(Math.round(total / nights))}>1 malam</button>
                <button type="button" className="erp-btn" disabled={!total} onClick={() => setFee(total)}>Penuh</button>
              </div>
            </div>
          )}

          {hasRemainder && (
            <div className="erp-field">
              <label className="erp-label" htmlFor="release-remainder">Sisa uang muka {rupiah(deposit - fee)}</label>
              <select
                id="release-remainder" className="erp-select" value={remainder}
                onChange={(e) => setRemainder(e.target.value as typeof remainder)}
              >
                <option value="refund">Kembalikan ke tamu</option>
                {kind !== 'void' && <option value="forfeit">Hangus, menjadi pendapatan hotel</option>}
                <option value="keep">Simpan dulu di folio, diputuskan nanti</option>
              </select>
            </div>
          )}

          {needsMethod && (
            <div className="erp-field">
              <label className="erp-label" htmlFor="release-method">
                {hasRemainder ? 'Dikembalikan lewat' : `Kekurangan ${rupiah(fee - deposit)} dibayar lewat`}
              </label>
              <select id="release-method" className="erp-select" value={method} onChange={(e) => setMethod(e.target.value)}>
                <option value="">{hasRemainder ? 'Sama seperti saat tamu membayar' : 'Belum dibayar, tetap terutang'}</option>
                {PAYMENT_METHODS.map((m) => <option key={m.value} value={m.value}>{m.label}</option>)}
              </select>
            </div>
          )}

          {error ? (
            <div style={{ color: 'var(--danger)', fontSize: 12.5 }}>{error}</div>
          ) : (
            <div style={{ border: '1px solid var(--border)', borderRadius: 6, padding: '10px 14px', fontSize: 12.5, display: 'flex', flexDirection: 'column', gap: 4 }}>
              {preview
                ? summary.map(([label, value]) => (
                    <div key={label} style={{ display: 'flex', justifyContent: 'space-between' }}>
                      <span>{label}</span><strong>{value}</strong>
                    </div>
                  ))
                : 'Menghitung...'}
            </div>
          )}
          {!canVoid && (
            <div style={{ color: 'var(--danger)', fontSize: 12.5 }}>
              Akun Anda tidak punya hak Void, jadi tidak bisa menyimpan. Minta supervisor memprosesnya.
            </div>
          )}
        </div>

        <div className="erp-modal-footer">
          <button type="button" className="erp-btn" onClick={onClose}>Kembali</button>
          <button type="button" className="erp-btn erp-btn-danger" disabled={!preview || saving || !canVoid} onClick={submit}>
            {saving ? 'Menyimpan...' : text.action}
          </button>
        </div>
      </div>
    </div>
  );
}

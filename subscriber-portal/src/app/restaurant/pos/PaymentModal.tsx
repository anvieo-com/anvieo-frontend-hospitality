'use client';

import React, { useEffect, useMemo, useState } from 'react';
import { Banknote, Plus, Trash2, X } from 'lucide-react';
import { dataApi as api } from '@/lib/dataApi';
import { apiErrorMessage } from '@/lib/api';
import { formatRupiah, PAYMENT_METHOD_LABELS } from '@/lib/restaurant';
import PosSelect2 from './PosSelect2';

export interface PaymentInput {
  payment_method: string;
  amount: number;
  tendered_amount: number;
  folio_id?: string;
  reference_number?: string;
}

interface RoomGuest {
  folio_id: string;
  folio_no: string;
  room_number: string;
  guest_name: string;
}

interface Row {
  method: string;
  amount: string;
  tendered: string;
  folioId: string;
  reference: string;
}

const METHODS = ['cash', 'debit_card', 'credit_card', 'qris', 'transfer', 'room_charge'];
const label: React.CSSProperties = { fontSize: 11, fontWeight: 700, color: 'var(--text-secondary)' };
const newRow = (amount: number): Row => ({ method: 'cash', amount: String(amount), tendered: '', folioId: '', reference: '' });

/** Pembayaran satu order; beberapa baris = pembayaran campuran. `onPay` melempar galat bila server menolak. */
export default function PaymentModal({ title, due, onPay, onClose }: {
  title: string;
  due: number;
  onPay: (payments: PaymentInput[]) => Promise<void>;
  onClose: () => void;
}) {
  const [rows, setRows] = useState<Row[]>([newRow(due)]);
  const [guests, setGuests] = useState<RoomGuest[] | null>(null);
  const [guestError, setGuestError] = useState('');
  const [error, setError] = useState('');
  const [saving, setSaving] = useState(false);
  const needsGuests = rows.some(row => row.method === 'room_charge');

  // Tagihan bisa berubah setelah order tersimpan (hitungan server yang berlaku).
  useEffect(() => { setRows(prev => (prev.length === 1 ? [{ ...prev[0], amount: String(due) }] : prev)); }, [due]);

  useEffect(() => {
    if (!needsGuests || guests || guestError) return;
    api.get('/restaurant/room-guests')
      .then(res => setGuests(res.data))
      .catch(e => setGuestError(apiErrorMessage(e, 'Gagal memuat daftar tamu menginap.')));
  }, [needsGuests, guests, guestError]);

  const guestOptions = useMemo(() => (guests || []).map(guest => ({
    value: guest.folio_id, label: `${guest.room_number} - ${guest.guest_name}`, subLabel: guest.folio_no,
  })), [guests]);

  const update = (index: number, patch: Partial<Row>) =>
    setRows(prev => prev.map((row, i) => (i === index ? { ...row, ...patch } : row)));
  const remaining = due - rows.reduce((sum, row) => sum + (Number(row.amount) || 0), 0);

  const problem = rows.some(row => !(Number(row.amount) > 0)) ? 'Isi nominal setiap cara bayar.'
    : remaining > 0 ? `Masih kurang ${formatRupiah(remaining)}.`
    : remaining < 0 ? `Lebih ${formatRupiah(-remaining)} dari tagihan. Untuk tunai, isi uang tamu di "Uang diterima".`
    : rows.some(row => row.method === 'room_charge' && !row.folioId) ? 'Pilih kamar tamu.'
    : rows.some(row => row.method === 'cash' && row.tendered && Number(row.tendered) < Number(row.amount)) ? 'Uang diterima kurang dari nominal tunai.'
    : '';

  const submit = async () => {
    setSaving(true);
    setError('');
    try {
      await onPay(rows.map(row => ({
        payment_method: row.method,
        amount: Number(row.amount),
        tendered_amount: row.method === 'cash' ? Number(row.tendered || row.amount) : 0,
        folio_id: row.method === 'room_charge' ? row.folioId : undefined,
        reference_number: row.reference.trim() || undefined,
      })));
    } catch (e) {
      setError(apiErrorMessage(e, 'Pembayaran gagal disimpan.'));
      setSaving(false);
    }
  };

  return (
    <div className="erp-pos-modal-backdrop">
      <div className="erp-pos-modal-dialog" role="dialog" aria-label="Pembayaran" style={{ width: 560, height: 'auto', minHeight: needsGuests ? 480 : undefined }}>
        <div className="erp-pos-modal-header">
          <h3 className="erp-pos-modal-title"><Banknote size={18} className="erp-pos-text-accent" /> {title}</h3>
          <button type="button" onClick={onClose} disabled={saving} className="erp-pos-modal-close-btn" title="Tutup"><X size={18} /></button>
        </div>

        <div style={{ padding: 18, display: 'flex', flexDirection: 'column', gap: 12, overflowY: 'auto' }}>
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'baseline' }}>
            <span style={label}>Tagihan</span>
            <span className="erp-pos-text-accent" style={{ fontSize: 24, fontWeight: 900 }}>{formatRupiah(due)}</span>
          </div>

          {rows.map((row, index) => {
            const change = Number(row.tendered || 0) - Number(row.amount || 0);
            return (
              <div key={index} style={{ border: '1px solid var(--border-strong)', borderRadius: 10, padding: 12, display: 'flex', flexDirection: 'column', gap: 10 }}>
                <div style={{ display: 'flex', gap: 6, flexWrap: 'wrap', alignItems: 'center' }}>
                  {METHODS.map(method => (
                    <button
                      key={method}
                      type="button"
                      onClick={() => update(index, { method, reference: '' })}
                      className={`erp-pos-cash-reason-chip ${row.method === method ? 'erp-pos-cash-reason-chip-active' : ''}`}
                    >
                      {PAYMENT_METHOD_LABELS[method]}
                    </button>
                  ))}
                  {rows.length > 1 && (
                    <button type="button" onClick={() => setRows(prev => prev.filter((_, i) => i !== index))} className="erp-pos-cart-trash-btn" title="Hapus cara bayar" style={{ marginLeft: 'auto' }}>
                      <Trash2 size={15} />
                    </button>
                  )}
                </div>

                <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 10 }}>
                  <label>
                    <span style={label}>Nominal</span>
                    <input type="number" min={0} aria-label="Nominal" value={row.amount} onChange={e => update(index, { amount: e.target.value })} className="erp-pos-dialog-input-field" />
                  </label>
                  {row.method === 'cash' ? (
                    <label>
                      <span style={label}>Uang diterima</span>
                      <input type="number" min={0} aria-label="Uang diterima" placeholder="Uang pas" value={row.tendered} onChange={e => update(index, { tendered: e.target.value })} className="erp-pos-dialog-input-field" />
                    </label>
                  ) : row.method === 'room_charge' ? (
                    <div>
                      <span style={label}>Kamar tamu</span>
                      <PosSelect2
                        value={row.folioId}
                        onChange={folioId => update(index, { folioId })}
                        options={guestOptions}
                        placeholder={guests ? 'Pilih kamar...' : guestError ? 'Tidak tersedia' : 'Memuat...'}
                        searchPlaceholder="Cari kamar atau nama tamu..."
                        disabled={!guests}
                        fullWidth
                      />
                    </div>
                  ) : (
                    <label>
                      <span style={label}>No. referensi (opsional)</span>
                      <input type="text" maxLength={100} aria-label="Nomor referensi" value={row.reference} onChange={e => update(index, { reference: e.target.value })} className="erp-pos-dialog-input-field" />
                    </label>
                  )}
                </div>
                {row.method === 'cash' && change > 0 && (
                  <div className="erp-pos-text-success" style={{ fontSize: 13, fontWeight: 800 }}>Kembalian {formatRupiah(change)}</div>
                )}
                {row.method === 'room_charge' && guestError && <div className="erp-pos-text-danger" style={{ fontSize: 12 }}>{guestError}</div>}
                {row.method === 'room_charge' && guests?.length === 0 && (
                  <div className="erp-pos-text-danger" style={{ fontSize: 12 }}>Tidak ada tamu menginap dengan folio terbuka.</div>
                )}
              </div>
            );
          })}

          <button type="button" onClick={() => setRows(prev => [...prev, { ...newRow(Math.max(0, remaining)), method: 'qris' }])} className="erp-pos-preview-print-btn" style={{ display: 'flex', alignItems: 'center', justifyContent: 'center', gap: 6 }}>
            <Plus size={14} /> Tambah cara bayar
          </button>

          {(error || problem) && (
            <div role="alert" className={error ? 'erp-pos-text-danger' : 'erp-pos-text-warning'} style={{ fontSize: 12.5, fontWeight: 600 }}>{error || problem}</div>
          )}
          <button type="button" onClick={submit} disabled={saving || Boolean(problem)} className="erp-pos-btn-apply-discount" style={{ opacity: saving || problem ? 0.5 : 1, flexShrink: 0 }}>
            {saving ? 'Menyimpan...' : `Bayar ${formatRupiah(due)}`}
          </button>
        </div>
      </div>
    </div>
  );
}

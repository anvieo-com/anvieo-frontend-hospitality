'use client';

import { useState } from 'react';
import { X } from 'lucide-react';
import { api, apiErrorMessage } from '@/lib/api';
import { journalNotice } from '@/lib/journalNotice';
import RentalPaymentFields, { UNPAID, paymentPayload, paymentProblem } from './RentalPaymentFields';

export interface PayableContract {
  id: string;
  contract_number: string;
  customer_name: string;
  total_amount: number;
  deposit_amount: number;
}

const rupiah = (value: number) => `Rp ${Math.round(Number(value) || 0).toLocaleString('id-ID')}`;

export default function PayContractModal({ contract, onClose, onPaid }: {
  contract: PayableContract;
  onClose: () => void;
  onPaid: (message: string, warning: boolean) => void;
}) {
  const [payment, setPayment] = useState(UNPAID);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const deposit = Number(contract.deposit_amount) || 0;
  const received = Number(contract.total_amount) + (paymentPayload(payment).collect_deposit ? deposit : 0);

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    const problem = payment.method ? paymentProblem(payment) : 'Pilih cara bayar.';
    if (problem) return setError(problem);
    setBusy(true);
    setError('');
    try {
      const res = await api.post<{ message: string; journal_pending: string | null }>(
        `/rental/contracts/${contract.id}/payment`, paymentPayload(payment));
      onPaid(res.message + journalNotice(res), Boolean(res.journal_pending));
    } catch (err) {
      setError(apiErrorMessage(err, 'Pembayaran sewa gagal disimpan.'));
      setBusy(false);
    }
  }

  return (
    <div className="erp-modal-overlay" onClick={onClose}>
      <form className="erp-modal" style={{ maxWidth: 460 }} onClick={e => e.stopPropagation()} onSubmit={submit}>
        <div className="erp-modal-header">
          <div className="erp-modal-title">Bayar sewa {contract.contract_number}</div>
          <button type="button" className="erp-modal-close" onClick={onClose} aria-label="Tutup"><X size={16} /></button>
        </div>
        <div className="erp-modal-body" style={{ display: 'flex', flexDirection: 'column', gap: 14 }}>
          {error && <div role="alert" style={{ fontSize: 13, color: '#ef4444' }}>{error}</div>}
          <div style={{ fontSize: 13 }}>{contract.customer_name}, sewa {rupiah(contract.total_amount)} termasuk pajak</div>
          <RentalPaymentFields value={payment} onChange={setPayment} deposit={deposit} />
          <div style={{ display: 'flex', justifyContent: 'space-between', fontWeight: 700 }}>
            <span>{payment.method === 'room_charge' ? 'Masuk ke folio' : 'Diterima sekarang'}</span>
            <span>{rupiah(received)}</span>
          </div>
        </div>
        <div className="erp-modal-footer">
          <button type="button" className="erp-btn erp-btn-secondary" onClick={onClose} disabled={busy}>Batal</button>
          <button type="submit" className="erp-btn erp-btn-primary" disabled={busy}>{busy ? 'Menyimpan…' : 'Simpan pembayaran'}</button>
        </div>
      </form>
    </div>
  );
}

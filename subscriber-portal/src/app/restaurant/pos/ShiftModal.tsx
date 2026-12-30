'use client';

import React, { useState } from 'react';
import { Monitor, X } from 'lucide-react';
import { dataApi as api } from '@/lib/dataApi';
import { apiErrorMessage } from '@/lib/api';
import { formatRupiah, formatServerTime, JournalPosting } from '@/lib/restaurant';
import JournalNotice from './JournalNotice';
import PosSelect2 from './PosSelect2';

export interface PosRegister {
  id: string;
  name: string;
  code: string;
  branch_id: string | null;
  default_cash_drawer_amount: number;
  open_session: { id: string; session_number: string; opened_at: string; user_id: string; cashier_name: string | null } | null;
}

export interface PosSession {
  id: string;
  session_number: string;
  register_id: string;
  branch_id: string | null;
  opened_at: string;
  opening_cash: number;
  total_cash_sales: number;
  total_cash_in: number;
  total_cash_out: number;
  total_card_sales: number;
  total_qris_sales: number;
  total_transfer_sales: number;
  total_sales_amount: number;
  total_orders_count: number;
  expected_closing_cash: number;
  actual_closing_cash: number;
  cash_discrepancy: number;
}

const label: React.CSSProperties = { fontSize: 11, fontWeight: 700, color: 'var(--text-secondary)' };

/** Buka shift (tanpa `session`) atau tutup shift. Uang laci dihitung dulu, baru sistem menunjukkan selisihnya. */
export default function ShiftModal({ session, registers, registerId, branchId, unpaidCount, onRegisterChange, onChanged, onClose }: {
  session: PosSession | null;
  registers: PosRegister[];
  registerId: string;
  branchId: string;
  unpaidCount: number;
  onRegisterChange: (id: string) => void;
  onChanged: (session: PosSession | null) => void;
  onClose: () => void;
}) {
  const [closing] = useState(session);
  const register = registers.find(r => r.id === (closing?.register_id || registerId));
  const [cash, setCash] = useState(closing || !register ? '' : String(register.default_cash_drawer_amount));
  const [notes, setNotes] = useState('');
  const [error, setError] = useState('');
  const [saving, setSaving] = useState(false);
  const [result, setResult] = useState<{ session: PosSession; postings: JournalPosting[] } | null>(null);
  const busy = !closing ? register?.open_session : null;

  const submit = async () => {
    setSaving(true);
    setError('');
    try {
      if (closing) {
        const res = await api.post(`/restaurant/sessions/${closing.id}/close`, { actual_closing_cash: Number(cash), closing_notes: notes.trim() || undefined });
        setResult({ session: res.data, postings: res.postings });
        onChanged(null);
      } else {
        const res = await api.post('/restaurant/sessions/open', { register_id: registerId, branch_id: branchId || undefined, opening_cash: Number(cash), notes: notes.trim() || undefined });
        onChanged(res.data);
        onClose();
      }
    } catch (e) {
      setError(apiErrorMessage(e, closing ? 'Shift gagal ditutup.' : 'Shift gagal dibuka.'));
    } finally {
      setSaving(false);
    }
  };

  const line = (name: string, value: number, strong = false) => (
    <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: 13, fontWeight: strong ? 800 : 500 }}>
      <span>{name}</span><span>{formatRupiah(value)}</span>
    </div>
  );

  return (
    <div className="erp-pos-modal-backdrop">
      <div className="erp-pos-modal-dialog" role="dialog" aria-label={closing ? 'Tutup shift' : 'Buka shift'} style={{ width: 440, height: 'auto', overflow: 'visible' }}>
        <div className="erp-pos-modal-header">
          <h3 className="erp-pos-modal-title"><Monitor size={18} className="erp-pos-text-accent" /> {closing ? `Tutup Shift ${closing.session_number}` : 'Buka Shift Kasir'}</h3>
          <button type="button" onClick={onClose} disabled={saving} className="erp-pos-modal-close-btn" title="Tutup dialog"><X size={18} /></button>
        </div>

        {result ? (
          <div style={{ padding: 18, display: 'flex', flexDirection: 'column', gap: 8 }}>
            {line('Modal awal', closing!.opening_cash)}
            {line('Penjualan tunai', result.session.total_cash_sales)}
            {line('Kas masuk', result.session.total_cash_in)}
            {line('Kas keluar', -result.session.total_cash_out)}
            {line('Seharusnya di laci', result.session.expected_closing_cash, true)}
            {line('Hasil hitung', result.session.actual_closing_cash, true)}
            <div className={result.session.cash_discrepancy ? 'erp-pos-text-danger' : 'erp-pos-text-success'}>{line('Selisih', result.session.cash_discrepancy, true)}</div>
            <hr className="erp-pos-summary-dotted-line" />
            {line(`Total penjualan (${result.session.total_orders_count} order)`, result.session.total_sales_amount, true)}
            {line('Kartu', result.session.total_card_sales)}
            {line('QRIS', result.session.total_qris_sales)}
            {line('Transfer', result.session.total_transfer_sales)}
            {line('Tagih ke kamar dan lainnya', result.session.total_sales_amount - result.session.total_cash_sales - result.session.total_card_sales
              - result.session.total_qris_sales - result.session.total_transfer_sales)}
            <JournalNotice postings={result.postings} />
            <button type="button" onClick={onClose} className="erp-pos-btn-apply-discount">Selesai</button>
          </div>
        ) : (
          <div style={{ padding: 18, display: 'flex', flexDirection: 'column', gap: 12 }}>
            {closing ? (
              <div style={{ fontSize: 12.5, color: 'var(--text-secondary)' }}>
                {register?.name} · dibuka {formatServerTime(closing.opened_at)}
                {unpaidCount > 0 && <div className="erp-pos-text-warning" style={{ fontWeight: 700 }}>Masih ada {unpaidCount} order belum lunas. Order itu bisa dibayar di shift berikutnya.</div>}
              </div>
            ) : (
              <div>
                <span style={label}>Mesin kasir</span>
                <PosSelect2
                  value={registerId}
                  onChange={id => {
                    onRegisterChange(id);
                    setCash(String(registers.find(r => r.id === id)?.default_cash_drawer_amount ?? ''));
                  }}
                  options={registers.map(r => ({
                    value: r.id, label: `${r.name} (${r.code})`,
                    subLabel: r.open_session ? `Dipakai ${r.open_session.cashier_name || 'kasir lain'}` : undefined,
                  }))}
                  placeholder="Pilih mesin kasir..."
                  fullWidth
                />
                {registers.length === 0 && <div className="erp-pos-text-danger" style={{ fontSize: 12 }}>Belum ada mesin kasir untuk cabang ini.</div>}
                {busy && (
                  <div className="erp-pos-text-danger" style={{ fontSize: 12 }}>
                    Shift {busy.session_number} milik {busy.cashier_name || 'kasir lain'} belum ditutup sejak {formatServerTime(busy.opened_at)}.
                  </div>
                )}
              </div>
            )}
            <label>
              <span style={label}>{closing ? 'Uang tunai di laci (hasil hitung)' : 'Modal awal di laci'}</span>
              <input type="number" min={0} aria-label="Uang tunai di laci" value={cash} onChange={e => setCash(e.target.value)} className="erp-pos-dialog-input-field" autoFocus />
            </label>
            <label>
              <span style={label}>Catatan (opsional)</span>
              <input type="text" aria-label="Catatan shift" value={notes} onChange={e => setNotes(e.target.value)} className="erp-pos-dialog-input-field" />
            </label>
            {error && <div role="alert" className="erp-pos-text-danger" style={{ fontSize: 12.5, fontWeight: 600 }}>{error}</div>}
            <button
              type="button"
              onClick={submit}
              disabled={saving || cash === '' || Number(cash) < 0 || (!closing && (!register || Boolean(busy)))}
              className="erp-pos-btn-apply-discount"
              style={{ opacity: saving || cash === '' || (!closing && (!register || busy)) ? 0.5 : 1 }}
            >
              {saving ? 'Menyimpan...' : closing ? 'Tutup Shift' : 'Buka Shift'}
            </button>
          </div>
        )}
      </div>
    </div>
  );
}

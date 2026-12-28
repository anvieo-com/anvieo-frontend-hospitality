'use client';

import React, { useState } from 'react';
import { PlusCircle, X } from 'lucide-react';
import type { ExtraChargeType } from '@/components/hotel/ExtraChargesTab';
import { fmtCurrency } from '@/lib/styles';

export interface QuickExtraCharge { typeId: string; name: string; category: string; price: number; quantity: number; tax: number; total: number }

/** Tambah satu layanan dari master Extra Charge; harganya boleh disesuaikan petugas. */
export default function QuickExtraChargeModal({ types, zIndex, busy, onAdd, onClose }: {
  types: ExtraChargeType[];
  zIndex: number;
  busy?: boolean;
  onAdd: (charge: QuickExtraCharge) => void;
  onClose: () => void;
}) {
  const [typeId, setTypeId] = useState(types[0]?.id || '');
  const [price, setPrice] = useState(types[0]?.defaultAmount || 0);
  const [quantity, setQuantity] = useState(1);
  const type = types.find(t => t.id === typeId);
  const tax = Math.round(price * quantity * (type?.taxPercent || 0)) / 100;
  const total = price * quantity + tax;
  const valid = !!type && Number.isFinite(price) && price > 0 && Number.isInteger(quantity) && quantity > 0;

  return (
    <div className="erp-overlay" style={{ zIndex }} onClick={onClose}>
      <form
        className="erp-modal" style={{ maxWidth: 460 }} onClick={e => e.stopPropagation()}
        onSubmit={e => {
          e.preventDefault();
          if (type && valid && !busy) onAdd({ typeId, name: type.name, category: type.category, price, quantity, tax, total });
        }}
      >
        <div className="erp-modal-header">
          <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
            <PlusCircle size={16} color="#10b981" />
            <span className="erp-modal-title">Tambah Extra Charge</span>
          </div>
          <button type="button" className="erp-modal-close" onClick={onClose} title="Tutup"><X size={16} /></button>
        </div>
        <div className="erp-modal-body" style={{ padding: 20, display: 'flex', flexDirection: 'column', gap: 12 }}>
          {types.length === 0 ? (
            <div style={{ fontSize: 12, color: 'var(--text-sub)' }}>
              Belum ada layanan aktif di Hotel Configuration, Extra Charges.
            </div>
          ) : (
            <>
              <div className="erp-field">
                <label className="erp-label">Layanan</label>
                <select
                  className="erp-select" value={typeId}
                  onChange={e => {
                    setTypeId(e.target.value);
                    setPrice(types.find(t => t.id === e.target.value)?.defaultAmount || 0);
                  }}
                >
                  {types.map(t => <option key={t.id} value={t.id}>{t.name} ({fmtCurrency(t.defaultAmount)})</option>)}
                </select>
              </div>
              <div className="erp-form-row">
                <div className="erp-field">
                  <label className="erp-label">Harga satuan (Rp)</label>
                  <input type="number" className="erp-input" min={1} step={1} required value={price || ''} onChange={e => setPrice(Number(e.target.value))} />
                </div>
                <div className="erp-field">
                  <label className="erp-label">Jumlah</label>
                  <input type="number" className="erp-input" min={1} step={1} required value={quantity || ''} onChange={e => setQuantity(Number(e.target.value))} />
                </div>
              </div>
              <div style={{ fontSize: 12, fontWeight: 700, color: 'var(--brand)', textAlign: 'right' }}>Subtotal: {fmtCurrency(price * quantity)} · Tax: {fmtCurrency(tax)}<br/>Total: {fmtCurrency(total)}</div>
            </>
          )}
        </div>
        <div className="erp-modal-footer">
          <button type="button" className="erp-btn" onClick={onClose}>Batal</button>
          <button type="submit" className="erp-btn erp-btn-primary" disabled={busy || !valid}>Tambah</button>
        </div>
      </form>
    </div>
  );
}

'use client';

import React, { useState } from 'react';
import { Check, ShoppingCart, X } from 'lucide-react';
import { formatRupiah } from '@/lib/restaurant';
import ProductThumb from './ProductThumb';

export interface PosProduct {
  id: string;
  name: string;
  description: string | null;
  image_url: string | null;
  category_id: string | null;
  base_price: number;
  is_available: boolean;
}

export interface OptionGroup {
  id: string;
  name: string;
  display_type: string;
  is_required: boolean;
  min_selections: number;
  max_selections: number;
  product_ids: string[];
  values: { id: string; name: string; price_extra: number; is_default: boolean }[];
}

export interface CartLine {
  product: PosProduct;
  quantity: number;
  modifiers: { group: string; value: string; price: number }[];
  note: string;
}

/** Pilihan topping/kematangan dan catatan dapur untuk satu menu. */
export default function ProductModal({ product, category, groups, initial, onConfirm, onClose }: {
  product: PosProduct;
  category?: string;
  groups: OptionGroup[];
  initial?: CartLine;
  onConfirm: (line: Pick<CartLine, 'modifiers' | 'note'>) => void;
  onClose: () => void;
}) {
  const [chosen, setChosen] = useState<Record<string, string[]>>(() => Object.fromEntries(groups.map(group => [
    group.id,
    group.values.filter(value => (initial
      ? initial.modifiers.some(m => m.group === group.name && m.value === value.name)
      : value.is_default)).map(value => value.name),
  ])));
  const [note, setNote] = useState(initial?.note || '');

  const isMulti = (group: OptionGroup) => group.display_type === 'checkbox' || group.max_selections > 1;
  const minimum = (group: OptionGroup) => Math.max(group.min_selections || 0, group.is_required ? 1 : 0);

  const toggle = (group: OptionGroup, value: string) => setChosen(prev => {
    const current = prev[group.id];
    const picked = current.includes(value);
    if (!isMulti(group)) return { ...prev, [group.id]: picked && minimum(group) === 0 ? [] : [value] };
    if (picked) return { ...prev, [group.id]: current.filter(v => v !== value) };
    if (group.max_selections > 1 && current.length >= group.max_selections) return prev;
    return { ...prev, [group.id]: [...current, value] };
  });

  const missing = groups.find(group => chosen[group.id].length < minimum(group));
  const modifiers = groups.flatMap(group => group.values
    .filter(value => chosen[group.id].includes(value.name))
    .map(value => ({ group: group.name, value: value.name, price: Number(value.price_extra) || 0 })));
  const price = product.base_price + modifiers.reduce((sum, m) => sum + m.price, 0);

  return (
    <div className="erp-pos-product-custom-modal-overlay" onClick={onClose}>
      <div className="erp-pos-product-custom-modal-dialog" role="dialog" aria-label={product.name} onClick={e => e.stopPropagation()}>
        <div className="erp-pos-product-custom-modal-left" style={{ display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
          <ProductThumb src={product.image_url} name={product.name} category={category} className="erp-pos-product-custom-modal-img" size={72} />
        </div>

        <div className="erp-pos-product-custom-modal-right">
          <div className="erp-pos-product-custom-header">
            <div>
              <h3 className="erp-pos-product-custom-title">{product.name}</h3>
              <div className="erp-pos-product-custom-price-row">
                <span className="erp-pos-product-custom-price">{formatRupiah(price)}</span>
              </div>
            </div>
            <button type="button" onClick={onClose} className="erp-pos-product-custom-close-btn" title="Tutup"><X size={20} /></button>
          </div>

          <div className="erp-pos-product-custom-form">
            {product.description && <div style={{ fontSize: 12.5, color: 'var(--text-secondary)' }}>{product.description}</div>}
            {groups.map(group => (
              <div key={group.id} className="erp-pos-product-custom-section">
                <div className="erp-pos-product-custom-section-header">
                  <span className="erp-pos-product-custom-section-label">{group.name}</span>
                  <span className={minimum(group) ? 'erp-pos-product-custom-section-badge-required' : 'erp-pos-product-custom-section-badge'}>
                    {minimum(group) ? 'Wajib' : 'Opsional'}
                  </span>
                </div>
                <div className="erp-pos-product-custom-checkbox-grid">
                  {group.values.map(value => {
                    const active = chosen[group.id].includes(value.name);
                    return (
                      <button
                        key={value.id}
                        type="button"
                        aria-pressed={active}
                        onClick={() => toggle(group, value.name)}
                        className={`erp-pos-product-custom-checkbox-card ${active ? 'erp-pos-product-custom-checkbox-card-active' : ''}`}
                      >
                        <span className={`erp-pos-checkbox-box ${active ? 'erp-pos-checkbox-box-active' : ''}`}>
                          {active && <Check size={12} strokeWidth={3} />}
                        </span>
                        <span>{value.name}{Number(value.price_extra) > 0 && ` (+${formatRupiah(value.price_extra)})`}</span>
                      </button>
                    );
                  })}
                </div>
              </div>
            ))}
            <div className="erp-pos-product-custom-section">
              <div className="erp-pos-product-custom-section-header">
                <span className="erp-pos-product-custom-section-label">Catatan untuk dapur</span>
                <span className="erp-pos-product-custom-section-badge">Opsional</span>
              </div>
              <input
                type="text"
                aria-label="Catatan untuk dapur"
                placeholder="Mis. tanpa bawang"
                value={note}
                onChange={e => setNote(e.target.value)}
                className="erp-pos-product-custom-input"
              />
            </div>
          </div>

          <div className="erp-pos-product-custom-footer">
            <button type="button" onClick={onClose} className="erp-pos-btn-modal-cancel">Batal</button>
            <button
              type="button"
              disabled={Boolean(missing)}
              onClick={() => onConfirm({ modifiers, note: note.trim() })}
              className="erp-pos-btn-modal-add-to-cart"
              style={missing ? { opacity: 0.5 } : undefined}
            >
              <ShoppingCart size={16} />
              <span>{missing ? `Pilih ${missing.name}` : initial ? 'Simpan' : 'Tambah'}</span>
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}

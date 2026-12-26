'use client';

import React, { useState } from 'react';
import { Check, ShoppingCart, X } from 'lucide-react';
import { formatRupiah } from '@/lib/restaurant';
import ProductThumb from './ProductThumb';
import styles from './pos.module.css';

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
    <div className={styles.productCustomModalOverlay} onClick={onClose}>
      <div className={styles.productCustomModalDialog} role="dialog" aria-label={product.name} onClick={e => e.stopPropagation()}>
        <div className={styles.productCustomModalLeft} style={{ display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
          <ProductThumb src={product.image_url} name={product.name} category={category} className={styles.productCustomModalImg} size={72} />
        </div>

        <div className={styles.productCustomModalRight}>
          <div className={styles.productCustomHeader}>
            <div>
              <h3 className={styles.productCustomTitle}>{product.name}</h3>
              <div className={styles.productCustomPriceRow}>
                <span className={styles.productCustomPrice}>{formatRupiah(price)}</span>
              </div>
            </div>
            <button type="button" onClick={onClose} className={styles.productCustomCloseBtn} title="Tutup"><X size={20} /></button>
          </div>

          <div className={styles.productCustomForm}>
            {product.description && <div style={{ fontSize: 12.5, color: '#64748b' }}>{product.description}</div>}
            {groups.map(group => (
              <div key={group.id} className={styles.productCustomSection}>
                <div className={styles.productCustomSectionHeader}>
                  <span className={styles.productCustomSectionLabel}>{group.name}</span>
                  <span className={minimum(group) ? styles.productCustomSectionBadgeRequired : styles.productCustomSectionBadge}>
                    {minimum(group) ? 'Wajib' : 'Opsional'}
                  </span>
                </div>
                <div className={styles.productCustomCheckboxGrid}>
                  {group.values.map(value => {
                    const active = chosen[group.id].includes(value.name);
                    return (
                      <button
                        key={value.id}
                        type="button"
                        aria-pressed={active}
                        onClick={() => toggle(group, value.name)}
                        data-keep-color className={`${styles.productCustomCheckboxCard} ${active ? styles.productCustomCheckboxCardActive : ''}`}
                      >
                        <span data-keep-color className={`${styles.checkboxBox} ${active ? styles.checkboxBoxActive : ''}`}>
                          {active && <Check size={12} strokeWidth={3} />}
                        </span>
                        <span>{value.name}{Number(value.price_extra) > 0 && ` (+${formatRupiah(value.price_extra)})`}</span>
                      </button>
                    );
                  })}
                </div>
              </div>
            ))}
            <div className={styles.productCustomSection}>
              <div className={styles.productCustomSectionHeader}>
                <span className={styles.productCustomSectionLabel}>Catatan untuk dapur</span>
                <span className={styles.productCustomSectionBadge}>Opsional</span>
              </div>
              <input
                type="text"
                aria-label="Catatan untuk dapur"
                placeholder="Mis. tanpa bawang"
                value={note}
                onChange={e => setNote(e.target.value)}
                className={styles.productCustomInput}
              />
            </div>
          </div>

          <div className={styles.productCustomFooter}>
            <button type="button" onClick={onClose} className={styles.btnModalCancel}>Batal</button>
            <button
              type="button"
              disabled={Boolean(missing)}
              onClick={() => onConfirm({ modifiers, note: note.trim() })}
              className={styles.btnModalAddToCart}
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

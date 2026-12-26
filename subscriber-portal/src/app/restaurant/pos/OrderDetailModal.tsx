'use client';

import React from 'react';
import { Banknote, CheckCircle2, ChefHat, FileText, Printer, Trash2, X } from 'lucide-react';
import {
  formatRupiah, formatServerTime, KITCHEN_LABELS, ORDER_TYPE_LABELS, PAYMENT_METHOD_LABELS, PAYMENT_STATUS_LABELS, RestaurantOrder,
} from '@/lib/restaurant';
import JournalNotice from './JournalNotice';
import styles from './pos.module.css';

/** Rincian order. Dengan `invoiceNumber`, tampil sebagai bukti pembayaran berhasil. */
export default function OrderDetailModal({ order, invoiceNumber, busy, onPay, onSend, onCancel, onPrint, onClose }: {
  order: RestaurantOrder;
  invoiceNumber?: string;
  busy?: boolean;
  onPay?: () => void;
  onSend?: () => void;
  onCancel?: () => void;
  onPrint: () => void;
  onClose: () => void;
}) {
  const line = (name: string, value: string, strong = false) => (
    <div style={{ display: 'flex', justifyContent: 'space-between', gap: 12, fontSize: strong ? 15 : 13, fontWeight: strong ? 800 : 500 }}>
      <span>{name}</span><span style={{ textAlign: 'right' }}>{value}</span>
    </div>
  );
  const unpaid = order.payment_status !== 'paid' && order.order_status !== 'cancelled';
  const extra = order.metadata_json;

  return (
    <div className={styles.modalBackdrop}>
      <div className={styles.modalDialog} role="dialog" aria-label={`Order ${order.order_number}`} style={{ width: 480, height: 'auto' }}>
        <div className={styles.modalHeader}>
          <h3 className={styles.modalTitle}><FileText size={18} color="#ea580c" /> {order.order_number}</h3>
          <button type="button" onClick={onClose} className={styles.modalCloseBtn} title="Tutup"><X size={18} /></button>
        </div>
        <div style={{ padding: 18, display: 'flex', flexDirection: 'column', gap: 8, overflowY: 'auto' }}>
          {invoiceNumber && (
            <div role="status" data-keep-color style={{ display: 'flex', alignItems: 'center', gap: 10, padding: 12, borderRadius: 10, background: '#dcfce7', color: '#15803d' }}>
              <CheckCircle2 size={22} />
              <div style={{ flex: 1 }}>
                <div style={{ fontWeight: 800 }}>Pembayaran berhasil</div>
                <div style={{ fontSize: 12 }}>Faktur {invoiceNumber}</div>
              </div>
              {order.change_amount > 0 && (
                <div style={{ textAlign: 'right' }}>
                  <div style={{ fontSize: 11 }}>Kembalian</div>
                  <div style={{ fontSize: 20, fontWeight: 900 }}>{formatRupiah(order.change_amount)}</div>
                </div>
              )}
            </div>
          )}
          <JournalNotice postings={order.postings} />
          {line('Tipe', ORDER_TYPE_LABELS[order.order_type] + (order.table_number ? ` · ${order.table_number}` : ''))}
          {line('Pelanggan', [order.customer_name, order.customer_phone].filter(Boolean).join(' · ') || '-')}
          {line('Waktu', formatServerTime(order.created_at))}
          {extra?.scheduled_at && line('Jadwal', new Date(extra.scheduled_at).toLocaleString('id-ID', { dateStyle: 'medium', timeStyle: 'short' }))}
          {extra?.car_plate && line('Kendaraan', [extra.car_plate, extra.car_description].filter(Boolean).join(' · '))}
          {line('Status', [
            order.order_status === 'cancelled' ? 'Dibatalkan' : order.kitchen_status && KITCHEN_LABELS[order.kitchen_status],
            order.order_status !== 'cancelled' && PAYMENT_STATUS_LABELS[order.payment_status],
          ].filter(Boolean).join(' · '))}
          {order.notes && line('Catatan', order.notes)}
          <hr className={styles.summaryDottedLine} />
          {order.items.map(item => (
            <div key={item.id}>
              {line(`${item.quantity}x ${item.product_name}`, formatRupiah(item.total))}
              {(item.modifiers.length > 0 || item.special_notes) && (
                <div style={{ fontSize: 11.5, color: '#64748b' }}>{[...item.modifiers, item.special_notes].filter(Boolean).join(' · ')}</div>
              )}
            </div>
          ))}
          <hr className={styles.summaryDottedLine} />
          {line('Subtotal', formatRupiah(order.subtotal_amount))}
          {order.discount_amount > 0 && line(`Diskon${extra?.discount_reason ? ` (${extra.discount_reason})` : ''}`, `-${formatRupiah(order.discount_amount)}`)}
          {line('Service', formatRupiah(order.service_charge_amount))}
          {line('PB1', formatRupiah(order.tax_amount))}
          {line('Total', formatRupiah(order.total_amount), true)}
          {order.payment_methods.length > 0 && line('Dibayar dengan', order.payment_methods.map(m => PAYMENT_METHOD_LABELS[m] || m).join(' + '))}

          <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap', justifyContent: 'flex-end', marginTop: 8 }}>
            {unpaid && onCancel && ['hold', 'pending'].includes(order.kitchen_status || '') && (
              <button type="button" disabled={busy} onClick={onCancel} className={styles.orderPrintBtn} style={{ color: '#dc2626' }}><Trash2 size={13} /> Batalkan</button>
            )}
            <button type="button" onClick={onPrint} className={styles.orderPrintBtn}><Printer size={13} /> Cetak {order.payment_status === 'paid' ? 'struk' : 'tagihan'}</button>
            {onSend && order.kitchen_status === 'hold' && (
              <button type="button" disabled={busy} onClick={onSend} className={styles.orderPrintBtn}><ChefHat size={13} /> Kirim ke dapur</button>
            )}
            {unpaid && onPay && <button type="button" onClick={onPay} className={styles.orderPrepareBtn}><Banknote size={14} /> Bayar</button>}
            {invoiceNumber && <button type="button" onClick={onClose} className={styles.orderPrepareBtn}>Order baru</button>}
          </div>
        </div>
      </div>
    </div>
  );
}

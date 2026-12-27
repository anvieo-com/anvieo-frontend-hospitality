'use client';

import React, { useState } from 'react';
import { 
  X, Printer, CheckCircle2, RotateCcw, Copy, Check 
} from 'lucide-react';
import styles from '../pos.module.css';

interface ThermalReceiptModalProps {
  isOpen: boolean;
  onClose: () => void;
  saleData: any;
  onNewTransaction: () => void;
}

export default function ThermalReceiptModal({
  isOpen,
  onClose,
  saleData,
  onNewTransaction,
}: ThermalReceiptModalProps) {
  const [paperSize, setPaperSize] = useState<'58mm' | '80mm'>('58mm');
  const [isCopied, setIsCopied] = useState<boolean>(false);

  if (!isOpen || !saleData) return null;

  const formatRupiah = (val: number) => `Rp ${Number(val || 0).toLocaleString('id-ID')}`;

  // Print function
  const handlePrint = () => {
    window.print();
  };

  // Copy plain text receipt
  const handleCopyText = () => {
    const el = document.getElementById('thermal-receipt-printable');
    if (el) {
      navigator.clipboard.writeText(el.innerText || '');
      setIsCopied(true);
      setTimeout(() => setIsCopied(false), 2000);
    }
  };

  const details = saleData.details || [];
  const payments = saleData.payments || [];
  const mainPayment = payments[0] || {};
  const isRoomCharge = mainPayment.payment_method === 'room_charge';

  return (
    <div className={styles.modalBackdrop} onClick={onClose}>
      <div 
        className={styles.modalDialog} 
        style={{ maxWidth: '520px' }} 
        onClick={(e) => e.stopPropagation()}
      >
        {/* Header */}
        <div className={styles.modalHeader}>
          <div className={styles.modalTitle}>
            <Printer size={20} className="text-emerald-600" />
            <span>Struk Kasir (ESC/POS Thermal)</span>
          </div>
          <button 
            type="button" 
            className={styles.navIconButton} 
            onClick={onClose}
            aria-label="Tutup struk"
          >
            <X size={18} />
          </button>
        </div>

        {/* Paper Size Selector Pills */}
        <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', padding: '10px 20px', borderBottom: '1px solid #e2e8f0', backgroundColor: '#f8fafc' }}>
          <span style={{ fontSize: '13px', fontWeight: 600, color: '#475569' }}>
            Ukuran Kertas Thermal:
          </span>
          <div style={{ display: 'flex', gap: '6px' }}>
            <button
              type="button"
              onClick={() => setPaperSize('58mm')}
              style={{
                padding: '4px 12px',
                borderRadius: '6px',
                fontSize: '12px',
                fontWeight: 600,
                cursor: 'pointer',
                border: '1px solid',
                borderColor: paperSize === '58mm' ? '#059669' : '#cbd5e1',
                backgroundColor: paperSize === '58mm' ? '#059669' : '#ffffff',
                color: paperSize === '58mm' ? '#ffffff' : '#475569',
              }}
            >
              58mm (Kasir Portabel)
            </button>
            <button
              type="button"
              onClick={() => setPaperSize('80mm')}
              style={{
                padding: '4px 12px',
                borderRadius: '6px',
                fontSize: '12px',
                fontWeight: 600,
                cursor: 'pointer',
                border: '1px solid',
                borderColor: paperSize === '80mm' ? '#059669' : '#cbd5e1',
                backgroundColor: paperSize === '80mm' ? '#059669' : '#ffffff',
                color: paperSize === '80mm' ? '#ffffff' : '#475569',
              }}
            >
              80mm (Desktop POS)
            </button>
          </div>
        </div>

        {/* Modal Body: Thermal Paper Preview */}
        <div className={styles.modalBody} style={{ padding: '16px', backgroundColor: '#f1f5f9' }}>
          <div className={styles.receiptContainer}>
            <div 
              id="thermal-receipt-printable"
              data-paper data-keep-color
              className={paperSize === '58mm' ? styles.receiptPaper58 : styles.receiptPaper80}
            >
              {/* Store Header */}
              <div className={styles.receiptHeader}>
                <div className={styles.receiptStoreTitle}>ANVIEO MINIMARKET</div>
                <div style={{ fontSize: '10px', marginTop: '2px' }}>Convenience Store & Retail</div>
                <div style={{ fontSize: '10px', color: '#666' }}>NPWP: 01.234.567.8-901.000</div>
              </div>

              <div className={styles.receiptDivider} />

              {/* Transaction Meta */}
              <div style={{ fontSize: '11px', display: 'flex', flexDirection: 'column', gap: '2px' }}>
                <div style={{ display: 'flex', justifyContent: 'space-between' }}>
                  <span>No. Struk:</span>
                  <span style={{ fontWeight: 'bold' }}>{saleData.reference_no || 'POS-TX-001'}</span>
                </div>
                <div style={{ display: 'flex', justifyContent: 'space-between' }}>
                  <span>Tanggal:</span>
                  <span>
                    {saleData.created_at
                      ? new Date(saleData.created_at).toLocaleString('id-ID', { dateStyle: 'short', timeStyle: 'short' })
                      : new Date().toLocaleString('id-ID', { dateStyle: 'short', timeStyle: 'short' })}
                  </span>
                </div>
                <div style={{ display: 'flex', justifyContent: 'space-between' }}>
                  <span>Pelanggan:</span>
                  <span>{saleData.customer_name || 'Pelanggan Umum'}</span>
                </div>
                {isRoomCharge && (
                  <div style={{ display: 'flex', justifyContent: 'space-between', color: '#047857', fontWeight: 'bold' }}>
                    <span>Kamar:</span>
                    <span>{mainPayment.room_number || '-'} ({mainPayment.guest_name || 'Tamu'})</span>
                  </div>
                )}
              </div>

              <div className={styles.receiptDivider} />

              {/* Items List */}
              <div style={{ display: 'flex', flexDirection: 'column', gap: '4px' }}>
                {details.map((item: any, idx: number) => {
                  const qty = Number(item.quantity || 1);
                  const price = Number(item.unit_price || 0);
                  const disc = Number(item.discount || 0);
                  const sub = Number(item.subtotal || qty * price - disc);

                  return (
                    <div key={idx} style={{ display: 'flex', flexDirection: 'column', gap: '1px' }}>
                      <div style={{ fontWeight: 600 }}>{item.product_name}</div>
                      <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: '10px' }}>
                        <span>
                          {qty} x {formatRupiah(price)}
                          {disc > 0 && ` (Disc -${formatRupiah(disc)})`}
                        </span>
                        <span style={{ fontWeight: 'bold' }}>{formatRupiah(sub)}</span>
                      </div>
                    </div>
                  );
                })}
              </div>

              <div className={styles.receiptDivider} />

              {/* Totals Breakdown */}
              <div className={styles.receiptTotals}>
                <div style={{ display: 'flex', justifyContent: 'space-between' }}>
                  <span>Subtotal:</span>
                  <span>{formatRupiah(saleData.subtotal)}</span>
                </div>

                {Number(saleData.discount_amount || 0) > 0 && (
                  <div style={{ display: 'flex', justifyContent: 'space-between', color: '#b91c1c' }}>
                    <span>Diskon:</span>
                    <span>-{formatRupiah(saleData.discount_amount)}</span>
                  </div>
                )}

                {Number(saleData.tax_amount || 0) > 0 && (
                  <div style={{ display: 'flex', justifyContent: 'space-between' }}>
                    <span>PPN (11%):</span>
                    <span>{formatRupiah(saleData.tax_amount)}</span>
                  </div>
                )}

                <div className={styles.receiptDivider} />

                <div className={styles.receiptGrandTotal}>
                  <span>TOTAL:</span>
                  <span>{formatRupiah(saleData.grand_total)}</span>
                </div>

                <div style={{ display: 'flex', justifyContent: 'space-between', marginTop: '4px' }}>
                  <span style={{ textTransform: 'capitalize' }}>
                    Metode ({mainPayment.payment_method?.replace('_', ' ') || 'Tunai'}):
                  </span>
                  <span>{formatRupiah(saleData.paid_amount || saleData.grand_total)}</span>
                </div>

                {Number(saleData.change_amount || 0) > 0 && (
                  <div style={{ display: 'flex', justifyContent: 'space-between' }}>
                    <span>Kembalian:</span>
                    <span>{formatRupiah(saleData.change_amount)}</span>
                  </div>
                )}
              </div>

              <div className={styles.receiptDivider} />

              {/* Receipt Footer */}
              <div className={styles.receiptFooter}>
                <div>Terima Kasih Atas Kunjungan Anda</div>
                <div style={{ marginTop: '2px' }}>Barang yang sudah dibeli tidak dapat ditukar</div>
                <div style={{ marginTop: '4px', fontSize: '9px', opacity: 0.8 }}>Powered by Anvieo POS</div>
              </div>
            </div>
          </div>
        </div>

        {/* Modal Footer Actions */}
        <div className={styles.modalFooter} style={{ justifyContent: 'space-between' }}>
          <button
            type="button"
            className={styles.btnSecondary}
            onClick={handleCopyText}
            style={{ fontSize: '12px' }}
          >
            {isCopied ? <Check size={14} className="text-emerald-600" /> : <Copy size={14} />}
            <span>{isCopied ? 'Tersalin' : 'Salin Teks'}</span>
          </button>

          <div style={{ display: 'flex', gap: '8px' }}>
            <button
              type="button"
              className={styles.btnSecondary}
              onClick={handlePrint}
            >
              <Printer size={16} />
              <span>Cetak Struk</span>
            </button>

            <button
              type="button"
              className={styles.btnPrimaryEmerald}
              onClick={onNewTransaction}
            >
              <RotateCcw size={16} />
              <span>Transaksi Baru</span>
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}

'use client';

import React, { useState, useEffect, useMemo } from 'react';
import { 
  X, Banknote, CreditCard, QrCode, Building2, 
  Search, CheckCircle2, AlertTriangle, ArrowRight, User 
} from 'lucide-react';
import { dataApi as api } from '@/lib/dataApi';
import styles from '../pos.module.css';

export interface CartItem {
  product_id: string;
  variant_id?: string | null;
  sku: string;
  name: string;
  quantity: number;
  unit_price: number;
  discount?: number;
  tax?: number;
  subtotal: number;
}

export interface HotelFolio {
  id: string;
  folio_no: string;
  reservation_id?: string;
  room_number?: string;
  guest_name: string;
  balance?: number;
  status: string;
}

interface PaymentModalProps {
  isOpen: boolean;
  onClose: () => void;
  warehouseId: string;
  cashRegisterId?: string;
  cartItems: CartItem[];
  subtotal: number;
  discountAmount: number;
  taxAmount: number;
  grandTotal: number;
  customerName?: string;
  onSuccess: (saleData: any) => void;
}

type PaymentMethodType = 'cash' | 'debit_card' | 'credit_card' | 'qris' | 'bank_transfer' | 'room_charge';

export default function PaymentModal({
  isOpen,
  onClose,
  warehouseId,
  cashRegisterId,
  cartItems,
  subtotal,
  discountAmount,
  taxAmount,
  grandTotal,
  customerName = 'Walk-in Guest',
  onSuccess,
}: PaymentModalProps) {
  const [selectedMethod, setSelectedMethod] = useState<PaymentMethodType>('cash');
  const [cashTendered, setCashTendered] = useState<number>(grandTotal);
  const [referenceNo, setReferenceNo] = useState<string>('');
  const [notes, setNotes] = useState<string>('');

  // Charge to Room states
  const [roomSearch, setRoomSearch] = useState<string>('');
  const [folios, setFolios] = useState<HotelFolio[]>([]);
  const [isLoadingFolios, setIsLoadingFolios] = useState<boolean>(false);
  const [selectedFolio, setSelectedFolio] = useState<HotelFolio | null>(null);

  const [isSubmitting, setIsSubmitting] = useState<boolean>(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  // Format currency in Rupiah
  const formatRupiah = (val: number) => `Rp ${Number(val || 0).toLocaleString('id-ID')}`;

  // Reset states on open
  useEffect(() => {
    if (isOpen) {
      setErrorMsg(null);
      setSelectedMethod('cash');
      setCashTendered(grandTotal);
      setReferenceNo('');
      setNotes('');
      setSelectedFolio(null);
      setRoomSearch('');
      fetchHotelFolios();
    }
  }, [isOpen, grandTotal]);

  // Fetch active in-house hotel folios
  const fetchHotelFolios = async () => {
    setIsLoadingFolios(true);
    try {
      const res = await api.get('/hotel/folios');
      const list = Array.isArray(res) ? res : res?.data || [];
      // Filter open / in-house folios
      const active = list.filter((f: any) => f.status === 'open' || !f.closed_at);
      setFolios(active);
    } catch (err) {
      console.warn('Unable to fetch hotel folios:', err);
    } finally {
      setIsLoadingFolios(false);
    }
  };

  // Filtered folios for Room Charge
  const filteredFolios = useMemo(() => {
    if (!roomSearch.trim()) return folios.slice(0, 8);
    const term = roomSearch.toLowerCase().trim();
    return folios.filter((f) => 
      (f.room_number && f.room_number.toLowerCase().includes(term)) ||
      (f.guest_name && f.guest_name.toLowerCase().includes(term)) ||
      (f.folio_no && f.folio_no.toLowerCase().includes(term))
    );
  }, [folios, roomSearch]);

  // Kembalian (Change Due) for cash payment
  const changeDue = useMemo(() => {
    if (selectedMethod !== 'cash') return 0;
    return Math.max(0, cashTendered - grandTotal);
  }, [selectedMethod, cashTendered, grandTotal]);

  const isCashInsufficient = selectedMethod === 'cash' && cashTendered < grandTotal;

  if (!isOpen) return null;

  // Handle Checkout submission
  const handleSubmitPayment = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMsg(null);

    if (cartItems.length === 0) {
      setErrorMsg('Keranjang belanja kosong');
      return;
    }

    if (!warehouseId) {
      setErrorMsg('Gudang / Cabang Toko belum dipilih');
      return;
    }

    if (selectedMethod === 'cash' && cashTendered < grandTotal) {
      setErrorMsg('Jumlah uang tunai yang dibayarkan kurang');
      return;
    }

    if (selectedMethod === 'room_charge' && !selectedFolio) {
      setErrorMsg('Pilih kamar atau folio tamu yang akan dibebankan');
      return;
    }

    // Construct payment item
    const paymentItem: any = {
      payment_method: selectedMethod,
      amount: grandTotal,
    };

    if (selectedMethod === 'cash') {
      paymentItem.amount = cashTendered;
    } else if (selectedMethod === 'room_charge' && selectedFolio) {
      paymentItem.folio_id = selectedFolio.id;
      paymentItem.room_number = selectedFolio.room_number || null;
      paymentItem.guest_name = selectedFolio.guest_name;
      paymentItem.reference_no = selectedFolio.folio_no;
    } else if (referenceNo.trim()) {
      paymentItem.reference_no = referenceNo.trim();
    }

    const payload = {
      warehouse_id: warehouseId,
      cash_register_id: cashRegisterId || null,
      customer_name: selectedMethod === 'room_charge' && selectedFolio ? selectedFolio.guest_name : (customerName || 'Walk-in Guest'),
      items: cartItems.map((item) => ({
        product_id: item.product_id,
        variant_id: item.variant_id || null,
        product_code: item.sku,
        product_name: item.name,
        quantity: item.quantity,
        unit_price: item.unit_price,
        discount: item.discount || 0,
        tax: item.tax || 0,
      })),
      payments: [paymentItem],
      discount_amount: discountAmount || 0,
      tax_amount: taxAmount || 0,
      notes: notes || null,
    };

    setIsSubmitting(true);

    try {
      const response = await api.post('/pos/sales', payload);
      const saleData = response?.data || response;
      onSuccess(saleData);
      onClose();
    } catch (err: any) {
      setErrorMsg(err.message || 'Gagal memproses pembayaran POS');
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <div className={styles.modalBackdrop} onClick={onClose}>
      <div 
        className={styles.modalDialog} 
        style={{ maxWidth: '640px' }} 
        onClick={(e) => e.stopPropagation()}
      >
        {/* Header */}
        <div className={styles.modalHeader}>
          <div className={styles.modalTitle}>
            <Banknote size={20} className="text-emerald-600" />
            <span>Pembayaran Kasir Minimarket</span>
          </div>
          <button 
            type="button" 
            className={styles.navIconButton} 
            onClick={onClose}
            aria-label="Tutup pembayaran"
          >
            <X size={18} />
          </button>
        </div>

        {/* Error notification */}
        {errorMsg && (
          <div style={{ margin: '12px 20px 0', padding: '10px 14px', borderRadius: '8px', backgroundColor: '#fef2f2', border: '1px solid #fecaca', color: '#b91c1c', fontSize: '13px', display: 'flex', alignItems: 'center', gap: '8px' }}>
            <AlertTriangle size={16} />
            <span>{errorMsg}</span>
          </div>
        )}

        <form onSubmit={handleSubmitPayment}>
          <div className={styles.modalBody}>
            {/* Grand Total Display Banner */}
            <div style={{ 
              backgroundColor: '#064e3b', 
              color: '#ffffff', 
              padding: '16px 20px', 
              borderRadius: '10px', 
              display: 'flex', 
              justifyContent: 'space-between', 
              alignItems: 'center' 
            }}>
              <div>
                <span style={{ fontSize: '12px', textTransform: 'uppercase', letterSpacing: '0.5px', opacity: 0.85 }}>
                  Total Tagihan Belanja
                </span>
                <div style={{ fontSize: '13px', marginTop: '2px', opacity: 0.9 }}>
                  {cartItems.length} jenis item ({cartItems.reduce((acc, i) => acc + i.quantity, 0)} pcs)
                </div>
              </div>
              <div style={{ fontFamily: 'monospace', fontSize: '26px', fontWeight: 800, color: '#6ee7b7' }}>
                {formatRupiah(grandTotal)}
              </div>
            </div>

            {/* Payment Method Selector Grid */}
            <div className={styles.inputGroup}>
              <label className={styles.inputLabel}>Metode Pembayaran</label>
              <div style={{ display: 'grid', gridTemplateColumns: 'repeat(3, 1fr)', gap: '8px' }}>
                {/* Cash */}
                <button
                  type="button"
                  onClick={() => setSelectedMethod('cash')}
                  style={{
                    padding: '10px',
                    borderRadius: '8px',
                    border: `2px solid ${selectedMethod === 'cash' ? '#059669' : '#cbd5e1'}`,
                    backgroundColor: selectedMethod === 'cash' ? '#ecfdf5' : '#ffffff',
                    color: selectedMethod === 'cash' ? '#065f46' : '#334155',
                    fontWeight: 600,
                    fontSize: '12px',
                    display: 'flex',
                    flexDirection: 'column',
                    alignItems: 'center',
                    gap: '4px',
                    cursor: 'pointer',
                  }}
                >
                  <Banknote size={20} className={selectedMethod === 'cash' ? 'text-emerald-600' : 'text-slate-500'} />
                  <span>Tunai (Cash)</span>
                </button>

                {/* QRIS */}
                <button
                  type="button"
                  onClick={() => setSelectedMethod('qris')}
                  style={{
                    padding: '10px',
                    borderRadius: '8px',
                    border: `2px solid ${selectedMethod === 'qris' ? '#059669' : '#cbd5e1'}`,
                    backgroundColor: selectedMethod === 'qris' ? '#ecfdf5' : '#ffffff',
                    color: selectedMethod === 'qris' ? '#065f46' : '#334155',
                    fontWeight: 600,
                    fontSize: '12px',
                    display: 'flex',
                    flexDirection: 'column',
                    alignItems: 'center',
                    gap: '4px',
                    cursor: 'pointer',
                  }}
                >
                  <QrCode size={20} className={selectedMethod === 'qris' ? 'text-emerald-600' : 'text-slate-500'} />
                  <span>QRIS / E-Wallet</span>
                </button>

                {/* Debit Card */}
                <button
                  type="button"
                  onClick={() => setSelectedMethod('debit_card')}
                  style={{
                    padding: '10px',
                    borderRadius: '8px',
                    border: `2px solid ${selectedMethod === 'debit_card' ? '#059669' : '#cbd5e1'}`,
                    backgroundColor: selectedMethod === 'debit_card' ? '#ecfdf5' : '#ffffff',
                    color: selectedMethod === 'debit_card' ? '#065f46' : '#334155',
                    fontWeight: 600,
                    fontSize: '12px',
                    display: 'flex',
                    flexDirection: 'column',
                    alignItems: 'center',
                    gap: '4px',
                    cursor: 'pointer',
                  }}
                >
                  <CreditCard size={20} className={selectedMethod === 'debit_card' ? 'text-emerald-600' : 'text-slate-500'} />
                  <span>Kartu Debit</span>
                </button>

                {/* Credit Card */}
                <button
                  type="button"
                  onClick={() => setSelectedMethod('credit_card')}
                  style={{
                    padding: '10px',
                    borderRadius: '8px',
                    border: `2px solid ${selectedMethod === 'credit_card' ? '#059669' : '#cbd5e1'}`,
                    backgroundColor: selectedMethod === 'credit_card' ? '#ecfdf5' : '#ffffff',
                    color: selectedMethod === 'credit_card' ? '#065f46' : '#334155',
                    fontWeight: 600,
                    fontSize: '12px',
                    display: 'flex',
                    flexDirection: 'column',
                    alignItems: 'center',
                    gap: '4px',
                    cursor: 'pointer',
                  }}
                >
                  <CreditCard size={20} className={selectedMethod === 'credit_card' ? 'text-emerald-600' : 'text-slate-500'} />
                  <span>Kartu Kredit</span>
                </button>

                {/* Bank Transfer */}
                <button
                  type="button"
                  onClick={() => setSelectedMethod('bank_transfer')}
                  style={{
                    padding: '10px',
                    borderRadius: '8px',
                    border: `2px solid ${selectedMethod === 'bank_transfer' ? '#059669' : '#cbd5e1'}`,
                    backgroundColor: selectedMethod === 'bank_transfer' ? '#ecfdf5' : '#ffffff',
                    color: selectedMethod === 'bank_transfer' ? '#065f46' : '#334155',
                    fontWeight: 600,
                    fontSize: '12px',
                    display: 'flex',
                    flexDirection: 'column',
                    alignItems: 'center',
                    gap: '4px',
                    cursor: 'pointer',
                  }}
                >
                  <Building2 size={20} className={selectedMethod === 'bank_transfer' ? 'text-emerald-600' : 'text-slate-500'} />
                  <span>Transfer Bank</span>
                </button>

                {/* Charge to Room */}
                <button
                  type="button"
                  onClick={() => setSelectedMethod('room_charge')}
                  style={{
                    padding: '10px',
                    borderRadius: '8px',
                    border: `2px solid ${selectedMethod === 'room_charge' ? '#059669' : '#cbd5e1'}`,
                    backgroundColor: selectedMethod === 'room_charge' ? '#ecfdf5' : '#ffffff',
                    color: selectedMethod === 'room_charge' ? '#065f46' : '#334155',
                    fontWeight: 600,
                    fontSize: '12px',
                    display: 'flex',
                    flexDirection: 'column',
                    alignItems: 'center',
                    gap: '4px',
                    cursor: 'pointer',
                  }}
                >
                  <User size={20} className={selectedMethod === 'room_charge' ? 'text-emerald-600' : 'text-slate-500'} />
                  <span>Charge to Room</span>
                </button>
              </div>
            </div>

            {/* DETAIL INPUTS BASED ON PAYMENT METHOD */}

            {/* CASE 1: CASH */}
            {selectedMethod === 'cash' && (
              <div style={{ display: 'flex', flexDirection: 'column', gap: '12px' }}>
                <div className={styles.inputGroup}>
                  <label className={styles.inputLabel}>Uang Diterima dari Pelanggan</label>
                  <input
                    type="number"
                    min="0"
                    step="500"
                    className={`${styles.textInput} ${styles.currencyInput}`}
                    value={cashTendered || ''}
                    onChange={(e) => setCashTendered(Math.max(0, Number(e.target.value)))}
                    placeholder="0"
                    autoFocus
                  />
                </div>

                {/* Quick Cash Buttons */}
                <div className={styles.quickAmountsGrid}>
                  <button
                    type="button"
                    className={styles.quickAmountPill}
                    style={{ backgroundColor: '#ecfdf5', borderColor: '#a7f3d0', color: '#065f46', fontWeight: 700 }}
                    onClick={() => setCashTendered(grandTotal)}
                  >
                    Uang Pas
                  </button>
                  {[20000, 50000, 100000, 200000, 500000].map((amt) => {
                    if (amt >= grandTotal) {
                      return (
                        <button
                          key={amt}
                          type="button"
                          className={styles.quickAmountPill}
                          onClick={() => setCashTendered(amt)}
                        >
                          {formatRupiah(amt)}
                        </button>
                      );
                    }
                    return null;
                  })}
                </div>

                {/* Live Change Due Display */}
                <div
                  style={{
                    padding: '14px 16px',
                    borderRadius: '8px',
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'space-between',
                    backgroundColor: isCashInsufficient ? '#fef2f2' : '#f0fdf4',
                    border: `1px solid ${isCashInsufficient ? '#fecaca' : '#bbf7d0'}`,
                  }}
                >
                  <span style={{ fontSize: '13px', fontWeight: 600, color: isCashInsufficient ? '#b91c1c' : '#15803d' }}>
                    {isCashInsufficient ? 'Uang Masih Kurang:' : 'Kembalian (Change Due):'}
                  </span>
                  <span style={{ fontFamily: 'monospace', fontSize: '18px', fontWeight: 800, color: isCashInsufficient ? '#dc2626' : '#16a34a' }}>
                    {isCashInsufficient ? formatRupiah(grandTotal - cashTendered) : formatRupiah(changeDue)}
                  </span>
                </div>
              </div>
            )}

            {/* CASE 2: CARD / QRIS / TRANSFER */}
            {(selectedMethod === 'debit_card' || selectedMethod === 'credit_card' || selectedMethod === 'qris' || selectedMethod === 'bank_transfer') && (
              <div style={{ display: 'flex', flexDirection: 'column', gap: '12px' }}>
                <div className={styles.inputGroup}>
                  <label className={styles.inputLabel}>
                    {selectedMethod === 'qris'
                      ? 'ID Transaksi / Reference QRIS'
                      : selectedMethod === 'bank_transfer'
                      ? 'Nomor Referensi Bank / Bukti Transfer'
                      : 'Nomor Trace EDC / Referensi Kartu (Approval Code)'}
                  </label>
                  <input
                    type="text"
                    className={styles.textInput}
                    value={referenceNo}
                    onChange={(e) => setReferenceNo(e.target.value)}
                    placeholder="Contoh: REF-892108 atau TRACE# 123456"
                    autoFocus
                  />
                </div>
              </div>
            )}

            {/* CASE 3: CHARGE TO ROOM (HOTEL INTEGRATION) */}
            {selectedMethod === 'room_charge' && (
              <div style={{ display: 'flex', flexDirection: 'column', gap: '12px' }}>
                <div className={styles.inputGroup}>
                  <label className={styles.inputLabel}>Cari Kamar atau Nama Tamu In-House</label>
                  <div style={{ position: 'relative' }}>
                    <Search 
                      size={16} 
                      style={{ position: 'absolute', left: '12px', top: '50%', transform: 'translateY(-50%)', color: '#94a3b8' }} 
                    />
                    <input
                      type="text"
                      className={styles.textInput}
                      style={{ paddingLeft: '36px', width: '100%' }}
                      value={roomSearch}
                      onChange={(e) => setRoomSearch(e.target.value)}
                      placeholder="Ketik nomor kamar (cth: 101) atau nama tamu..."
                      autoFocus
                    />
                  </div>
                </div>

                {/* Selected Folio Card */}
                {selectedFolio && (
                  <div style={{ 
                    padding: '12px 14px', 
                    borderRadius: '8px', 
                    backgroundColor: '#ecfdf5', 
                    border: '1px solid #10b981', 
                    display: 'flex', 
                    justifyContent: 'space-between', 
                    alignItems: 'center' 
                  }}>
                    <div>
                      <div style={{ fontWeight: 700, fontSize: '14px', color: '#065f46' }}>
                        Kamar {selectedFolio.room_number || '-'} &mdash; {selectedFolio.guest_name}
                      </div>
                      <div style={{ fontSize: '11px', fontFamily: 'monospace', color: '#047857', marginTop: '2px' }}>
                        Folio No: {selectedFolio.folio_no}
                      </div>
                    </div>
                    <button
                      type="button"
                      onClick={() => setSelectedFolio(null)}
                      style={{ border: 'none', background: 'transparent', color: '#047857', cursor: 'pointer' }}
                    >
                      <X size={16} />
                    </button>
                  </div>
                )}

                {/* Folio Search Results */}
                {!selectedFolio && (
                  <div style={{ 
                    maxHeight: '160px', 
                    overflowY: 'auto', 
                    border: '1px solid #e2e8f0', 
                    borderRadius: '8px', 
                    backgroundColor: '#ffffff' 
                  }}>
                    {isLoadingFolios ? (
                      <div style={{ padding: '16px', textAlign: 'center', fontSize: '12px', color: '#94a3b8' }}>
                        Memuat data tamu hotel in-house...
                      </div>
                    ) : filteredFolios.length === 0 ? (
                      <div style={{ padding: '16px', textAlign: 'center', fontSize: '12px', color: '#94a3b8' }}>
                        Tamu / Kamar tidak ditemukan
                      </div>
                    ) : (
                      filteredFolios.map((f) => (
                        <div
                          key={f.id}
                          onClick={() => setSelectedFolio(f)}
                          style={{
                            padding: '8px 12px',
                            borderBottom: '1px solid #f1f5f9',
                            display: 'flex',
                            justifyContent: 'space-between',
                            alignItems: 'center',
                            cursor: 'pointer',
                            fontSize: '12px',
                          }}
                          onMouseEnter={(e) => (e.currentTarget.style.backgroundColor = '#f8fafc')}
                          onMouseLeave={(e) => (e.currentTarget.style.backgroundColor = 'transparent')}
                        >
                          <div>
                            <span style={{ fontWeight: 700, color: '#1e293b' }}>
                              Kamar {f.room_number || '-'}
                            </span>
                            <span style={{ margin: '0 6px', color: '#cbd5e1' }}>|</span>
                            <span style={{ color: '#475569' }}>{f.guest_name}</span>
                          </div>
                          <span style={{ fontFamily: 'monospace', fontSize: '11px', color: '#64748b' }}>
                            {f.folio_no}
                          </span>
                        </div>
                      ))
                    )}
                  </div>
                )}
              </div>
            )}

            {/* Notes Input */}
            <div className={styles.inputGroup}>
              <label className={styles.inputLabel}>Catatan Transaksi (Opsional)</label>
              <input
                type="text"
                className={styles.textInput}
                value={notes}
                onChange={(e) => setNotes(e.target.value)}
                placeholder="Catatan struk kasir atau pesan tambahan..."
              />
            </div>
          </div>

          {/* Modal Footer */}
          <div className={styles.modalFooter}>
            <button 
              type="button" 
              className={styles.btnSecondary} 
              onClick={onClose}
              disabled={isSubmitting}
            >
              Batal
            </button>
            <button
              type="submit"
              disabled={isSubmitting || isCashInsufficient || (selectedMethod === 'room_charge' && !selectedFolio)}
              className={styles.btnPrimaryEmerald}
              style={{ minWidth: '170px' }}
            >
              {isSubmitting ? 'Memproses...' : 'Selesaikan Transaksi'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}

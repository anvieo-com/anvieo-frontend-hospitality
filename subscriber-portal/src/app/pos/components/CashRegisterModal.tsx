'use client';

import React, { useState, useEffect, useMemo } from 'react';
import { 
  X, DollarSign, ArrowDownRight, ArrowUpRight, CheckCircle2, 
  AlertTriangle, Calculator, Clock, Store, FileText, Check 
} from 'lucide-react';
import { dataApi as api } from '@/lib/dataApi';
import styles from '../pos.module.css';

export interface RegisterMovement {
  id: string;
  type: string;
  amount: number;
  reason: string;
  created_at?: string;
}

export interface ActiveRegister {
  id: string;
  tenant_id: string;
  warehouse_id?: string;
  user_id: string;
  opening_balance: number;
  closing_balance?: number;
  cash_in: number;
  cash_out: number;
  total_sales_cash: number;
  total_sales_non_cash: number;
  difference: number;
  status: string;
  opened_at?: string;
  notes?: string;
  movements?: RegisterMovement[];
}

interface CashRegisterModalProps {
  isOpen: boolean;
  onClose: () => void;
  activeRegister: ActiveRegister | null;
  activeWarehouseId: string;
  warehouseName?: string;
  onRegisterUpdated: () => Promise<void>;
}

export default function CashRegisterModal({
  isOpen,
  onClose,
  activeRegister,
  activeWarehouseId,
  warehouseName = 'Toko Minimarket',
  onRegisterUpdated,
}: CashRegisterModalProps) {
  // Modal tabs if register is open: 'close' | 'movement'
  const [activeTab, setActiveTab] = useState<'close' | 'movement'>('close');

  // Open Shift Form State
  const [openingBalance, setOpeningBalance] = useState<number>(0);
  const [openNotes, setOpenNotes] = useState<string>('');
  const [isOpeningSubmitting, setIsOpeningSubmitting] = useState<boolean>(false);

  // Cash Movement Form State
  const [movementType, setMovementType] = useState<'in' | 'out'>('in');
  const [movementAmount, setMovementAmount] = useState<number>(0);
  const [movementReason, setMovementReason] = useState<string>('');
  const [isMovementSubmitting, setIsMovementSubmitting] = useState<boolean>(false);

  // Close Shift Form State
  const [countedCash, setCountedCash] = useState<number>(0);
  const [closeNotes, setCloseNotes] = useState<string>('');
  const [isCloseSubmitting, setIsCloseSubmitting] = useState<boolean>(false);

  // Error & Status message
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  // Expected Cash calculation
  const expectedCash = useMemo(() => {
    if (!activeRegister) return 0;
    const openBal = Number(activeRegister.opening_balance || 0);
    const salesCash = Number(activeRegister.total_sales_cash || 0);
    const cIn = Number(activeRegister.cash_in || 0);
    const cOut = Number(activeRegister.cash_out || 0);
    return openBal + salesCash + cIn - cOut;
  }, [activeRegister]);

  // Discrepancy calculation: counted - expected
  const discrepancy = useMemo(() => {
    return countedCash - expectedCash;
  }, [countedCash, expectedCash]);

  useEffect(() => {
    if (isOpen) {
      setErrorMsg(null);
      if (activeRegister) {
        setCountedCash(expectedCash);
      } else {
        setOpeningBalance(0);
        setOpenNotes('');
      }
    }
  }, [isOpen, activeRegister, expectedCash]);

  if (!isOpen) return null;

  const formatRupiah = (val: number) => `Rp ${Number(val || 0).toLocaleString('id-ID')}`;

  // 1. Submit Open Shift
  const handleOpenShift = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMsg(null);
    setIsOpeningSubmitting(true);

    try {
      await api.post('/pos/registers/open', {
        warehouse_id: activeWarehouseId || null,
        opening_balance: openingBalance,
        notes: openNotes || null,
      });
      await onRegisterUpdated();
      onClose();
    } catch (err: any) {
      setErrorMsg(err.message || 'Gagal membuka shift kasir');
    } finally {
      setIsOpeningSubmitting(false);
    }
  };

  // 2. Submit Cash Movement
  const handleCashMovement = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!activeRegister) return;
    if (movementAmount <= 0) {
      setErrorMsg('Nominal uang harus lebih dari Rp 0');
      return;
    }
    if (!movementReason.trim()) {
      setErrorMsg('Alasan arus kas harus diisi');
      return;
    }

    setErrorMsg(null);
    setIsMovementSubmitting(true);

    try {
      await api.post('/pos/registers/movement', {
        cash_register_id: activeRegister.id,
        type: movementType,
        amount: movementAmount,
        reason: movementReason.trim(),
      });
      await onRegisterUpdated();
      setMovementAmount(0);
      setMovementReason('');
      setActiveTab('close');
    } catch (err: any) {
      setErrorMsg(err.message || 'Gagal mencatat arus kas');
    } finally {
      setIsMovementSubmitting(false);
    }
  };

  // 3. Submit Close Shift
  const handleCloseShift = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!activeRegister) return;

    setErrorMsg(null);
    setIsCloseSubmitting(true);

    try {
      await api.post('/pos/registers/close', {
        cash_register_id: activeRegister.id,
        closing_balance: countedCash,
        notes: closeNotes || null,
      });
      await onRegisterUpdated();
      onClose();
    } catch (err: any) {
      setErrorMsg(err.message || 'Gagal menutup shift kasir');
    } finally {
      setIsCloseSubmitting(false);
    }
  };

  return (
    <div className={styles.modalBackdrop} onClick={onClose}>
      <div className={styles.modalDialog} onClick={(e) => e.stopPropagation()}>
        {/* Header */}
        <div className={styles.modalHeader}>
          <div className={styles.modalTitle}>
            <Store size={20} className="text-emerald-600" />
            <span>
              {!activeRegister ? 'Buka Shift Kasir Baru' : 'Manajemen Kasir & Tutup Shift'}
            </span>
          </div>
          <button 
            type="button" 
            className={styles.navIconButton} 
            onClick={onClose}
            aria-label="Tutup modal"
          >
            <X size={18} />
          </button>
        </div>

        {/* Tab switch if register is already active */}
        {activeRegister && (
          <div style={{ display: 'flex', borderBottom: '1px solid #e2e8f0', backgroundColor: '#f8fafc' }}>
            <button
              type="button"
              onClick={() => { setActiveTab('close'); setErrorMsg(null); }}
              style={{
                flex: 1,
                padding: '12px',
                fontSize: '13px',
                fontWeight: 600,
                border: 'none',
                background: activeTab === 'close' ? '#ffffff' : 'transparent',
                borderBottom: activeTab === 'close' ? '2px solid #059669' : 'none',
                color: activeTab === 'close' ? '#059669' : '#64748b',
                cursor: 'pointer',
              }}
            >
              Tutup Shift & Hitung Kas
            </button>
            <button
              type="button"
              onClick={() => { setActiveTab('movement'); setErrorMsg(null); }}
              style={{
                flex: 1,
                padding: '12px',
                fontSize: '13px',
                fontWeight: 600,
                border: 'none',
                background: activeTab === 'movement' ? '#ffffff' : 'transparent',
                borderBottom: activeTab === 'movement' ? '2px solid #059669' : 'none',
                color: activeTab === 'movement' ? '#059669' : '#64748b',
                cursor: 'pointer',
              }}
            >
              Arus Kas Masuk / Keluar (In/Out)
            </button>
          </div>
        )}

        {/* Error notification */}
        {errorMsg && (
          <div style={{ margin: '12px 20px 0', padding: '10px 14px', borderRadius: '8px', backgroundColor: '#fef2f2', border: '1px solid #fecaca', color: '#b91c1c', fontSize: '13px', display: 'flex', alignItems: 'center', gap: '8px' }}>
            <AlertTriangle size={16} />
            <span>{errorMsg}</span>
          </div>
        )}

        {/* Modal Body */}
        <div className={styles.modalBody}>
          {/* CASE 1: BUKA SHIFT BARU */}
          {!activeRegister && (
            <form onSubmit={handleOpenShift} style={{ display: 'flex', flexDirection: 'column', gap: '16px' }}>
              <div style={{ padding: '12px', backgroundColor: '#ecfdf5', borderRadius: '8px', border: '1px solid #a7f3d0', fontSize: '13px', color: '#065f46' }}>
                <p style={{ margin: 0, fontWeight: 600 }}>Toko: {warehouseName}</p>
                <p style={{ margin: '4px 0 0 0', fontSize: '12px', opacity: 0.9 }}>
                  Masukkan modal kas kecil awal (kas float) di laci kasir sebelum memulai transaksi penjualan.
                </p>
              </div>

              <div className={styles.inputGroup}>
                <label className={styles.inputLabel}>Modal Kas Awal (Opening Cash Float)</label>
                <input
                  type="number"
                  min="0"
                  step="500"
                  className={`${styles.textInput} ${styles.currencyInput}`}
                  value={openingBalance || ''}
                  onChange={(e) => setOpeningBalance(Math.max(0, Number(e.target.value)))}
                  placeholder="0"
                  autoFocus
                />
              </div>

              {/* Quick Cash Buttons */}
              <div className={styles.quickAmountsGrid}>
                {[50000, 100000, 200000, 500000].map((amt) => (
                  <button
                    key={amt}
                    type="button"
                    className={styles.quickAmountPill}
                    onClick={() => setOpeningBalance(amt)}
                  >
                    {formatRupiah(amt)}
                  </button>
                ))}
              </div>

              <div className={styles.inputGroup}>
                <label className={styles.inputLabel}>Catatan Shift (Opsional)</label>
                <textarea
                  className={styles.textInput}
                  rows={2}
                  value={openNotes}
                  onChange={(e) => setOpenNotes(e.target.value)}
                  placeholder="Contoh: Shift pagi kasir 1, uang kembalian lengkap..."
                />
              </div>

              <div className={styles.modalFooter} style={{ padding: '16px 0 0 0', backgroundColor: 'transparent' }}>
                <button type="button" className={styles.btnSecondary} onClick={onClose}>
                  Batal
                </button>
                <button
                  type="submit"
                  disabled={isOpeningSubmitting}
                  className={styles.btnPrimaryEmerald}
                  style={{ minWidth: '130px' }}
                >
                  {isOpeningSubmitting ? 'Membuka...' : 'Buka Shift Kasir'}
                </button>
              </div>
            </form>
          )}

          {/* CASE 2: SHIFT AKTIF -> TUTUP SHIFT */}
          {activeRegister && activeTab === 'close' && (
            <form onSubmit={handleCloseShift} style={{ display: 'flex', flexDirection: 'column', gap: '16px' }}>
              {/* Summary of shift figures */}
              <div style={{ backgroundColor: '#f8fafc', padding: '14px', borderRadius: '10px', border: '1px solid #e2e8f0', display: 'flex', flexDirection: 'column', gap: '8px', fontSize: '13px' }}>
                <div style={{ display: 'flex', justifyContent: 'space-between', color: '#64748b' }}>
                  <span>Waktu Buka Shift</span>
                  <span style={{ fontWeight: 600, color: '#1e293b' }}>
                    {activeRegister.opened_at ? new Date(activeRegister.opened_at).toLocaleTimeString('id-ID', { hour: '2-digit', minute: '2-digit' }) : '-'}
                  </span>
                </div>
                <div style={{ display: 'flex', justifyContent: 'space-between', color: '#64748b' }}>
                  <span>Modal Awal Kas</span>
                  <span style={{ fontFamily: 'monospace', fontWeight: 600, color: '#1e293b' }}>
                    {formatRupiah(activeRegister.opening_balance)}
                  </span>
                </div>
                <div style={{ display: 'flex', justifyContent: 'space-between', color: '#64748b' }}>
                  <span>Penjualan Tunai (Cash)</span>
                  <span style={{ fontFamily: 'monospace', fontWeight: 600, color: '#059669' }}>
                    +{formatRupiah(activeRegister.total_sales_cash)}
                  </span>
                </div>
                <div style={{ display: 'flex', justifyContent: 'space-between', color: '#64748b' }}>
                  <span>Penjualan Non-Tunai (Card/QRIS/Room)</span>
                  <span style={{ fontFamily: 'monospace', fontWeight: 600, color: '#2563eb' }}>
                    {formatRupiah(activeRegister.total_sales_non_cash)}
                  </span>
                </div>
                <div style={{ display: 'flex', justifyContent: 'space-between', color: '#64748b' }}>
                  <span>Kas Masuk Tambahan (Cash In)</span>
                  <span style={{ fontFamily: 'monospace', fontWeight: 600, color: '#059669' }}>
                    +{formatRupiah(activeRegister.cash_in)}
                  </span>
                </div>
                <div style={{ display: 'flex', justifyContent: 'space-between', color: '#64748b' }}>
                  <span>Kas Keluar Operasional (Cash Out)</span>
                  <span style={{ fontFamily: 'monospace', fontWeight: 600, color: '#dc2626' }}>
                    -{formatRupiah(activeRegister.cash_out)}
                  </span>
                </div>

                <div style={{ borderTop: '1px dashed #cbd5e1', paddingTop: '8px', marginTop: '4px', display: 'flex', justifyContent: 'space-between', fontWeight: 700, fontSize: '14px' }}>
                  <span>Kas Sistem Diharapkan:</span>
                  <span style={{ fontFamily: 'monospace', color: '#059669' }}>
                    {formatRupiah(expectedCash)}
                  </span>
                </div>
              </div>

              {/* Input for counted physical cash */}
              <div className={styles.inputGroup}>
                <label className={styles.inputLabel}>
                  Kas Fisik Aktual di Laci (Uang Dihitung)
                </label>
                <input
                  type="number"
                  min="0"
                  step="500"
                  className={`${styles.textInput} ${styles.currencyInput}`}
                  value={countedCash || ''}
                  onChange={(e) => setCountedCash(Math.max(0, Number(e.target.value)))}
                  placeholder="0"
                  autoFocus
                />
              </div>

              {/* Live discrepancy indicator */}
              <div
                style={{
                  padding: '12px 14px',
                  borderRadius: '8px',
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'space-between',
                  fontSize: '13px',
                  fontWeight: 600,
                  backgroundColor: discrepancy === 0 ? '#ecfdf5' : discrepancy > 0 ? '#fffbeb' : '#fef2f2',
                  border: `1px solid ${discrepancy === 0 ? '#a7f3d0' : discrepancy > 0 ? '#fde68a' : '#fecaca'}`,
                  color: discrepancy === 0 ? '#065f46' : discrepancy > 0 ? '#92400e' : '#b91c1c',
                }}
              >
                <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
                  {discrepancy === 0 ? (
                    <CheckCircle2 size={18} />
                  ) : (
                    <AlertTriangle size={18} />
                  )}
                  <span>
                    {discrepancy === 0
                      ? 'Kas Sesuai / Pas (Tidak Ada Selisih)'
                      : discrepancy > 0
                      ? 'Selisih Kas Lebih (Surplus)'
                      : 'Selisih Kas Kurang (Defisit)'}
                  </span>
                </div>
                <span style={{ fontFamily: 'monospace', fontSize: '14px' }}>
                  {discrepancy === 0 ? 'Rp 0' : formatRupiah(Math.abs(discrepancy))}
                </span>
              </div>

              <div className={styles.inputGroup}>
                <label className={styles.inputLabel}>Catatan Tutup Shift</label>
                <textarea
                  className={styles.textInput}
                  rows={2}
                  value={closeNotes}
                  onChange={(e) => setCloseNotes(e.target.value)}
                  placeholder="Keterangan penutupan shift kasir atau penjelasan selisih..."
                />
              </div>

              <div className={styles.modalFooter} style={{ padding: '16px 0 0 0', backgroundColor: 'transparent' }}>
                <button type="button" className={styles.btnSecondary} onClick={onClose}>
                  Batal
                </button>
                <button
                  type="submit"
                  disabled={isCloseSubmitting}
                  className={styles.btnPrimaryEmerald}
                  style={{ minWidth: '150px', backgroundColor: '#dc2626' }}
                >
                  {isCloseSubmitting ? 'Menutup Shift...' : 'Tutup Shift Sekarang'}
                </button>
              </div>
            </form>
          )}

          {/* CASE 3: SHIFT AKTIF -> ARUS KAS MASUK / KELUAR */}
          {activeRegister && activeTab === 'movement' && (
            <form onSubmit={handleCashMovement} style={{ display: 'flex', flexDirection: 'column', gap: '16px' }}>
              <div style={{ display: 'flex', gap: '10px' }}>
                <button
                  type="button"
                  onClick={() => setMovementType('in')}
                  style={{
                    flex: 1,
                    padding: '12px',
                    borderRadius: '8px',
                    border: `2px solid ${movementType === 'in' ? '#059669' : '#cbd5e1'}`,
                    backgroundColor: movementType === 'in' ? '#ecfdf5' : '#ffffff',
                    color: movementType === 'in' ? '#065f46' : '#64748b',
                    fontWeight: 700,
                    fontSize: '13px',
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'center',
                    gap: '6px',
                    cursor: 'pointer',
                  }}
                >
                  <ArrowDownRight size={18} className="text-emerald-600" />
                  <span>Kas Masuk (In)</span>
                </button>

                <button
                  type="button"
                  onClick={() => setMovementType('out')}
                  style={{
                    flex: 1,
                    padding: '12px',
                    borderRadius: '8px',
                    border: `2px solid ${movementType === 'out' ? '#dc2626' : '#cbd5e1'}`,
                    backgroundColor: movementType === 'out' ? '#fef2f2' : '#ffffff',
                    color: movementType === 'out' ? '#991b1b' : '#64748b',
                    fontWeight: 700,
                    fontSize: '13px',
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'center',
                    gap: '6px',
                    cursor: 'pointer',
                  }}
                >
                  <ArrowUpRight size={18} className="text-rose-600" />
                  <span>Kas Keluar (Out)</span>
                </button>
              </div>

              <div className={styles.inputGroup}>
                <label className={styles.inputLabel}>
                  {movementType === 'in' ? 'Nominal Kas Masuk' : 'Nominal Kas Keluar'}
                </label>
                <input
                  type="number"
                  min="0"
                  step="500"
                  className={`${styles.textInput} ${styles.currencyInput}`}
                  value={movementAmount || ''}
                  onChange={(e) => setMovementAmount(Math.max(0, Number(e.target.value)))}
                  placeholder="0"
                  autoFocus
                />
              </div>

              <div className={styles.quickAmountsGrid}>
                {[20000, 50000, 100000, 200000].map((amt) => (
                  <button
                    key={amt}
                    type="button"
                    className={styles.quickAmountPill}
                    onClick={() => setMovementAmount(amt)}
                  >
                    {formatRupiah(amt)}
                  </button>
                ))}
              </div>

              <div className={styles.inputGroup}>
                <label className={styles.inputLabel}>Alasan / Keterangan Arus Kas</label>
                <input
                  type="text"
                  className={styles.textInput}
                  value={movementReason}
                  onChange={(e) => setMovementReason(e.target.value)}
                  placeholder={
                    movementType === 'in'
                      ? 'Contoh: Tambah uang receh pecahan 5rb & 2rb'
                      : 'Contoh: Pembelian kantong plastik kasir atau air mineral'
                  }
                />
              </div>

              <div className={styles.modalFooter} style={{ padding: '16px 0 0 0', backgroundColor: 'transparent' }}>
                <button type="button" className={styles.btnSecondary} onClick={() => setActiveTab('close')}>
                  Kembali
                </button>
                <button
                  type="submit"
                  disabled={isMovementSubmitting}
                  className={styles.btnPrimaryEmerald}
                  style={{ minWidth: '140px' }}
                >
                  {isMovementSubmitting ? 'Menyimpan...' : 'Simpan Arus Kas'}
                </button>
              </div>
            </form>
          )}
        </div>
      </div>
    </div>
  );
}

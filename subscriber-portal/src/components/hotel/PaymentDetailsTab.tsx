'use client';

import React, { useState, useMemo } from 'react';
import {
  Plus, Printer, RefreshCw, AlertCircle, X,
  ArrowLeftRight, CreditCard, Building2, FileX, RotateCcw
} from 'lucide-react';
import { getHotelToday } from '@/lib/hotelBusinessDate';
import { paidTotal } from './folioEntries';

// ─────────────────────────────────────────────────────────────────
// Types
// ─────────────────────────────────────────────────────────────────

export interface PaymentItem {
  id: string;
  date: string;
  folioNo: string;
  paymentTypeId: string;
  paymentTypeName: string;
  amount: number;
  currency: string;
  exchangeRate: number;
  amountIDR: number;
  referenceNo: string;
  isDeposit: boolean;
  depositTypeId?: string;
  depositTypeName?: string;
  isCityLedger: boolean;
  cityLedgerAccountId?: string;
  cityLedgerAccountName?: string;
  isRefund: boolean;
  isVoided: boolean;
  remark: string;
  transferReservationId?: string; // tagihan dipindah ke folio reservasi ini
}

export interface PaymentType       { id: string; name: string; requiresCardSwipe?: boolean; }
export interface DepositType       { id: string; name: string; }
export interface CityLedgerAccount { id: string; name: string; creditLimit: number; }
export interface Currency          { code: string; name: string; rate: number; }

export interface PaymentDetailsTabProps {
  guestName: string;
  balanceDue: number;
  folioList: { id: string; label: string }[];
  paymentTypes: PaymentType[];
  depositTypes: DepositType[];
  cityLedgerAccounts: CityLedgerAccount[];
  currencies: Currency[];
  payments: PaymentItem[];
  /** Pembayaran yang sudah ada di folio server; hanya ditampilkan */
  savedPayments?: PaymentItem[];
  onChange: (items: PaymentItem[]) => void;
  readOnly?: boolean;
  /** Refund butuh folio tersimpan dan hak Void */
  canRefund?: boolean;
  /** Kamar in-house yang bisa menanggung tagihan ini; kosong untuk reservasi yang belum check-in */
  transferTargets?: { reservationId: string; label: string }[];
  businessDate?: string;
  notify?: (msg: string, isSuccess?: boolean) => void;
}

// ─────────────────────────────────────────────────────────────────
// Helpers
// ─────────────────────────────────────────────────────────────────

const fmtMoney = (n: number) =>
  n.toLocaleString('id-ID', { minimumFractionDigits: 2, maximumFractionDigits: 2 });
const uid = () => Math.random().toString(36).slice(2, 10);
const NO_PAYMENTS: PaymentItem[] = [];
const VOID_REASONS = ['Kesalahan input', 'Permintaan tamu', 'Duplikat', 'Koreksi manajer', 'Lainnya'];

// ─────────────────────────────────────────────────────────────────
// Component
// ─────────────────────────────────────────────────────────────────

export default function PaymentDetailsTab({
  guestName,
  balanceDue,
  folioList,
  paymentTypes,
  depositTypes,
  cityLedgerAccounts,
  currencies,
  payments,
  savedPayments = NO_PAYMENTS,
  onChange,
  readOnly = false,
  canRefund = false,
  transferTargets = [],
  businessDate,
  notify
}: PaymentDetailsTabProps) {
  const bizDate = businessDate || getHotelToday();

  const [selectedId, setSelectedId]     = useState<string | null>(null);
  const [isModalOpen, setIsModalOpen]   = useState(false);
  const [isFolioXferOpen, setIsFolioXferOpen] = useState(false);
  const [isCLOpen, setIsCLOpen]         = useState(false);
  const [isRefundOpen, setIsRefundOpen] = useState(false);
  const [isVoidOpen, setIsVoidOpen]     = useState(false);
  const [voidReason, setVoidReason]     = useState(VOID_REASONS[0]);

  // New Payment form state
  const [mDate, setMDate]               = useState(bizDate);
  const [mFolio, setMFolio]             = useState(folioList[0]?.id || 'FN1');
  const [mPayTypeId, setMPayTypeId]     = useState(paymentTypes[0]?.id || '');
  const [mIsDeposit, setMIsDeposit]     = useState(false);
  const [mDepTypeId, setMDepTypeId]     = useState(depositTypes[0]?.id || '');
  const [mAmount, setMAmount]           = useState<number>(0);
  const [mCurrency, setMCurrency]       = useState<string>('IDR');
  const [mReferenceNo, setMReferenceNo] = useState('');
  const [mRemark, setMRemark]           = useState('');

  // City Ledger form
  const [clAccountId, setClAccountId]   = useState(cityLedgerAccounts[0]?.id || '');
  const [clFolio, setClFolio]           = useState(folioList[0]?.id || 'FN1');
  const [clAmount, setClAmount]         = useState<number>(balanceDue);
  const [clReferenceNo, setClReferenceNo] = useState('');
  const [clRemark, setClRemark]         = useState('');

  // Refund form
  const [refPayTypeId, setRefPayTypeId] = useState(paymentTypes[0]?.id || '');
  const [refAmount, setRefAmount]       = useState<number>(0);
  const [refRemark, setRefRemark]       = useState('');

  // Folio Xfer form
  const [xferTarget, setXferTarget]       = useState('');
  const [xferAmount, setXferAmount]       = useState<number>(0);
  const [xferRemark, setXferRemark]       = useState('');

  const selectedCurrency = currencies.find(c => c.code === mCurrency);
  const mAmountIDR = mCurrency === 'IDR'
    ? mAmount
    : Math.round(mAmount * (selectedCurrency?.rate || 1));

  const selectedPayType = paymentTypes.find(p => p.id === mPayTypeId);

  const rows = useMemo(() => [...savedPayments, ...payments], [savedPayments, payments]);
  const totalPayments  = useMemo(() => rows.filter(p => !p.isVoided && !p.isRefund && !p.isCityLedger).reduce((a, p) => a + p.amountIDR, 0), [rows]);
  const totalDeposits  = useMemo(() => rows.filter(p => !p.isVoided && p.isDeposit).reduce((a, p) => a + p.amountIDR, 0), [rows]);
  const totalRefunds   = useMemo(() => rows.filter(p => !p.isVoided && p.isRefund).reduce((a, p) => a + p.amountIDR, 0), [rows]);
  const totalCL        = useMemo(() => rows.filter(p => !p.isVoided && p.isCityLedger).reduce((a, p) => a + p.amountIDR, 0), [rows]);
  const netPaid        = totalPayments + totalCL - totalRefunds;
  const remaining      = balanceDue - paidTotal(payments); // balanceDue sudah memperhitungkan yang tersimpan

  const overlayStyle: React.CSSProperties = {
    position: 'fixed', inset: 0, background: 'rgba(15,23,42,0.72)',
    backdropFilter: 'blur(3px)', zIndex: 12000,
    display: 'flex', alignItems: 'center', justifyContent: 'center', padding: 16
  };

  const handleSavePayment = () => {
    const pt = paymentTypes.find(p => p.id === mPayTypeId);
    const newPay: PaymentItem = {
      id: uid(), date: mDate, folioNo: mFolio,
      paymentTypeId: mPayTypeId, paymentTypeName: pt?.name || mPayTypeId,
      amount: mAmount, currency: mCurrency, exchangeRate: selectedCurrency?.rate || 1,
      amountIDR: mAmountIDR, referenceNo: mReferenceNo,
      isDeposit: mIsDeposit,
      depositTypeId: mIsDeposit ? mDepTypeId : undefined,
      depositTypeName: mIsDeposit ? depositTypes.find(d => d.id === mDepTypeId)?.name : undefined,
      isCityLedger: false, isRefund: false, isVoided: false, remark: mRemark
    };
    onChange([...payments, newPay]);
    setIsModalOpen(false);
    if (notify) notify(`Pembayaran Rp ${fmtMoney(mAmountIDR)} (${pt?.name}) ditambahkan. Simpan untuk mencatatnya di folio.`, true);
  };

  const handleSaveCityLedger = () => {
    const acct = cityLedgerAccounts.find(c => c.id === clAccountId);
    const cl: PaymentItem = {
      id: uid(), date: bizDate, folioNo: clFolio,
      paymentTypeId: 'CITY_LEDGER', paymentTypeName: 'City Ledger',
      amount: clAmount, currency: 'IDR', exchangeRate: 1, amountIDR: clAmount,
      referenceNo: clReferenceNo,
      isDeposit: false, isCityLedger: true,
      cityLedgerAccountId: clAccountId, cityLedgerAccountName: acct?.name,
      isRefund: false, isVoided: false, remark: clRemark
    };
    onChange([...payments, cl]);
    setIsCLOpen(false);
    if (notify) notify(`City Ledger ${acct?.name} Rp ${fmtMoney(clAmount)} ditambahkan. Simpan untuk mencatatnya di folio.`, true);
  };

  const handleSaveRefund = () => {
    const pt = paymentTypes.find(p => p.id === refPayTypeId);
    const ref: PaymentItem = {
      id: uid(), date: bizDate, folioNo: folioList[0]?.id || 'FN1',
      paymentTypeId: refPayTypeId, paymentTypeName: `REFUND — ${pt?.name || ''}`,
      amount: refAmount, currency: 'IDR', exchangeRate: 1, amountIDR: refAmount,
      referenceNo: '', isDeposit: false, isCityLedger: false,
      isRefund: true, isVoided: false, remark: refRemark
    };
    onChange([...payments, ref]);
    setIsRefundOpen(false);
    if (notify) notify(`Refund Rp ${fmtMoney(refAmount)} ditambahkan. Simpan untuk mencatatnya di folio.`, true);
  };

  const handleSaveFolioXfer = () => {
    const target = transferTargets.find(t => t.reservationId === xferTarget);
    if (!target) return;
    onChange([...payments, {
      id: uid(), date: bizDate, folioNo: folioList[0]?.id || 'FN1',
      paymentTypeId: 'XFER', paymentTypeName: `Dipindah ke ${target.label}`,
      amount: xferAmount, currency: 'IDR', exchangeRate: 1, amountIDR: xferAmount,
      referenceNo: '', isDeposit: false, isCityLedger: false, isRefund: false, isVoided: false,
      remark: xferRemark, transferReservationId: target.reservationId
    }]);
    setIsFolioXferOpen(false);
    if (notify) notify(`Rp ${fmtMoney(xferAmount)} akan dipindah ke ${target.label} setelah disimpan.`, true);
  };

  const handleVoid = () => {
    if (!selectedId) return;
    onChange(payments.map(p => p.id === selectedId
      ? { ...p, isVoided: true, remark: `[VOID: ${voidReason}] ${p.remark}`.trim() }
      : p));
    setIsVoidOpen(false);
    setSelectedId(null);
    if (notify) notify('Pembayaran di-void.', true);
  };

  // ─── RENDER ──────────────────────────────────────────────────────
  return (
    <div style={{
      display: 'flex', flexDirection: 'column', flex: 1,
      overflow: 'hidden',
      border: '1px solid var(--border)', borderRadius: 6,
      background: 'var(--surface)'
    }}>

      {/* ── Toolbar ── */}
      <div style={{
        display: 'flex', alignItems: 'center', gap: 6, padding: '8px 14px',
        borderBottom: '1px solid var(--border)', background: 'var(--surface-hover)',
        flexShrink: 0, flexWrap: 'wrap'
      }}>
        <button type="button" className="erp-btn"
          style={{ height: 27, fontSize: 12, padding: '0 12px', display: 'flex', alignItems: 'center', gap: 5 }}>
          <Printer size={13} /> Print
        </button>
        {!readOnly && (
          <>
            <button type="button" className="erp-btn erp-btn-primary" onClick={() => { setMDate(bizDate); setMFolio(folioList[0]?.id || 'FN1'); setMPayTypeId(paymentTypes[0]?.id || ''); setMIsDeposit(false); setMAmount(remaining > 0 ? remaining : 0); setMCurrency('IDR'); setMReferenceNo(''); setMRemark(''); setIsModalOpen(true); }}
              style={{ height: 27, fontSize: 12, padding: '0 12px', display: 'flex', alignItems: 'center', gap: 5 }}>
              <Plus size={13} /> New Payment
            </button>
            <button type="button" className="erp-btn" onClick={() => { setClAccountId(cityLedgerAccounts[0]?.id || ''); setClFolio(folioList[0]?.id || 'FN1'); setClAmount(remaining > 0 ? remaining : 0); setClReferenceNo(''); setClRemark(''); setIsCLOpen(true); }}
              style={{ height: 27, fontSize: 12, padding: '0 12px', display: 'flex', alignItems: 'center', gap: 5 }}>
              <Building2 size={13} /> City Ledger
            </button>
            <button type="button" className="erp-btn" onClick={() => { setRefPayTypeId(paymentTypes[0]?.id || ''); setRefAmount(0); setRefRemark(''); setIsRefundOpen(true); }}
              disabled={!canRefund}
              title={canRefund ? undefined : 'Butuh reservasi tersimpan dan hak Void'}
              style={{ height: 27, fontSize: 12, padding: '0 12px', display: 'flex', alignItems: 'center', gap: 5 }}>
              <RotateCcw size={13} /> Refund
            </button>
            <button type="button" className="erp-btn" onClick={() => { setXferTarget(''); setXferAmount(Math.max(0, remaining)); setXferRemark(''); setIsFolioXferOpen(true); }}
              disabled={transferTargets.length === 0}
              title={transferTargets.length === 0 ? 'Hanya untuk tamu in-house, bila ada kamar lain yang terisi' : undefined}
              style={{ height: 27, fontSize: 12, padding: '0 12px', display: 'flex', alignItems: 'center', gap: 5, opacity: transferTargets.length === 0 ? 0.45 : 1 }}>
              <ArrowLeftRight size={13} /> Folio Transfer
            </button>
            <button type="button" className="erp-btn"
              disabled={!selectedId || payments.find(p => p.id === selectedId)?.isVoided}
              onClick={() => setIsVoidOpen(true)}
              style={{ height: 27, fontSize: 12, padding: '0 12px', display: 'flex', alignItems: 'center', gap: 5, opacity: selectedId ? 1 : 0.45 }}>
              <FileX size={13} /> Void
            </button>
          </>
        )}
        <div style={{ flex: 1 }} />
        <div style={{ display: 'flex', gap: 16, fontSize: 12, alignItems: 'center' }}>
          <span style={{ color: 'var(--text-sub)' }}>Balance Due: <strong style={{ color: remaining > 0 ? '#dc2626' : '#059669' }}>Rp {fmtMoney(remaining)}</strong></span>
          <span style={{ color: 'var(--text-sub)' }}>Paid: <strong>Rp {fmtMoney(netPaid)}</strong></span>
        </div>
      </div>

      {/* ── Summary Cards ── */}
      <div style={{ display: 'flex', gap: 8, padding: '8px 14px', borderBottom: '1px solid var(--border)', background: 'var(--surface-hover)', flexShrink: 0 }}>
        {[
          { label: 'Total Pembayaran', value: totalPayments, color: '#2563eb' },
          { label: 'Total Deposit',    value: totalDeposits, color: '#7c3aed' },
          { label: 'Total Refund',     value: totalRefunds,  color: '#dc2626' },
          { label: 'City Ledger',      value: totalCL,       color: '#059669' },
        ].map(({ label, value, color }) => (
          <div key={label} style={{
            flex: 1, padding: '7px 12px', borderRadius: 4, background: 'var(--surface)',
            border: '1px solid var(--border)', minWidth: 130
          }}>
            <div style={{ fontSize: 11, color: 'var(--text-sub)', marginBottom: 3 }}>{label}</div>
            <div style={{ fontSize: 13.5, fontWeight: 700, color }}>{fmtMoney(value)}</div>
          </div>
        ))}
      </div>

      {/* ── Grid ── */}
      <div style={{ flex: 1, overflowY: 'auto' }}>
        <table style={{ width: '100%', borderCollapse: 'collapse', fontSize: 12 }}>
          <thead>
            <tr style={{ background: 'var(--surface-hover)', position: 'sticky', top: 0, zIndex: 2 }}>
              {[
                { h: '', w: 20 },
                { h: 'Date' }, { h: 'Folio' }, { h: 'Payment Type' },
                { h: 'Ref No' }, { h: 'Currency' }, { h: 'Amount' },
                { h: 'Amount (IDR)', right: true }, { h: 'Deposit Type' },
                { h: 'CL Account' }, { h: 'Remark' }, { h: 'Status' }
              ].map(({ h, w, right }) => (
                <th key={h} style={{
                  padding: '7px 10px', fontSize: 12, fontWeight: 600, color: 'var(--text-sub)',
                  borderBottom: '1px solid var(--border)', whiteSpace: 'nowrap',
                  textAlign: right ? 'right' : 'left',
                  width: w
                }}>{h}</th>
              ))}
            </tr>
          </thead>
          <tbody>
            {rows.length === 0 && (
              <tr><td colSpan={12} style={{ padding: 48, textAlign: 'center', color: 'var(--text-sub)', fontSize: 13 }}>
                Belum ada pembayaran. Gunakan <strong>New Payment</strong>, <strong>City Ledger</strong>, atau <strong>Folio Transfer</strong>.
              </td></tr>
            )}
            {rows.map(pay => {
              const sel = selectedId === pay.id;
              const saved = savedPayments.includes(pay);
              const rowBg = sel
                ? 'rgba(99,102,241,0.10)'
                : pay.isVoided ? 'rgba(239,68,68,0.04)'
                : pay.isRefund ? 'rgba(239,68,68,0.05)'
                : pay.isCityLedger ? 'rgba(16,185,129,0.05)'
                : 'transparent';
              return (
                <tr key={pay.id} onClick={() => { if (!saved) setSelectedId(sel ? null : pay.id); }} style={{
                  background: rowBg, cursor: saved ? 'default' : 'pointer', borderBottom: '1px solid var(--border)',
                  opacity: pay.isVoided ? 0.5 : 1,
                  textDecoration: pay.isVoided ? 'line-through' : 'none'
                }}>
                  <td style={{ padding: '5px 10px' }}>
                    {pay.isVoided    && <FileX size={12} color="#dc2626" />}
                    {pay.isRefund    && <RotateCcw size={12} color="#dc2626" />}
                    {pay.isCityLedger && <Building2 size={12} color="#059669" />}
                    {pay.isDeposit && !pay.isVoided && <CreditCard size={12} color="#7c3aed" />}
                  </td>
                  <td style={{ padding: '5px 10px', whiteSpace: 'nowrap', fontSize: 12 }}>{pay.date}</td>
                  <td style={{ padding: '5px 10px', fontSize: 12 }}>{pay.folioNo}</td>
                  <td style={{ padding: '5px 10px', fontSize: 12, fontWeight: 500 }}>{pay.paymentTypeName}</td>
                  <td style={{ padding: '5px 10px', fontSize: 11, color: 'var(--text-sub)' }}>{pay.referenceNo || '—'}</td>
                  <td style={{ padding: '5px 10px', fontSize: 12 }}>{pay.currency}</td>
                  <td style={{ padding: '5px 10px', textAlign: 'right', fontSize: 12 }}>{fmtMoney(pay.amount)}</td>
                  <td style={{ padding: '5px 10px', textAlign: 'right', fontWeight: 600, fontSize: 12, color: pay.isRefund ? '#dc2626' : 'inherit' }}>{fmtMoney(pay.amountIDR)}</td>
                  <td style={{ padding: '5px 10px', fontSize: 11, color: '#7c3aed' }}>{pay.depositTypeName || '—'}</td>
                  <td style={{ padding: '5px 10px', fontSize: 11, color: '#059669' }}>{pay.cityLedgerAccountName || '—'}</td>
                  <td style={{ padding: '5px 10px', fontSize: 11, color: 'var(--text-sub)', maxWidth: 130, overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>{pay.remark}</td>
                  <td style={{ padding: '5px 10px', fontSize: 11 }}>
                    <span style={{
                      padding: '2px 6px', borderRadius: 2, fontWeight: 600, fontSize: 10,
                      background: pay.isVoided ? '#f3f4f6' : !saved ? '#fef3c7' : pay.isRefund ? '#fee2e2' : '#dcfce7',
                      color: pay.isVoided ? '#6b7280' : !saved ? '#92400e' : pay.isRefund ? '#b91c1c' : '#15803d'
                    }}>{pay.isVoided ? 'VOID' : !saved ? 'BELUM DISIMPAN' : pay.isRefund ? 'REFUND' : 'PAID'}</span>
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>

      {/* ── Footer ── */}
      <div style={{
        padding: '7px 14px', borderTop: '1px solid var(--border)', background: 'var(--surface-hover)',
        display: 'flex', gap: 20, fontSize: 12.5, flexShrink: 0, alignItems: 'center'
      }}>
        <span>Sisa Tagihan: <strong style={{ color: remaining > 0 ? '#dc2626' : '#059669' }}>Rp {fmtMoney(remaining)}</strong></span>
        <span>Deposit: <strong style={{ color: '#7c3aed' }}>Rp {fmtMoney(totalDeposits)}</strong></span>
        <span style={{ marginLeft: 'auto', fontSize: 13, fontWeight: 700 }}>Total Dibayar: Rp {fmtMoney(netPaid)}</span>
      </div>

      {/* ═══ MODAL: NEW PAYMENT ═══════════════════════════════════════ */}
      {isModalOpen && (
        <div style={overlayStyle} onClick={() => setIsModalOpen(false)}>
          <div style={{ width: 580, background: 'var(--surface)', borderRadius: 6, boxShadow: '0 20px 45px rgba(0,0,0,0.42)', border: '1px solid var(--border)', display: 'flex', flexDirection: 'column', maxHeight: '90vh', overflow: 'hidden' }} onClick={e => e.stopPropagation()}>
            <div style={{ padding: '11px 16px', background: 'var(--surface-hover)', borderBottom: '1px solid var(--border)', display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
              <span style={{ fontSize: 14, fontWeight: 700 }}>New Payment</span>
              <button type="button" onClick={() => setIsModalOpen(false)} style={{ background: 'transparent', border: 'none', cursor: 'pointer' }}><X size={15} color="var(--text-sub)" /></button>
            </div>
            <div style={{ padding: '16px 18px', display: 'flex', flexDirection: 'column', gap: 11, fontSize: 12.5, overflowY: 'auto', flex: 1 }}>
              {[
                { label: 'Date', body: <input type="date" className="erp-input" value={mDate} onChange={e => setMDate(e.target.value)} style={{ height: 28, flex: 1 }} /> },
                { label: 'Folio', body: <select className="erp-select" value={mFolio} onChange={e => setMFolio(e.target.value)} style={{ height: 28, flex: 1 }}>{folioList.map(f => <option key={f.id} value={f.id}>{f.id} — {f.label}</option>)}</select> },
                { label: 'Payment Type', body: <select className="erp-select" value={mPayTypeId} onChange={e => setMPayTypeId(e.target.value)} style={{ height: 28, flex: 1 }}>{paymentTypes.map(p => <option key={p.id} value={p.id}>{p.name}</option>)}</select> },
              ].map(({ label, body }) => (
                <div key={label} style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
                  <label style={{ minWidth: 120, fontSize: 12, color: 'var(--text-sub)' }}>{label}</label>
                  {body}
                </div>
              ))}

              {selectedPayType?.requiresCardSwipe && (
                <div style={{ padding: '8px 12px', background: 'rgba(37,99,235,0.06)', borderRadius: 4, border: '1px solid rgba(37,99,235,0.2)', fontSize: 12, color: '#1d4ed8' }}>
                  <CreditCard size={12} style={{ marginRight: 5 }} />
                  Gesek kartu kredit di mesin EDC sebelum menyimpan pembayaran ini.
                </div>
              )}

              <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
                <label style={{ minWidth: 120, fontSize: 12, color: 'var(--text-sub)' }}>Currency</label>
                <select className="erp-select" value={mCurrency} onChange={e => setMCurrency(e.target.value)} style={{ height: 28, width: 90 }}>
                  {currencies.map(c => <option key={c.code} value={c.code}>{c.code}</option>)}
                </select>
                {mCurrency !== 'IDR' && (
                  <span style={{ fontSize: 11.5, color: 'var(--text-sub)' }}>Rate: 1 {mCurrency} = Rp {fmtMoney(selectedCurrency?.rate || 0)}</span>
                )}
              </div>

              <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
                <label style={{ minWidth: 120, fontSize: 12, color: 'var(--text-sub)' }}>Amount{mCurrency !== 'IDR' ? ` (${mCurrency})` : ''}</label>
                <input type="number" className="erp-input" value={mAmount} min={0} onChange={e => setMAmount(parseFloat(e.target.value) || 0)} style={{ height: 28, flex: 1, textAlign: 'right' }} />
              </div>

              {mCurrency !== 'IDR' && (
                <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
                  <label style={{ minWidth: 120, fontSize: 12, color: 'var(--text-sub)' }}>Amount (IDR)</label>
                  <input type="number" readOnly value={mAmountIDR} style={{ height: 28, flex: 1, textAlign: 'right', background: 'rgba(250,240,150,0.3)', border: '1px solid var(--border)', borderRadius: 3, padding: '0 8px', fontSize: 12 }} />
                </div>
              )}

              <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
                <label style={{ minWidth: 120, fontSize: 12, color: 'var(--text-sub)' }}>Reference No</label>
                <input type="text" className="erp-input" value={mReferenceNo} onChange={e => setMReferenceNo(e.target.value)} style={{ height: 28, flex: 1 }} placeholder="No. bukti / approval code" />
              </div>

              <div style={{ display: 'flex', alignItems: 'flex-start', gap: 10 }}>
                <label style={{ minWidth: 120, fontSize: 12, color: 'var(--text-sub)', paddingTop: 4 }}>Remark</label>
                <textarea className="erp-input" value={mRemark} onChange={e => setMRemark(e.target.value)} rows={2} style={{ flex: 1, fontSize: 12, resize: 'vertical' }} />
              </div>

              <label style={{ display: 'flex', alignItems: 'center', gap: 8, cursor: 'pointer', fontSize: 12.5 }}>
                <input type="checkbox" checked={mIsDeposit} onChange={e => setMIsDeposit(e.target.checked)} />
                Tandai sebagai Deposit
              </label>
              {mIsDeposit && (
                <div style={{ display: 'flex', alignItems: 'center', gap: 10, paddingLeft: 22 }}>
                  <label style={{ minWidth: 100, fontSize: 12, color: 'var(--text-sub)' }}>Deposit Type</label>
                  <select className="erp-select" value={mDepTypeId} onChange={e => setMDepTypeId(e.target.value)} style={{ height: 28, flex: 1 }}>
                    {depositTypes.map(d => <option key={d.id} value={d.id}>{d.name}</option>)}
                  </select>
                </div>
              )}

              <div style={{ padding: '7px 12px', background: 'var(--surface-hover)', borderRadius: 4, fontSize: 12, display: 'flex', gap: 16 }}>
                <span>Saldo: <strong style={{ color: remaining > 0 ? '#dc2626' : '#059669' }}>Rp {fmtMoney(remaining)}</strong></span>
                {mAmountIDR > 0 && <span>Sisa setelah bayar: <strong style={{ color: (remaining - mAmountIDR) > 0 ? '#dc2626' : '#059669' }}>Rp {fmtMoney(remaining - mAmountIDR)}</strong></span>}
              </div>
            </div>
            <div style={{ padding: '9px 16px', borderTop: '1px solid var(--border)', background: 'var(--surface-hover)', display: 'flex', justifyContent: 'flex-end', gap: 8 }}>
              <button type="button" className="erp-btn erp-btn-primary" onClick={handleSavePayment} disabled={mAmount <= 0} style={{ height: 30, fontSize: 13, padding: '0 20px', fontWeight: 600 }}>Save</button>
              <button type="button" className="erp-btn" onClick={() => setIsModalOpen(false)} style={{ height: 30, fontSize: 13, padding: '0 14px' }}>Close</button>
            </div>
          </div>
        </div>
      )}

      {/* ═══ MODAL: CITY LEDGER ══════════════════════════════════════ */}
      {isCLOpen && (
        <div style={overlayStyle} onClick={() => setIsCLOpen(false)}>
          <div style={{ width: 480, background: 'var(--surface)', borderRadius: 6, boxShadow: '0 20px 45px rgba(0,0,0,0.42)', border: '1px solid var(--border)', overflow: 'hidden' }} onClick={e => e.stopPropagation()}>
            <div style={{ padding: '11px 16px', background: 'var(--surface-hover)', borderBottom: '1px solid var(--border)', display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
              <span style={{ fontSize: 14, fontWeight: 700 }}>City Ledger / Direct Billing</span>
              <button type="button" onClick={() => setIsCLOpen(false)} style={{ background: 'transparent', border: 'none', cursor: 'pointer' }}><X size={15} color="var(--text-sub)" /></button>
            </div>
            <div style={{ padding: '16px 18px', display: 'flex', flexDirection: 'column', gap: 11, fontSize: 12.5 }}>
              <p style={{ margin: 0, fontSize: 12, color: 'var(--text-sub)' }}>Tagihan akan dibebankan ke akun City Ledger yang dipilih. Pastikan perusahaan telah menyetujui direct billing.</p>
              <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
                <label style={{ minWidth: 120, fontSize: 12, color: 'var(--text-sub)' }}>CL Account</label>
                <select className="erp-select" value={clAccountId} onChange={e => setClAccountId(e.target.value)} style={{ height: 28, flex: 1 }}>
                  {cityLedgerAccounts.map(a => <option key={a.id} value={a.id}>{a.name}</option>)}
                </select>
              </div>
              {clAccountId && (
                <div style={{ padding: '6px 12px', background: 'rgba(16,185,129,0.06)', borderRadius: 4, fontSize: 12, color: '#059669' }}>
                  Credit Limit: Rp {fmtMoney(cityLedgerAccounts.find(a => a.id === clAccountId)?.creditLimit || 0)}
                </div>
              )}
              {[
                { label: 'Folio', body: <select className="erp-select" value={clFolio} onChange={e => setClFolio(e.target.value)} style={{ height: 28, flex: 1 }}>{folioList.map(f => <option key={f.id} value={f.id}>{f.id} — {f.label}</option>)}</select> },
                { label: 'Amount (IDR)', body: <input type="number" className="erp-input" value={clAmount} min={0} onChange={e => setClAmount(parseFloat(e.target.value) || 0)} style={{ height: 28, flex: 1, textAlign: 'right' }} /> },
                { label: 'Reference No', body: <input type="text" className="erp-input" value={clReferenceNo} onChange={e => setClReferenceNo(e.target.value)} style={{ height: 28, flex: 1 }} placeholder="No. surat atau PO" /> }
              ].map(({ label, body }) => (
                <div key={label} style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
                  <label style={{ minWidth: 120, fontSize: 12, color: 'var(--text-sub)' }}>{label}</label>
                  {body}
                </div>
              ))}
              <div style={{ display: 'flex', alignItems: 'flex-start', gap: 10 }}>
                <label style={{ minWidth: 120, fontSize: 12, color: 'var(--text-sub)', paddingTop: 4 }}>Remark</label>
                <textarea className="erp-input" value={clRemark} onChange={e => setClRemark(e.target.value)} rows={2} style={{ flex: 1, fontSize: 12, resize: 'vertical' }} />
              </div>
            </div>
            <div style={{ padding: '9px 16px', borderTop: '1px solid var(--border)', background: 'var(--surface-hover)', display: 'flex', justifyContent: 'flex-end', gap: 8 }}>
              <button type="button" className="erp-btn erp-btn-primary" onClick={handleSaveCityLedger} disabled={clAmount <= 0} style={{ height: 30, fontSize: 13, padding: '0 20px' }}>Save</button>
              <button type="button" className="erp-btn" onClick={() => setIsCLOpen(false)} style={{ height: 30, fontSize: 13, padding: '0 14px' }}>Close</button>
            </div>
          </div>
        </div>
      )}

      {/* ═══ MODAL: REFUND ═══════════════════════════════════════════ */}
      {isRefundOpen && (
        <div style={overlayStyle} onClick={() => setIsRefundOpen(false)}>
          <div style={{ width: 400, background: 'var(--surface)', borderRadius: 6, boxShadow: '0 20px 45px rgba(0,0,0,0.42)', border: '1px solid var(--border)', overflow: 'hidden' }} onClick={e => e.stopPropagation()}>
            <div style={{ padding: '11px 16px', background: 'rgba(239,68,68,0.07)', borderBottom: '1px solid rgba(239,68,68,0.2)', display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
              <span style={{ fontSize: 14, fontWeight: 700, color: '#dc2626' }}>Refund Payment</span>
              <button type="button" onClick={() => setIsRefundOpen(false)} style={{ background: 'transparent', border: 'none', cursor: 'pointer' }}><X size={15} color="#dc2626" /></button>
            </div>
            <div style={{ padding: '16px 18px', display: 'flex', flexDirection: 'column', gap: 11, fontSize: 12.5 }}>
              <p style={{ margin: 0, fontSize: 12, color: 'var(--text-sub)' }}>Refund akan dicatat sebagai entry negatif pada folio. Pastikan telah mendapat otorisasi dari supervisor.</p>
              {[
                { label: 'Refund Via', body: <select className="erp-select" value={refPayTypeId} onChange={e => setRefPayTypeId(e.target.value)} style={{ height: 28, flex: 1 }}>{paymentTypes.map(p => <option key={p.id} value={p.id}>{p.name}</option>)}</select> },
                { label: 'Amount (IDR)', body: <input type="number" className="erp-input" value={refAmount} min={0} onChange={e => setRefAmount(parseFloat(e.target.value) || 0)} style={{ height: 28, flex: 1, textAlign: 'right' }} /> }
              ].map(({ label, body }) => (
                <div key={label} style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
                  <label style={{ minWidth: 110, fontSize: 12, color: 'var(--text-sub)' }}>{label}</label>
                  {body}
                </div>
              ))}
              <div style={{ display: 'flex', alignItems: 'flex-start', gap: 10 }}>
                <label style={{ minWidth: 110, fontSize: 12, color: 'var(--text-sub)', paddingTop: 4 }}>Remark</label>
                <textarea className="erp-input" value={refRemark} onChange={e => setRefRemark(e.target.value)} rows={2} style={{ flex: 1, fontSize: 12, resize: 'vertical' }} placeholder="Alasan refund..." />
              </div>
            </div>
            <div style={{ padding: '9px 16px', borderTop: '1px solid var(--border)', background: 'var(--surface-hover)', display: 'flex', justifyContent: 'flex-end', gap: 8 }}>
              <button type="button" onClick={handleSaveRefund} disabled={refAmount <= 0}
                style={{ height: 30, fontSize: 13, padding: '0 16px', background: '#dc2626', color: '#fff', border: 'none', borderRadius: 3, cursor: refAmount > 0 ? 'pointer' : 'not-allowed', fontWeight: 600, opacity: refAmount > 0 ? 1 : 0.5 }}>Refund</button>
              <button type="button" className="erp-btn" onClick={() => setIsRefundOpen(false)} style={{ height: 30, fontSize: 13, padding: '0 14px' }}>Cancel</button>
            </div>
          </div>
        </div>
      )}

      {/* ═══ MODAL: FOLIO TRANSFER ════════════════════════════════════ */}
      {isFolioXferOpen && (
        <div style={overlayStyle} onClick={() => setIsFolioXferOpen(false)}>
          <div style={{ width: 440, background: 'var(--surface)', borderRadius: 6, boxShadow: '0 20px 45px rgba(0,0,0,0.42)', border: '1px solid var(--border)', overflow: 'hidden' }} onClick={e => e.stopPropagation()}>
            <div style={{ padding: '11px 16px', background: 'var(--surface-hover)', borderBottom: '1px solid var(--border)', display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
              <span style={{ fontSize: 14, fontWeight: 700 }}>Folio Transfer</span>
              <button type="button" onClick={() => setIsFolioXferOpen(false)} style={{ background: 'transparent', border: 'none', cursor: 'pointer' }}><X size={15} color="var(--text-sub)" /></button>
            </div>
            <div style={{ padding: '16px 18px', display: 'flex', flexDirection: 'column', gap: 11, fontSize: 12.5 }}>
              <p style={{ margin: 0, fontSize: 12, color: 'var(--text-sub)' }}>Sebagian atau seluruh tagihan kamar ini ditanggung kamar lain yang sedang menginap.</p>
              <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
                <label style={{ minWidth: 110, fontSize: 12, color: 'var(--text-sub)' }}>Pindahkan ke</label>
                <select className="erp-select" value={xferTarget} onChange={e => setXferTarget(e.target.value)} style={{ height: 28, flex: 1 }}>
                  <option value="">Pilih kamar</option>
                  {transferTargets.map(t => <option key={t.reservationId} value={t.reservationId}>{t.label}</option>)}
                </select>
              </div>
              <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
                <label style={{ minWidth: 110, fontSize: 12, color: 'var(--text-sub)' }}>Amount (IDR)</label>
                <input type="number" className="erp-input" value={xferAmount} min={0} onChange={e => setXferAmount(parseFloat(e.target.value) || 0)} style={{ height: 28, flex: 1, textAlign: 'right' }} />
              </div>
              <div style={{ display: 'flex', alignItems: 'flex-start', gap: 10 }}>
                <label style={{ minWidth: 110, fontSize: 12, color: 'var(--text-sub)', paddingTop: 4 }}>Remark</label>
                <textarea className="erp-input" value={xferRemark} onChange={e => setXferRemark(e.target.value)} rows={2} style={{ flex: 1, fontSize: 12, resize: 'vertical' }} />
              </div>
            </div>
            <div style={{ padding: '9px 16px', borderTop: '1px solid var(--border)', background: 'var(--surface-hover)', display: 'flex', justifyContent: 'flex-end', gap: 8 }}>
              <button type="button" className="erp-btn erp-btn-primary" onClick={handleSaveFolioXfer} disabled={xferAmount <= 0 || !xferTarget} style={{ height: 30, fontSize: 13, padding: '0 16px' }}>Transfer</button>
              <button type="button" className="erp-btn" onClick={() => setIsFolioXferOpen(false)} style={{ height: 30, fontSize: 13, padding: '0 14px' }}>Cancel</button>
            </div>
          </div>
        </div>
      )}

      {/* ═══ MODAL: VOID ═════════════════════════════════════════════ */}
      {isVoidOpen && (
        <div style={overlayStyle} onClick={() => setIsVoidOpen(false)}>
          <div style={{ width: 380, background: 'var(--surface)', borderRadius: 6, boxShadow: '0 20px 45px rgba(0,0,0,0.42)', border: '1px solid var(--border)', overflow: 'hidden' }} onClick={e => e.stopPropagation()}>
            <div style={{ padding: '11px 16px', background: 'rgba(239,68,68,0.08)', borderBottom: '1px solid rgba(239,68,68,0.2)', display: 'flex', alignItems: 'center', gap: 8 }}>
              <AlertCircle size={14} color="#dc2626" />
              <span style={{ fontSize: 14, fontWeight: 700, color: '#dc2626' }}>Void Payment</span>
            </div>
            <div style={{ padding: '14px 16px', fontSize: 12.5 }}>
              <p style={{ margin: '0 0 12px', fontSize: 12, color: 'var(--text-sub)' }}>Pembayaran yang di-void tidak dapat dipulihkan. Pilih alasan void.</p>
              <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
                <label style={{ fontSize: 12, color: 'var(--text-sub)', minWidth: 95 }}>Void Reason</label>
                <select className="erp-select" value={voidReason} onChange={e => setVoidReason(e.target.value)} style={{ height: 28, flex: 1 }}>
                  {VOID_REASONS.map(r => <option key={r}>{r}</option>)}
                </select>
              </div>
            </div>
            <div style={{ padding: '9px 16px', borderTop: '1px solid var(--border)', background: 'var(--surface-hover)', display: 'flex', justifyContent: 'flex-end', gap: 8 }}>
              <button type="button" onClick={handleVoid} style={{ height: 29, fontSize: 13, padding: '0 16px', background: '#dc2626', color: '#fff', border: 'none', borderRadius: 3, cursor: 'pointer', fontWeight: 600 }}>Void</button>
              <button type="button" className="erp-btn" onClick={() => setIsVoidOpen(false)} style={{ height: 29, fontSize: 13, padding: '0 14px' }}>Cancel</button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

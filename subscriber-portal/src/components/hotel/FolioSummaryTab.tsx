'use client';

import React, { useState } from 'react';
import {
  Printer, Edit3, FileX, X, AlertCircle,
  Lock, Unlock, SplitSquareHorizontal, Receipt
} from 'lucide-react';

// ─────────────────────────────────────────────────────────────────
// Types
// ─────────────────────────────────────────────────────────────────

export type CreditLimitType = 'unlimited' | 'up_to_folio_balance' | 'up_to_credit_limit';

export interface FolioEntry {
  id: string;
  folioNo: string;
  guestName: string;
  checkIn: string;
  checkOut: string;
  description: string;
  totalCharges: number;
  totalPayments: number;
  balance: number;
  isClosed: boolean;
  isMaster: boolean;
  parentFolioId?: string;
  creditLimitType: CreditLimitType;
  creditLimit: number;
  isDailyCredit: boolean;
  discountAmount: number;
  remark: string;
  generateBillNo: boolean;
  billNo?: string;
}

export interface FolioSummaryTabProps {
  guestName: string;
  checkInDate: string;
  checkOutDate: string;
  folios: FolioEntry[];
  onChange: (folios: FolioEntry[]) => void;
  readOnly?: boolean;
  businessDate?: string;
  notify?: (msg: string, isSuccess?: boolean) => void;
  onOpenFolioPrint?: (mode: 'folio_summary' | 'folio_details' | 'master_summary' | 'master_details') => void;
}

// ─────────────────────────────────────────────────────────────────
// Helpers
// ─────────────────────────────────────────────────────────────────

const fmtMoney = (n: number) =>
  n.toLocaleString('id-ID', { minimumFractionDigits: 2, maximumFractionDigits: 2 });
const uid = () => Math.random().toString(36).slice(2, 10);
const VOID_REASONS = ['Kesalahan input', 'Permintaan tamu', 'Koreksi manajer', 'Lainnya'];

// ─────────────────────────────────────────────────────────────────
// Component
// ─────────────────────────────────────────────────────────────────

export default function FolioSummaryTab({
  guestName,
  checkInDate,
  checkOutDate,
  folios,
  onChange,
  readOnly = false,
  businessDate,
  notify,
  onOpenFolioPrint
}: FolioSummaryTabProps) {
  const [selectedId, setSelectedId]     = useState<string | null>(null);
  const [showClose, setShowClose]       = useState(false);
  const [isEditOpen, setIsEditOpen]     = useState(false);
  const [editTarget, setEditTarget]     = useState<FolioEntry | null>(null);
  const [isSplitOpen, setIsSplitOpen]   = useState(false);
  const [isVoidOpen, setIsVoidOpen]     = useState(false);
  const [voidTarget, setVoidTarget]     = useState<string | null>(null);
  const [voidReason, setVoidReason]     = useState(VOID_REASONS[0]);
  const [isPrintOpen, setIsPrintOpen]   = useState(false);

  // Edit form state
  const [eCreditType, setECreditType]       = useState<CreditLimitType>('unlimited');
  const [eCreditLimit, setECreditLimit]     = useState<number>(0);
  const [eIsDailyCredit, setEIsDailyCredit] = useState(false);
  const [eDiscount, setEDiscount]           = useState<number>(0);
  const [eRemark, setERemark]               = useState('');
  const [eGenerateBillNo, setEGenerateBillNo] = useState(false);

  // Split form state
  const [splitNewGuestName, setSplitNewGuestName] = useState('');
  const [splitCheckIn, setSplitCheckIn]           = useState(checkInDate);
  const [splitCheckOut, setSplitCheckOut]         = useState(checkOutDate);
  const [splitDescription, setSplitDescription]   = useState('Split Folio');
  const [splitFromFolioId, setSplitFromFolioId]   = useState<string>('');

  const visibleFolios = showClose ? folios : folios.filter(f => !f.isClosed || f.isMaster);
  const totalBalance  = folios.reduce((a, f) => a + f.balance, 0);
  const selected      = folios.find(f => f.id === selectedId);

  const overlayStyle: React.CSSProperties = {
    position: 'fixed', inset: 0, background: 'rgba(15,23,42,0.72)',
    backdropFilter: 'blur(3px)', zIndex: 12000,
    display: 'flex', alignItems: 'center', justifyContent: 'center', padding: 16
  };

  const openEdit = (f: FolioEntry) => {
    setEditTarget(f);
    setECreditType(f.creditLimitType);
    setECreditLimit(f.creditLimit);
    setEIsDailyCredit(f.isDailyCredit);
    setEDiscount(f.discountAmount);
    setERemark(f.remark);
    setEGenerateBillNo(f.generateBillNo);
    setIsEditOpen(true);
  };

  const handleSaveEdit = () => {
    if (!editTarget) return;
    onChange(folios.map(f => f.id === editTarget.id ? {
      ...f,
      creditLimitType: eCreditType,
      creditLimit: eCreditLimit,
      isDailyCredit: eIsDailyCredit,
      discountAmount: eDiscount,
      remark: eRemark,
      generateBillNo: eGenerateBillNo,
      billNo: eGenerateBillNo ? (f.billNo || `BL${uid().toUpperCase()}`) : f.billNo
    } : f));
    setIsEditOpen(false);
    if (notify) notify('Folio berhasil diperbarui.', true);
  };

  const handleToggleClose = (folioId: string) => {
    const f = folios.find(x => x.id === folioId);
    if (!f) return;
    if (f.isMaster) { if (notify) notify('Master folio tidak dapat ditutup.', false); return; }
    const isClosing = !f.isClosed;
    onChange(folios.map(x => x.id === folioId ? { ...x, isClosed: isClosing } : x));
    if (notify) notify(isClosing ? `Folio ${f.folioNo} ditutup.` : `Folio ${f.folioNo} dibuka kembali.`, true);
  };

  const handleSplit = () => {
    const parent = folios.find(f => f.id === splitFromFolioId);
    if (!parent) return;
    const newFolio: FolioEntry = {
      id: uid(), folioNo: `FN${folios.length + 1}`,
      guestName: splitNewGuestName || guestName,
      checkIn: splitCheckIn, checkOut: splitCheckOut,
      description: splitDescription,
      totalCharges: 0, totalPayments: 0, balance: 0,
      isClosed: false, isMaster: false, parentFolioId: splitFromFolioId,
      creditLimitType: 'unlimited', creditLimit: 0, isDailyCredit: false,
      discountAmount: 0, remark: '', generateBillNo: false
    };
    onChange([...folios, newFolio]);
    setIsSplitOpen(false);
    if (notify) notify(`Split Folio ${newFolio.folioNo} berhasil dibuat.`, true);
  };

  const handleVoid = () => {
    if (!voidTarget) return;
    const f = folios.find(x => x.id === voidTarget);
    if (f?.isMaster) { if (notify) notify('Master folio tidak dapat di-void.', false); return; }
    onChange(folios.filter(x => x.id !== voidTarget));
    setIsVoidOpen(false);
    setVoidTarget(null);
    if (notify) notify('Folio berhasil dihapus.', true);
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
        <button type="button" className="erp-btn" onClick={() => setIsPrintOpen(true)}
          style={{ height: 27, fontSize: 12, padding: '0 12px', display: 'flex', alignItems: 'center', gap: 5 }}>
          <Printer size={13} /> Print Folio Summary
        </button>
        {!readOnly && (
          <>
            <button type="button" className="erp-btn" onClick={() => {
              setSplitFromFolioId(selectedId || folios.find(f => f.isMaster)?.id || '');
              setSplitNewGuestName(''); setSplitCheckIn(checkInDate); setSplitCheckOut(checkOutDate);
              setSplitDescription('Split Folio'); setIsSplitOpen(true);
            }}
              style={{ height: 27, fontSize: 12, padding: '0 12px', display: 'flex', alignItems: 'center', gap: 5 }}>
              <SplitSquareHorizontal size={13} /> Split Folio
            </button>
            <button type="button" className="erp-btn"
              disabled={!selectedId || selected?.isClosed}
              onClick={() => { if (selected && !selected.isClosed) openEdit(selected); }}
              style={{ height: 27, fontSize: 12, padding: '0 12px', display: 'flex', alignItems: 'center', gap: 5, opacity: (selectedId && !selected?.isClosed) ? 1 : 0.45 }}>
              <Edit3 size={13} /> Edit
            </button>
            <button type="button" className="erp-btn"
              disabled={!selectedId || selected?.isMaster}
              onClick={() => { setVoidTarget(selectedId); setIsVoidOpen(true); }}
              style={{ height: 27, fontSize: 12, padding: '0 12px', display: 'flex', alignItems: 'center', gap: 5, opacity: (selectedId && !selected?.isMaster) ? 1 : 0.45 }}>
              <FileX size={13} /> Void
            </button>
            {selectedId && (
              <button type="button" className="erp-btn"
                disabled={selected?.isMaster}
                onClick={() => handleToggleClose(selectedId)}
                style={{
                  height: 27, fontSize: 12, padding: '0 12px',
                  display: 'flex', alignItems: 'center', gap: 5,
                  opacity: selected?.isMaster ? 0.45 : 1,
                  borderColor: selected?.isClosed ? '#22c55e' : 'var(--border)',
                  color: selected?.isClosed ? '#15803d' : 'var(--text-main)'
                }}>
                {selected?.isClosed ? <><Unlock size={13} /> Open Folio</> : <><Lock size={13} /> Close Folio</>}
              </button>
            )}
          </>
        )}
        <div style={{ flex: 1 }} />
        <label style={{ display: 'flex', alignItems: 'center', gap: 6, fontSize: 12, cursor: 'pointer', color: 'var(--text-sub)' }}>
          <input type="checkbox" checked={showClose} onChange={e => setShowClose(e.target.checked)} />
          Show Close Folio
        </label>
      </div>

      {/* ── Grid ── */}
      <div style={{ flex: 1, overflowY: 'auto' }}>
        <table style={{ width: '100%', borderCollapse: 'collapse', fontSize: 12 }}>
          <thead>
            <tr style={{ background: 'var(--surface-hover)', position: 'sticky', top: 0, zIndex: 2 }}>
              {[
                { h: '', w: 24 },
                { h: 'Folio No' }, { h: 'Guest Name' }, { h: 'Description' },
                { h: 'Check In' }, { h: 'Check Out' },
                { h: 'Charges', right: true }, { h: 'Payments', right: true },
                { h: 'Discount', right: true }, { h: 'Balance', right: true },
                { h: 'Status' }, { h: 'Bill No' }
              ].map(({ h, w, right }) => (
                <th key={h} style={{
                  padding: '7px 10px', fontSize: 12, fontWeight: 600, color: 'var(--text-sub)',
                  borderBottom: '1px solid var(--border)', whiteSpace: 'nowrap',
                  textAlign: right ? 'right' : 'left', width: w
                }}>{h}</th>
              ))}
            </tr>
          </thead>
          <tbody>
            {visibleFolios.length === 0 && (
              <tr><td colSpan={12} style={{ padding: 48, textAlign: 'center', color: 'var(--text-sub)', fontSize: 13 }}>
                Belum ada folio tambahan. Gunakan <strong>Split Folio</strong> untuk memisahkan tagihan.
              </td></tr>
            )}
            {visibleFolios.map(f => {
              const sel = selectedId === f.id;
              return (
                <tr key={f.id} onClick={() => setSelectedId(sel ? null : f.id)} style={{
                  background: sel ? 'rgba(99,102,241,0.10)' : f.isClosed ? 'rgba(100,100,100,0.04)' : 'transparent',
                  cursor: 'pointer', borderBottom: '1px solid var(--border)',
                  color: f.isClosed ? 'var(--text-sub)' : 'var(--text-main)'
                }}>
                  <td style={{ padding: '5px 10px' }}>
                    {f.isMaster && <span style={{ fontSize: 9.5, background: '#3b82f6', color: '#fff', padding: '1px 4px', borderRadius: 2 }}>M</span>}
                    {f.isClosed && !f.isMaster && <Lock size={11} color="#888" />}
                    {!f.isClosed && !f.isMaster && f.parentFolioId && <SplitSquareHorizontal size={11} color="#a855f7" />}
                  </td>
                  <td style={{ padding: '5px 10px', fontWeight: 600, fontSize: 12 }}>{f.folioNo}</td>
                  <td style={{ padding: '5px 10px', fontSize: 12 }}>{f.guestName}</td>
                  <td style={{ padding: '5px 10px', color: 'var(--text-sub)', fontSize: 11.5 }}>{f.description}</td>
                  <td style={{ padding: '5px 10px', whiteSpace: 'nowrap', fontSize: 12 }}>{f.checkIn}</td>
                  <td style={{ padding: '5px 10px', whiteSpace: 'nowrap', fontSize: 12 }}>{f.checkOut}</td>
                  <td style={{ padding: '5px 10px', textAlign: 'right', fontSize: 12 }}>{fmtMoney(f.totalCharges)}</td>
                  <td style={{ padding: '5px 10px', textAlign: 'right', fontSize: 12 }}>{fmtMoney(f.totalPayments)}</td>
                  <td style={{ padding: '5px 10px', textAlign: 'right', fontSize: 12, color: '#059669' }}>{f.discountAmount > 0 ? fmtMoney(f.discountAmount) : '—'}</td>
                  <td style={{ padding: '5px 10px', textAlign: 'right', fontWeight: 700, fontSize: 12, color: f.balance > 0 ? '#dc2626' : f.balance < 0 ? '#059669' : 'inherit' }}>{fmtMoney(f.balance)}</td>
                  <td style={{ padding: '5px 10px' }}>
                    <span style={{
                      fontSize: 10, padding: '2px 6px', borderRadius: 2, fontWeight: 700,
                      background: f.isClosed ? '#f3f4f6' : '#dcfce7',
                      color: f.isClosed ? '#6b7280' : '#15803d'
                    }}>{f.isClosed ? 'CLOSED' : 'OPEN'}</span>
                  </td>
                  <td style={{ padding: '5px 10px', color: 'var(--text-sub)', fontSize: 11.5 }}>{f.billNo || '—'}</td>
                </tr>
              );
            })}
          </tbody>
          {folios.length > 1 && (
            <tfoot>
              <tr style={{ background: 'var(--surface-hover)', fontWeight: 700 }}>
                <td colSpan={6} style={{ padding: '6px 10px', fontSize: 12, textAlign: 'right', color: 'var(--text-sub)' }}>TOTAL</td>
                <td style={{ padding: '6px 10px', textAlign: 'right', fontSize: 12 }}>{fmtMoney(folios.reduce((a, f) => a + f.totalCharges, 0))}</td>
                <td style={{ padding: '6px 10px', textAlign: 'right', fontSize: 12 }}>{fmtMoney(folios.reduce((a, f) => a + f.totalPayments, 0))}</td>
                <td style={{ padding: '6px 10px', textAlign: 'right', fontSize: 12, color: '#059669' }}>{fmtMoney(folios.reduce((a, f) => a + f.discountAmount, 0))}</td>
                <td style={{ padding: '6px 10px', textAlign: 'right', fontSize: 12, color: totalBalance > 0 ? '#dc2626' : totalBalance < 0 ? '#059669' : 'inherit' }}>{fmtMoney(totalBalance)}</td>
                <td colSpan={2} />
              </tr>
            </tfoot>
          )}
        </table>
      </div>

      {/* ═══ MODAL: EDIT FOLIO ════════════════════════════════════════ */}
      {isEditOpen && editTarget && (
        <div style={overlayStyle} onClick={() => setIsEditOpen(false)}>
          <div style={{ width: 540, background: 'var(--surface)', borderRadius: 6, boxShadow: '0 20px 45px rgba(0,0,0,0.42)', border: '1px solid var(--border)', display: 'flex', flexDirection: 'column', maxHeight: '90vh', overflow: 'hidden' }} onClick={e => e.stopPropagation()}>
            <div style={{ padding: '11px 16px', background: 'var(--surface-hover)', borderBottom: '1px solid var(--border)', display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
              <span style={{ fontSize: 14, fontWeight: 700 }}>Edit Folio — {editTarget.folioNo}</span>
              <button type="button" onClick={() => setIsEditOpen(false)} style={{ background: 'transparent', border: 'none', cursor: 'pointer' }}><X size={15} color="var(--text-sub)" /></button>
            </div>
            <div style={{ padding: '16px 18px', overflowY: 'auto', flex: 1, display: 'flex', flexDirection: 'column', gap: 12 }}>

              {/* Credit Limit */}
              <div style={{ border: '1px solid var(--border)', borderRadius: 4, padding: '12px 16px' }}>
                <div style={{ fontSize: 12, fontWeight: 700, color: 'var(--text-sub)', marginBottom: 10, textTransform: 'uppercase', letterSpacing: '0.04em' }}>Folio Credit Limit</div>
                {([
                  { val: 'unlimited', title: 'Unlimited', desc: 'Tidak ada batasan saldo. Extra charge dapat diposting tanpa konfirmasi.' },
                  { val: 'up_to_folio_balance', title: 'Up to Folio Balance', desc: 'Posting melebihi saldo akan memunculkan konfirmasi pop-up.' },
                  { val: 'up_to_credit_limit', title: 'Up to Credit Limit', desc: 'Izinkan posting hingga nominal kredit yang ditentukan.' }
                ] as const).map(({ val, title, desc }) => (
                  <label key={val} style={{ display: 'flex', alignItems: 'flex-start', gap: 10, fontSize: 12.5, cursor: 'pointer', marginBottom: 10 }}>
                    <input type="radio" name="creditType" checked={eCreditType === val} onChange={() => setECreditType(val)} style={{ marginTop: 2 }} />
                    <div>
                      <strong>{title}</strong>
                      <p style={{ margin: '2px 0 0', fontSize: 11.5, color: 'var(--text-sub)' }}>{desc}</p>
                      {val === 'up_to_credit_limit' && eCreditType === 'up_to_credit_limit' && (
                        <div style={{ marginTop: 8, display: 'flex', flexDirection: 'column', gap: 7 }}>
                          <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
                            <label style={{ minWidth: 100, fontSize: 12, color: 'var(--text-sub)' }}>Credit Limit</label>
                            <input type="number" className="erp-input" value={eCreditLimit} min={0} onChange={e => setECreditLimit(parseFloat(e.target.value) || 0)} style={{ height: 27, width: 140, textAlign: 'right' }} />
                          </div>
                          <label style={{ display: 'flex', alignItems: 'center', gap: 8, fontSize: 12, cursor: 'pointer' }}>
                            <input type="checkbox" checked={eIsDailyCredit} onChange={e => setEIsDailyCredit(e.target.checked)} />
                            Is Daily Credit (limit berlaku per hari)
                          </label>
                        </div>
                      )}
                    </div>
                  </label>
                ))}
              </div>

              {/* Discount */}
              <div style={{ border: '1px solid var(--border)', borderRadius: 4, padding: '12px 16px' }}>
                <div style={{ fontSize: 12, fontWeight: 700, color: 'var(--text-sub)', marginBottom: 8, textTransform: 'uppercase', letterSpacing: '0.04em' }}>Discount</div>
                <p style={{ margin: '0 0 10px', fontSize: 11.5, color: 'var(--text-sub)' }}>Diskon flat pada folio yang dipilih.</p>
                <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
                  <label style={{ minWidth: 120, fontSize: 12, color: 'var(--text-sub)' }}>Discount Amount</label>
                  <input type="number" className="erp-input" value={eDiscount} min={0} onChange={e => setEDiscount(parseFloat(e.target.value) || 0)} style={{ height: 27, width: 160, textAlign: 'right' }} />
                </div>
              </div>

              {/* Options */}
              <div style={{ border: '1px solid var(--border)', borderRadius: 4, padding: '12px 16px' }}>
                <div style={{ fontSize: 12, fontWeight: 700, color: 'var(--text-sub)', marginBottom: 8, textTransform: 'uppercase', letterSpacing: '0.04em' }}>Options</div>
                <label style={{ display: 'flex', alignItems: 'center', gap: 8, cursor: 'pointer', fontSize: 12.5 }}>
                  <input type="checkbox" checked={eGenerateBillNo} onChange={e => setEGenerateBillNo(e.target.checked)} />
                  Generate Bill No. (cetak nomor tagihan pada folio ini)
                </label>
              </div>

              {/* Remark */}
              <div style={{ border: '1px solid var(--border)', borderRadius: 4, padding: '12px 16px' }}>
                <div style={{ fontSize: 12, fontWeight: 700, color: 'var(--text-sub)', marginBottom: 8, textTransform: 'uppercase', letterSpacing: '0.04em' }}>Remark</div>
                <textarea className="erp-input" value={eRemark} onChange={e => setERemark(e.target.value)} rows={2} style={{ width: '100%', fontSize: 12, resize: 'vertical' }} placeholder="Catatan pada folio..." />
              </div>
            </div>
            <div style={{ padding: '9px 16px', borderTop: '1px solid var(--border)', background: 'var(--surface-hover)', display: 'flex', justifyContent: 'flex-end', gap: 8 }}>
              <button type="button" className="erp-btn erp-btn-primary" onClick={handleSaveEdit} style={{ height: 30, fontSize: 13, padding: '0 20px', fontWeight: 600 }}>Save</button>
              <button type="button" className="erp-btn" onClick={() => setIsEditOpen(false)} style={{ height: 30, fontSize: 13, padding: '0 14px' }}>Close</button>
            </div>
          </div>
        </div>
      )}

      {/* ═══ MODAL: SPLIT FOLIO ══════════════════════════════════════ */}
      {isSplitOpen && (
        <div style={overlayStyle} onClick={() => setIsSplitOpen(false)}>
          <div style={{ width: 500, background: 'var(--surface)', borderRadius: 6, boxShadow: '0 20px 45px rgba(0,0,0,0.42)', border: '1px solid var(--border)', overflow: 'hidden' }} onClick={e => e.stopPropagation()}>
            <div style={{ padding: '11px 16px', background: 'var(--surface-hover)', borderBottom: '1px solid var(--border)', display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
              <span style={{ fontSize: 14, fontWeight: 700 }}>Split Folio</span>
              <button type="button" onClick={() => setIsSplitOpen(false)} style={{ background: 'transparent', border: 'none', cursor: 'pointer' }}><X size={15} color="var(--text-sub)" /></button>
            </div>
            <div style={{ padding: '16px 18px', display: 'flex', flexDirection: 'column', gap: 11, fontSize: 12.5 }}>
              <p style={{ margin: 0, fontSize: 12, color: 'var(--text-sub)' }}>
                Split Folio memisahkan tagihan menjadi folio terpisah. Berguna untuk Room Sharing, pemisahan tagihan perusahaan vs pribadi.
              </p>
              {[
                { label: 'From Folio', body: <select className="erp-select" value={splitFromFolioId} onChange={e => setSplitFromFolioId(e.target.value)} style={{ height: 28, flex: 1 }}>{folios.filter(f => !f.isClosed).map(f => <option key={f.id} value={f.id}>{f.folioNo} — {f.guestName}</option>)}</select> },
                { label: 'New Guest/Account', body: <input type="text" className="erp-input" value={splitNewGuestName} placeholder={guestName} onChange={e => setSplitNewGuestName(e.target.value)} style={{ height: 28, flex: 1 }} /> },
                { label: 'Description', body: <input type="text" className="erp-input" value={splitDescription} onChange={e => setSplitDescription(e.target.value)} style={{ height: 28, flex: 1 }} /> }
              ].map(({ label, body }) => (
                <div key={label} style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
                  <label style={{ minWidth: 130, fontSize: 12, color: 'var(--text-sub)' }}>{label}</label>
                  {body}
                </div>
              ))}
              <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
                <label style={{ minWidth: 130, fontSize: 12, color: 'var(--text-sub)' }}>Check In / Out</label>
                <input type="date" className="erp-input" value={splitCheckIn} onChange={e => setSplitCheckIn(e.target.value)} style={{ height: 28, flex: 1 }} />
                <span style={{ color: 'var(--text-sub)' }}>–</span>
                <input type="date" className="erp-input" value={splitCheckOut} onChange={e => setSplitCheckOut(e.target.value)} style={{ height: 28, flex: 1 }} />
              </div>
            </div>
            <div style={{ padding: '9px 16px', borderTop: '1px solid var(--border)', background: 'var(--surface-hover)', display: 'flex', justifyContent: 'flex-end', gap: 8 }}>
              <button type="button" className="erp-btn erp-btn-primary" onClick={handleSplit} disabled={!splitFromFolioId} style={{ height: 30, fontSize: 13, padding: '0 16px' }}>Split Folio</button>
              <button type="button" className="erp-btn" onClick={() => setIsSplitOpen(false)} style={{ height: 30, fontSize: 13, padding: '0 14px' }}>Cancel</button>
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
              <span style={{ fontSize: 14, fontWeight: 700, color: '#dc2626' }}>Void Folio</span>
            </div>
            <div style={{ padding: '14px 16px', fontSize: 12.5 }}>
              <p style={{ margin: '0 0 12px', fontSize: 12, color: 'var(--text-sub)' }}>Folio yang di-void akan dihapus permanen. Pilih alasan void.</p>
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

      {/* ═══ MODAL: PRINT ════════════════════════════════════════════ */}
      {isPrintOpen && (
        <div style={overlayStyle} onClick={() => setIsPrintOpen(false)}>
          <div style={{ width: 420, background: 'var(--surface)', borderRadius: 6, boxShadow: '0 20px 45px rgba(0,0,0,0.42)', border: '1px solid var(--border)', overflow: 'hidden' }} onClick={e => e.stopPropagation()}>
            <div style={{ padding: '11px 16px', background: 'var(--surface-hover)', borderBottom: '1px solid var(--border)', display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
              <span style={{ fontSize: 14, fontWeight: 700 }}>Print Folio Summary</span>
              <button type="button" onClick={() => setIsPrintOpen(false)} style={{ background: 'transparent', border: 'none', cursor: 'pointer' }}><X size={15} color="var(--text-sub)" /></button>
            </div>
            <div style={{ padding: '14px 16px', display: 'flex', flexDirection: 'column', gap: 8 }}>
              {[
                { label: 'Print Folio Summary', mode: 'folio_summary' as const, desc: 'Cetak ringkasan tagihan folio kamar tamu', icon: <Receipt size={14} /> },
                { label: 'Print Folio Details', mode: 'folio_details' as const, desc: 'Cetak rincian lengkap transaksi & ledger tamu', icon: <Printer size={14} /> },
                { label: 'Print Master Folio: Summary', mode: 'master_summary' as const, desc: 'Cetak ringkasan master folio tagihan korporat', icon: <Receipt size={14} /> },
                { label: 'Print Master Folio: Details', mode: 'master_details' as const, desc: 'Cetak rincian konsolidasi seluruh kamar group', icon: <Printer size={14} /> }
              ].map(opt => (
                <button
                  key={opt.label}
                  type="button"
                  onClick={() => {
                    setIsPrintOpen(false);
                    if (onOpenFolioPrint) {
                      onOpenFolioPrint(opt.mode);
                    } else {
                      window.print();
                    }
                  }}
                  style={{ display: 'flex', alignItems: 'flex-start', gap: 12, padding: '10px 14px', background: 'var(--surface-hover)', border: '1px solid var(--border)', borderRadius: 4, cursor: 'pointer', textAlign: 'left' }}
                >
                  <span style={{ marginTop: 2, color: 'var(--brand)' }}>{opt.icon}</span>
                  <div>
                    <div style={{ fontSize: 12.5, fontWeight: 600, color: 'var(--text-main)' }}>{opt.label}</div>
                    <div style={{ fontSize: 11.5, color: 'var(--text-sub)', marginTop: 2 }}>{opt.desc}</div>
                  </div>
                </button>
              ))}
            </div>
            <div style={{ padding: '9px 16px', borderTop: '1px solid var(--border)', background: 'var(--surface-hover)', display: 'flex', justifyContent: 'flex-end' }}>
              <button type="button" className="erp-btn" onClick={() => setIsPrintOpen(false)} style={{ height: 29, fontSize: 13, padding: '0 14px' }}>Close</button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

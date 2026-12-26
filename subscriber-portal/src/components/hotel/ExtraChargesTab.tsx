'use client';

import React, { useState, useMemo } from 'react';
import {
  Plus, Printer, Trash2, Edit3,
  AlertCircle, X, Tag, Gift, FileX
} from 'lucide-react';
import { getHotelToday } from '@/lib/hotelBusinessDate';

// ─────────────────────────────────────────────────────────────────
// Types
// ─────────────────────────────────────────────────────────────────

export interface ExtraChargeItem {
  id: string;
  voucherDate: string;
  category: string;
  chargeCode: string;
  chargeName: string;
  folioNo: string;
  reoccurs: boolean;
  amount: number;
  discountType: 'percent' | 'flat';
  discountValue: number;
  tax: number;
  quantity: number;
  netAmount: number;
  remark: string;
  isVoided: boolean;
  isAllowance: boolean;
  packageId?: string;
}

export interface ExtraChargeType {
  id: string;
  code: string;
  name: string;
  category: string;
  defaultAmount: number;
  taxPercent: number;
}

export interface ExtraChargePackage {
  id: string;
  name: string;
  chargeIds: string[];
}

export interface ExtraChargesTabProps {
  guestName: string;
  checkInDate: string;
  checkOutDate: string;
  nights: number;
  folioList: { id: string; label: string }[];
  extraChargeTypes: ExtraChargeType[];
  packages: ExtraChargePackage[];
  items: ExtraChargeItem[];
  /** Layanan yang sudah ada di folio server; hanya ditampilkan */
  savedItems?: ExtraChargeItem[];
  onChange: (items: ExtraChargeItem[]) => void;
  readOnly?: boolean;
  businessDate?: string;
  notify?: (msg: string, isSuccess?: boolean) => void;
}

// ─────────────────────────────────────────────────────────────────
// Helpers
// ─────────────────────────────────────────────────────────────────


const NO_ITEMS: ExtraChargeItem[] = [];

const calcNet = (
  amount: number,
  discType: 'percent' | 'flat',
  discVal: number,
  tax: number,
  qty: number
) => {
  const base = amount * qty;
  const disc = discType === 'percent' ? base * (discVal / 100) : discVal;
  const taxable = Math.max(0, base - disc);
  return Math.round((taxable + tax) * 100) / 100;
};

const fmtMoney = (n: number) =>
  n.toLocaleString('id-ID', { minimumFractionDigits: 2, maximumFractionDigits: 2 });

const uid = () => Math.random().toString(36).slice(2, 10);

const VOID_REASONS = [
  'Kesalahan input',
  'Permintaan tamu',
  'Duplikat tagihan',
  'Koreksi manajer',
  'Lainnya'
];

// ─────────────────────────────────────────────────────────────────
// Component
// ─────────────────────────────────────────────────────────────────

export default function ExtraChargesTab({
  guestName,
  checkInDate,
  nights,
  folioList,
  extraChargeTypes,
  packages,
  items,
  savedItems = NO_ITEMS,
  onChange,
  readOnly = false,
  businessDate,
  notify
}: ExtraChargesTabProps) {
  const bizDate = businessDate || getHotelToday();

  const [showCloseFolio, setShowCloseFolio] = useState(false);
  const [selectedId, setSelectedId]         = useState<string | null>(null);

  const [isModalOpen, setIsModalOpen]         = useState(false);
  const [editingItem, setEditingItem]         = useState<ExtraChargeItem | null>(null);
  const [isAllowanceOpen, setIsAllowanceOpen] = useState(false);
  const [isVoidOpen, setIsVoidOpen]           = useState(false);
  const [voidTarget, setVoidTarget]           = useState<string | null>(null);
  const [voidReason, setVoidReason]           = useState(VOID_REASONS[0]);
  const [isPkgOpen, setIsPkgOpen]             = useState(false);
  const [selectedPkgId, setSelectedPkgId]     = useState<string>(packages[0]?.id || '');

  const [allowDate, setAllowDate]     = useState(bizDate);
  const [allowFolio, setAllowFolio]   = useState(folioList[0]?.id || 'FN1');
  const [allowAmount, setAllowAmount] = useState<number>(0);
  const [allowRemark, setAllowRemark] = useState('');

  const [mVoucherDate, setMVoucherDate] = useState(bizDate);
  const [mCategory, setMCategory]       = useState('All');
  const [mChargeId, setMChargeId]       = useState(extraChargeTypes[0]?.id || '');
  const [mFolio, setMFolio]             = useState(folioList[0]?.id || 'FN1');
  const [mReoccurs, setMReoccurs]       = useState(false);
  const [mAmount, setMAmount]           = useState<number>(extraChargeTypes[0]?.defaultAmount || 0);
  const [mDiscType, setMDiscType]       = useState<'percent' | 'flat'>('percent');
  const [mDiscVal, setMDiscVal]         = useState<number>(0);
  const [mQty, setMQty]                 = useState<number>(1);
  const [mRemark, setMRemark]           = useState('');

  const selectedChargeType = extraChargeTypes.find(c => c.id === mChargeId);
  const mTax  = selectedChargeType ? Math.round(mAmount * mQty * (selectedChargeType.taxPercent / 100) * 100) / 100 : 0;
  const mNet  = calcNet(mAmount, mDiscType, mDiscVal, mTax, mQty);
  const mBase = mAmount * mQty;
  const mDisc = mDiscType === 'percent' ? Math.round(mBase * (mDiscVal / 100) * 100) / 100 : mDiscVal;

  const categories = ['All', ...Array.from(new Set(extraChargeTypes.map(c => c.category)))];
  const filteredChargeTypes = mCategory === 'All'
    ? extraChargeTypes
    : extraChargeTypes.filter(c => c.category === mCategory);

  const visibleItems = useMemo(() =>
    [...savedItems, ...items].filter(it => showCloseFolio ? true : !it.isVoided || it.isAllowance),
    [savedItems, items, showCloseFolio]
  );

  const totalCharges   = visibleItems.filter(it => !it.isAllowance && !it.isVoided).reduce((a, it) => a + it.netAmount, 0);
  const totalAllowance = visibleItems.filter(it => it.isAllowance && !it.isVoided).reduce((a, it) => a + Math.abs(it.netAmount), 0);
  const netBalance     = totalCharges - totalAllowance;

  const openAdd = () => {
    setEditingItem(null);
    setMVoucherDate(bizDate);
    setMCategory('All');
    const first = extraChargeTypes[0];
    setMChargeId(first?.id || '');
    setMFolio(folioList[0]?.id || 'FN1');
    setMReoccurs(false);
    setMAmount(first?.defaultAmount || 0);
    setMDiscType('percent');
    setMDiscVal(0);
    setMQty(1);
    setMRemark('');
    setIsModalOpen(true);
  };

  const openEdit = (item: ExtraChargeItem) => {
    setEditingItem(item);
    setMVoucherDate(item.voucherDate);
    setMCategory(item.category);
    setMChargeId(item.chargeCode);
    setMFolio(item.folioNo);
    setMReoccurs(item.reoccurs);
    setMAmount(item.amount);
    setMDiscType(item.discountType);
    setMDiscVal(item.discountValue);
    setMQty(item.quantity);
    setMRemark(item.remark);
    setIsModalOpen(true);
  };

  const handleSave = () => {
    if (!mChargeId) return;
    const ct = extraChargeTypes.find(c => c.id === mChargeId);
    const newItem: ExtraChargeItem = {
      id: editingItem?.id || uid(),
      voucherDate: mVoucherDate,
      category: mCategory === 'All' ? (ct?.category || 'General') : mCategory,
      chargeCode: mChargeId,
      chargeName: ct?.name || mChargeId,
      folioNo: mFolio,
      reoccurs: mReoccurs,
      amount: mAmount,
      discountType: mDiscType,
      discountValue: mDiscVal,
      tax: mTax,
      quantity: mQty,
      netAmount: mNet,
      remark: mRemark,
      isVoided: false,
      isAllowance: false
    };

    if (mReoccurs && nights > 1 && !editingItem) {
      const generated: ExtraChargeItem[] = [];
      for (let i = 0; i < nights; i++) {
        const d = new Date(checkInDate);
        d.setDate(d.getDate() + i);
        generated.push({ ...newItem, id: uid(), voucherDate: d.toISOString().slice(0, 10) });
      }
      onChange([...items, ...generated]);
      if (notify) notify(`${nights} tagihan harian untuk "${ct?.name}" ditambahkan.`, true);
    } else if (editingItem) {
      onChange(items.map(it => it.id === editingItem.id ? newItem : it));
      if (notify) notify('Extra charge diperbarui.', true);
    } else {
      onChange([...items, newItem]);
      if (notify) notify(`Extra charge "${ct?.name}" ditambahkan.`, true);
    }
    setIsModalOpen(false);
  };

  const handleSaveAllowance = () => {
    if (allowAmount <= 0) return;
    const allow: ExtraChargeItem = {
      id: uid(),
      voucherDate: allowDate,
      category: 'Allowance',
      chargeCode: 'ALLOW',
      chargeName: 'Allowance',
      folioNo: allowFolio,
      reoccurs: false,
      amount: -allowAmount,
      discountType: 'flat',
      discountValue: 0,
      tax: 0,
      quantity: 1,
      netAmount: -allowAmount,
      remark: allowRemark,
      isVoided: false,
      isAllowance: true
    };
    onChange([...items, allow]);
    setIsAllowanceOpen(false);
    if (notify) notify(`Allowance −Rp ${fmtMoney(allowAmount)} dicatat.`, true);
  };

  const handleVoid = () => {
    if (!voidTarget) return;
    onChange(items.map(it => it.id === voidTarget
      ? { ...it, isVoided: true, remark: `[VOID: ${voidReason}] ${it.remark}`.trim() }
      : it
    ));
    setIsVoidOpen(false);
    setVoidTarget(null);
    if (notify) notify('Tagihan di-void.', true);
  };

  const handleAddPackage = () => {
    const pkg = packages.find(p => p.id === selectedPkgId);
    if (!pkg) return;
    const newItems: ExtraChargeItem[] = pkg.chargeIds.map(cid => {
      const ct = extraChargeTypes.find(c => c.id === cid);
      const amt = ct?.defaultAmount || 0;
      const tax = ct ? Math.round(amt * (ct.taxPercent / 100) * 100) / 100 : 0;
      return {
        id: uid(),
        voucherDate: bizDate,
        category: ct?.category || 'Package',
        chargeCode: cid,
        chargeName: ct?.name || cid,
        folioNo: folioList[0]?.id || 'FN1',
        reoccurs: false,
        amount: amt, discountType: 'flat' as const, discountValue: 0,
        tax, quantity: 1, netAmount: amt + tax,
        remark: `Package: ${pkg.name}`,
        isVoided: false, isAllowance: false, packageId: pkg.id
      };
    });
    onChange([...items, ...newItems]);
    setIsPkgOpen(false);
    if (notify) notify(`Paket "${pkg.name}" ditambahkan.`, true);
  };

  const handleRemovePackage = (pkgId: string) => {
    onChange(items.filter(it => it.packageId !== pkgId));
    if (notify) notify('Paket dihapus.', true);
  };

  // ─── Shared modal overlay style ───────────────────────────────
  const overlayStyle: React.CSSProperties = {
    position: 'fixed', inset: 0, background: 'rgba(15,23,42,0.72)',
    backdropFilter: 'blur(3px)', zIndex: 12000,
    display: 'flex', alignItems: 'center', justifyContent: 'center', padding: 16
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
            <button type="button" className="erp-btn erp-btn-primary" onClick={openAdd}
              style={{ height: 27, fontSize: 12, padding: '0 12px', display: 'flex', alignItems: 'center', gap: 5 }}>
              <Plus size={13} /> New
            </button>
            <button type="button" className="erp-btn"
              disabled={!selectedId || items.find(i => i.id === selectedId)?.isAllowance}
              onClick={() => { const it = items.find(i => i.id === selectedId); if (it && !it.isAllowance) openEdit(it); }}
              style={{ height: 27, fontSize: 12, padding: '0 12px', display: 'flex', alignItems: 'center', gap: 5, opacity: selectedId ? 1 : 0.45 }}>
              <Edit3 size={13} /> Edit
            </button>
            <button type="button" className="erp-btn"
              disabled={!selectedId}
              onClick={() => { setVoidTarget(selectedId); setIsVoidOpen(true); }}
              style={{ height: 27, fontSize: 12, padding: '0 12px', display: 'flex', alignItems: 'center', gap: 5, opacity: selectedId ? 1 : 0.45 }}>
              <FileX size={13} /> Void
            </button>
            <button type="button" className="erp-btn" onClick={() => setIsAllowanceOpen(true)}
              style={{ height: 27, fontSize: 12, padding: '0 12px', display: 'flex', alignItems: 'center', gap: 5 }}>
              <Tag size={13} /> Allowance
            </button>
            {packages.length > 0 && (
              <>
                <button type="button" className="erp-btn" onClick={() => setIsPkgOpen(true)}
                  style={{ height: 27, fontSize: 12, padding: '0 12px', display: 'flex', alignItems: 'center', gap: 5 }}>
                  <Gift size={13} /> Add Package
                </button>
                <button type="button" className="erp-btn"
                  onClick={() => { const it = items.find(i => i.id === selectedId); if (it?.packageId) handleRemovePackage(it.packageId); }}
                  disabled={!items.find(i => i.id === selectedId)?.packageId}
                  style={{ height: 27, fontSize: 12, padding: '0 12px', display: 'flex', alignItems: 'center', gap: 5, opacity: items.find(i => i.id === selectedId)?.packageId ? 1 : 0.45 }}>
                  <Trash2 size={13} /> Remove Package
                </button>
              </>
            )}
          </>
        )}
        <div style={{ flex: 1 }} />
        <label style={{ display: 'flex', alignItems: 'center', gap: 6, fontSize: 12, cursor: 'pointer', color: 'var(--text-sub)' }}>
          <input type="checkbox" checked={showCloseFolio} onChange={e => setShowCloseFolio(e.target.checked)} />
          Show Close Folio Charge
        </label>
      </div>

      {/* ── Grid ── */}
      <div style={{ flex: 1, overflowY: 'auto' }}>
        <table style={{ width: '100%', borderCollapse: 'collapse', fontSize: 12 }}>
          <thead>
            <tr style={{ background: 'var(--surface-hover)', position: 'sticky', top: 0, zIndex: 2 }}>
              {[
                { h: '', align: 'left' },
                { h: 'Date', align: 'left' },
                { h: 'Folio', align: 'left' },
                { h: 'Extra Charge', align: 'left' },
                { h: 'Category', align: 'left' },
                { h: 'Amount', align: 'right' },
                { h: 'Discount', align: 'right' },
                { h: 'Tax', align: 'right' },
                { h: 'Qty', align: 'right' },
                { h: 'Net Amount', align: 'right' },
                { h: 'Remark', align: 'left' },
                { h: '↻', align: 'center' }
              ].map(({ h, align }) => (
                <th key={h} style={{
                  padding: '7px 10px', fontSize: 12, fontWeight: 600, color: 'var(--text-sub)',
                  borderBottom: '1px solid var(--border)', whiteSpace: 'nowrap',
                  textAlign: align as React.CSSProperties['textAlign']
                }}>{h}</th>
              ))}
            </tr>
          </thead>
          <tbody>
            {visibleItems.length === 0 && (
              <tr><td colSpan={12} style={{ padding: 48, textAlign: 'center', color: 'var(--text-sub)', fontSize: 13 }}>
                Belum ada extra charge. Klik <strong>New</strong> untuk menambahkan tagihan tambahan.
              </td></tr>
            )}
            {visibleItems.map(item => {
              const sel = selectedId === item.id;
              const saved = savedItems.includes(item);
              return (
                <tr key={item.id} onClick={() => { if (!saved) setSelectedId(sel ? null : item.id); }} title={saved ? 'Sudah tersimpan di folio' : undefined} style={{
                  background: sel ? 'rgba(99,102,241,0.10)' : item.isVoided ? 'rgba(239,68,68,0.04)' : item.isAllowance ? 'rgba(16,185,129,0.05)' : 'transparent',
                  cursor: saved ? 'default' : 'pointer',
                  textDecoration: item.isVoided ? 'line-through' : 'none',
                  opacity: item.isVoided ? 0.5 : 1,
                  color: item.isAllowance && !item.isVoided ? '#059669' : 'var(--text-main)',
                  borderBottom: '1px solid var(--border)'
                }}>
                  <td style={{ padding: '5px 10px', width: 20 }}>
                    {item.isVoided && <FileX size={12} color="#dc2626" />}
                    {item.isAllowance && !item.isVoided && <Tag size={12} color="#059669" />}
                  </td>
                  <td style={{ padding: '5px 10px', whiteSpace: 'nowrap', fontSize: 12 }}>{item.voucherDate}</td>
                  <td style={{ padding: '5px 10px', fontSize: 12 }}>{item.folioNo}</td>
                  <td style={{ padding: '5px 10px', fontWeight: 500, fontSize: 12 }}>{item.chargeName}</td>
                  <td style={{ padding: '5px 10px', color: 'var(--text-sub)', fontSize: 11 }}>{item.category}</td>
                  <td style={{ padding: '5px 10px', textAlign: 'right', fontSize: 12 }}>{fmtMoney(item.amount * item.quantity)}</td>
                  <td style={{ padding: '5px 10px', textAlign: 'right', color: 'var(--text-sub)', fontSize: 12 }}>
                    {item.discountValue > 0 ? (item.discountType === 'percent' ? `${item.discountValue}%` : fmtMoney(item.discountValue)) : '—'}
                  </td>
                  <td style={{ padding: '5px 10px', textAlign: 'right', color: 'var(--text-sub)', fontSize: 12 }}>{item.tax > 0 ? fmtMoney(item.tax) : '—'}</td>
                  <td style={{ padding: '5px 10px', textAlign: 'right', fontSize: 12 }}>{item.quantity}</td>
                  <td style={{ padding: '5px 10px', textAlign: 'right', fontWeight: 600, fontSize: 12 }}>{fmtMoney(item.netAmount)}</td>
                  <td style={{ padding: '5px 10px', maxWidth: 140, overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap', color: 'var(--text-sub)', fontSize: 11 }}>{item.remark}</td>
                  <td style={{ padding: '5px 10px', textAlign: 'center', fontSize: 13 }}>{item.reoccurs ? '✓' : ''}</td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>

      {/* ── Footer totals ── */}
      <div style={{
        padding: '7px 14px', borderTop: '1px solid var(--border)', background: 'var(--surface-hover)',
        display: 'flex', gap: 20, fontSize: 12.5, flexShrink: 0, alignItems: 'center'
      }}>
        <span>Total Charges: <strong>Rp {fmtMoney(totalCharges)}</strong></span>
        <span style={{ color: '#059669' }}>Allowance: −<strong>Rp {fmtMoney(totalAllowance)}</strong></span>
        <span style={{ marginLeft: 'auto', fontWeight: 700, fontSize: 13 }}>Net Balance: Rp {fmtMoney(netBalance)}</span>
      </div>

      {/* ═══ MODAL: ADD/EDIT EXTRA CHARGE VOUCHER ════════════════════ */}
      {isModalOpen && (
        <div style={overlayStyle} onClick={() => setIsModalOpen(false)}>
          <div style={{
            width: 840, background: 'var(--surface)', borderRadius: 6,
            boxShadow: '0 20px 45px rgba(0,0,0,0.42)', border: '1px solid var(--border)',
            display: 'flex', flexDirection: 'column', maxHeight: '90vh', overflow: 'hidden'
          }} onClick={e => e.stopPropagation()}>
            <div style={{ padding: '11px 16px', background: 'var(--surface-hover)', borderBottom: '1px solid var(--border)', display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
              <span style={{ fontSize: 14, fontWeight: 700 }}>Extra Charge Voucher</span>
              <button type="button" onClick={() => setIsModalOpen(false)} style={{ background: 'transparent', border: 'none', cursor: 'pointer' }}>
                <X size={15} color="var(--text-sub)" />
              </button>
            </div>

            <div style={{ padding: '16px 20px', display: 'grid', gridTemplateColumns: '1.2fr 1fr', gap: '10px 36px', fontSize: 12.5, overflowY: 'auto', flex: 1 }}>
              {/* Left */}
              <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
                {[
                  { label: 'Voucher Date', body: <input type="date" className="erp-input" value={mVoucherDate} onChange={e => setMVoucherDate(e.target.value)} style={{ height: 28, flex: 1 }} /> },
                  { label: 'Category', body: <select className="erp-select" value={mCategory} onChange={e => { setMCategory(e.target.value); const f = extraChargeTypes.find(c => e.target.value === 'All' || c.category === e.target.value); if (f) { setMChargeId(f.id); setMAmount(f.defaultAmount); } }} style={{ height: 28, flex: 1 }}>{categories.map(c => <option key={c}>{c}</option>)}</select> },
                  { label: 'Extra Charge', body: <select className="erp-select" value={mChargeId} onChange={e => { setMChargeId(e.target.value); const ct = extraChargeTypes.find(c => c.id === e.target.value); if (ct) setMAmount(ct.defaultAmount); }} style={{ height: 28, flex: 1 }}><option value="">Select Extra Service</option>{filteredChargeTypes.map(c => <option key={c.id} value={c.id}>{c.name}</option>)}</select> }
                ].map(({ label, body }) => (
                  <div key={label} style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
                    <label style={{ minWidth: 115, fontSize: 12, color: 'var(--text-sub)' }}>{label}</label>
                    {body}
                  </div>
                ))}

                <div style={{ display: 'flex', alignItems: 'flex-start', gap: 10 }}>
                  <label style={{ minWidth: 115, fontSize: 12, color: 'var(--text-sub)', paddingTop: 5 }}>Folio No</label>
                  <div style={{ flex: 1, display: 'flex', flexDirection: 'column', gap: 5 }}>
                    <div style={{ display: 'flex', gap: 7, alignItems: 'center' }}>
                      <select className="erp-select" value={mFolio} onChange={e => setMFolio(e.target.value)} style={{ height: 28, width: 80 }}>
                        {folioList.map(f => <option key={f.id} value={f.id}>{f.id}</option>)}
                      </select>
                      <span style={{ fontSize: 12, color: 'var(--text-sub)' }}>{guestName}</span>
                    </div>
                    <label style={{ display: 'flex', alignItems: 'center', gap: 6, cursor: 'pointer', fontSize: 12 }}>
                      <input type="checkbox" checked={mReoccurs} onChange={e => setMReoccurs(e.target.checked)} />
                      Charge reoccurs for whole stay ({nights} nights)
                    </label>
                  </div>
                </div>

                <div style={{ display: 'flex', alignItems: 'flex-start', gap: 10 }}>
                  <label style={{ minWidth: 115, fontSize: 12, color: 'var(--text-sub)', paddingTop: 4 }}>Remark</label>
                  <textarea className="erp-input" value={mRemark} onChange={e => setMRemark(e.target.value)}
                    rows={3} style={{ flex: 1, fontSize: 12, resize: 'vertical' }} />
                </div>
              </div>

              {/* Right */}
              <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
                {[
                  { label: 'Amount', body: <input type="number" className="erp-input" value={mAmount} min={0} onChange={e => setMAmount(parseFloat(e.target.value) || 0)} style={{ height: 28, width: 150, textAlign: 'right' }} /> },
                ].map(({ label, body }) => (
                  <div key={label} style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
                    <label style={{ flex: 1, fontSize: 12, color: 'var(--text-sub)' }}>{label}</label>
                    {body}
                  </div>
                ))}

                <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
                  <label style={{ flex: 1, fontSize: 12, color: 'var(--text-sub)' }}>Discount</label>
                  <div style={{ display: 'flex', gap: 5, alignItems: 'center' }}>
                    <select className="erp-select" value={mDiscType} onChange={e => setMDiscType(e.target.value as 'percent' | 'flat')} style={{ height: 28, width: 58 }}>
                      <option value="percent">%</option>
                      <option value="flat">Flat</option>
                    </select>
                    <input type="number" className="erp-input" value={mDiscVal} min={0} onChange={e => setMDiscVal(parseFloat(e.target.value) || 0)} style={{ height: 28, width: 80, textAlign: 'right' }} />
                    <span style={{ fontSize: 11, color: 'var(--text-sub)', minWidth: 65, textAlign: 'right' }}>({fmtMoney(mDisc)})</span>
                  </div>
                </div>

                <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
                  <label style={{ flex: 1, fontSize: 12, color: '#2563eb', cursor: 'help', textDecoration: 'underline dotted' }} title="Dihitung otomatis dari % pajak yang dikonfigurasi.">Tax</label>
                  <input type="number" className="erp-input" readOnly value={mTax.toLocaleString('id-ID', { minimumFractionDigits: 2 })} style={{ height: 28, width: 160, textAlign: 'right', background: 'rgba(250,240,150,0.35)', cursor: 'default', fontFamily: 'inherit', border: '1px solid var(--border)', borderRadius: 3, padding: '0 8px', outline: 'none', fontSize: 12 }} />
                </div>

                <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
                  <label style={{ flex: 1, fontSize: 12, color: 'var(--text-sub)' }}>Quantity</label>
                  <input type="number" className="erp-input" value={mQty} min={1} onChange={e => setMQty(parseInt(e.target.value) || 1)} style={{ height: 28, width: 150, textAlign: 'right' }} />
                </div>

                <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
                  <label style={{ flex: 1, fontSize: 12, color: 'var(--text-sub)' }}>Adjustment</label>
                  <input type="number" className="erp-input" defaultValue={0} style={{ height: 28, width: 150, textAlign: 'right' }} />
                </div>

                <div style={{ borderTop: '1px solid var(--border)', paddingTop: 10, display: 'flex', alignItems: 'center', gap: 10 }}>
                  <label style={{ flex: 1, fontSize: 13, fontWeight: 700 }}>Net Amount</label>
                  <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                    <input type="number" readOnly value={mNet} style={{
                      height: 28, width: 160, textAlign: 'right', fontWeight: 700,
                      background: 'var(--surface-hover)', border: '1px solid var(--border)',
                      borderRadius: 3, padding: '0 8px', outline: 'none', fontSize: 13
                    }} />
                    <span style={{ fontSize: 12, fontWeight: 700, color: 'var(--text-main)', whiteSpace: 'nowrap' }}>Rp {fmtMoney(mNet)}</span>
                  </div>
                </div>

                <div style={{ marginTop: 4, padding: '8px 12px', background: 'var(--surface-hover)', borderRadius: 4, border: '1px solid var(--border)', fontSize: 11.5 }}>
                  <div style={{ display: 'flex', justifyContent: 'space-between', color: 'var(--text-sub)' }}>
                    <span>Base: {fmtMoney(mBase)}</span>
                    <span>Disc: −{fmtMoney(mDisc)}</span>
                  </div>
                  <div style={{ display: 'flex', justifyContent: 'space-between', marginTop: 3 }}>
                    <span style={{ color: 'var(--text-sub)' }}>Tax: {fmtMoney(mTax)}</span>
                    <span style={{ fontWeight: 700, color: 'var(--text-main)' }}>Net: Rp {fmtMoney(mNet)}</span>
                  </div>
                </div>
              </div>
            </div>

            <div style={{ padding: '9px 16px', borderTop: '1px solid var(--border)', background: 'var(--surface-hover)', display: 'flex', justifyContent: 'flex-end', gap: 8 }}>
              <button type="button" className="erp-btn erp-btn-primary" onClick={handleSave} disabled={!mChargeId}
                style={{ height: 30, fontSize: 13, padding: '0 20px', fontWeight: 600 }}>Save</button>
              <button type="button" className="erp-btn" onClick={() => setIsModalOpen(false)}
                style={{ height: 30, fontSize: 13, padding: '0 14px' }}>Close</button>
            </div>
          </div>
        </div>
      )}

      {/* ═══ MODAL: ALLOWANCE ════════════════════════════════════════ */}
      {isAllowanceOpen && (
        <div style={overlayStyle} onClick={() => setIsAllowanceOpen(false)}>
          <div style={{ width: 400, background: 'var(--surface)', borderRadius: 6, boxShadow: '0 20px 45px rgba(0,0,0,0.42)', border: '1px solid var(--border)', overflow: 'hidden' }} onClick={e => e.stopPropagation()}>
            <div style={{ padding: '11px 16px', background: 'var(--surface-hover)', borderBottom: '1px solid var(--border)', display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
              <span style={{ fontSize: 14, fontWeight: 700 }}>Allowance</span>
              <button type="button" onClick={() => setIsAllowanceOpen(false)} style={{ background: 'transparent', border: 'none', cursor: 'pointer' }}><X size={14} color="var(--text-sub)" /></button>
            </div>
            <div style={{ padding: '14px 16px', display: 'flex', flexDirection: 'column', gap: 11, fontSize: 12.5 }}>
              <p style={{ margin: 0, fontSize: 12, color: 'var(--text-sub)' }}>Gunakan allowance untuk koreksi kelebihan tagihan atau kompensasi tamu. Dicatat sebagai entry minus (−).</p>
              {[
                { label: 'Date', body: <input type="date" className="erp-input" value={allowDate} onChange={e => setAllowDate(e.target.value)} style={{ height: 27, flex: 1 }} /> },
                { label: 'Folio No', body: <select className="erp-select" value={allowFolio} onChange={e => setAllowFolio(e.target.value)} style={{ height: 27, flex: 1 }}>{folioList.map(f => <option key={f.id} value={f.id}>{f.id} — {f.label}</option>)}</select> },
                { label: 'Amount', body: <input type="number" className="erp-input" value={allowAmount} min={0} onChange={e => setAllowAmount(parseFloat(e.target.value) || 0)} style={{ height: 27, flex: 1, textAlign: 'right' }} /> }
              ].map(({ label, body }) => (
                <div key={label} style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
                  <label style={{ minWidth: 75, fontSize: 12, color: 'var(--text-sub)' }}>{label}</label>
                  {body}
                </div>
              ))}
              <div style={{ display: 'flex', alignItems: 'flex-start', gap: 10 }}>
                <label style={{ minWidth: 75, fontSize: 12, color: 'var(--text-sub)', paddingTop: 4 }}>Remark</label>
                <textarea className="erp-input" value={allowRemark} onChange={e => setAllowRemark(e.target.value)} rows={2} style={{ flex: 1, fontSize: 12, resize: 'vertical' }} placeholder="Alasan allowance..." />
              </div>
              {allowAmount > 0 && (
                <div style={{ padding: '6px 10px', background: 'rgba(239,68,68,0.08)', borderRadius: 4, fontSize: 12, color: '#b91c1c' }}>
                  ⚠ Akan dicatat: −Rp {fmtMoney(allowAmount)}
                </div>
              )}
            </div>
            <div style={{ padding: '9px 16px', borderTop: '1px solid var(--border)', background: 'var(--surface-hover)', display: 'flex', justifyContent: 'flex-end', gap: 8 }}>
              <button type="button" className="erp-btn erp-btn-primary" onClick={handleSaveAllowance} disabled={allowAmount <= 0} style={{ height: 29, fontSize: 13, padding: '0 16px' }}>Save</button>
              <button type="button" className="erp-btn" onClick={() => setIsAllowanceOpen(false)} style={{ height: 29, fontSize: 13, padding: '0 12px' }}>Close</button>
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
              <span style={{ fontSize: 14, fontWeight: 700, color: '#dc2626' }}>Void Extra Charge</span>
            </div>
            <div style={{ padding: '14px 16px', fontSize: 12.5 }}>
              <p style={{ margin: '0 0 12px', fontSize: 12, color: 'var(--text-sub)' }}>Pilih alasan void. Tagihan yang di-void tidak dapat diedit kembali.</p>
              <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
                <label style={{ fontSize: 12, color: 'var(--text-sub)', minWidth: 95 }}>Void Reason</label>
                <select className="erp-select" value={voidReason} onChange={e => setVoidReason(e.target.value)} style={{ height: 27, flex: 1 }}>
                  {VOID_REASONS.map(r => <option key={r}>{r}</option>)}
                </select>
              </div>
            </div>
            <div style={{ padding: '9px 16px', borderTop: '1px solid var(--border)', background: 'var(--surface-hover)', display: 'flex', justifyContent: 'flex-end', gap: 8 }}>
              <button type="button" onClick={handleVoid} style={{ height: 29, fontSize: 13, padding: '0 16px', background: '#dc2626', color: '#fff', border: 'none', borderRadius: 3, cursor: 'pointer', fontWeight: 600 }}>Void</button>
              <button type="button" className="erp-btn" onClick={() => setIsVoidOpen(false)} style={{ height: 29, fontSize: 13, padding: '0 12px' }}>Cancel</button>
            </div>
          </div>
        </div>
      )}

      {/* ═══ MODAL: ADD PACKAGE ══════════════════════════════════════ */}
      {isPkgOpen && (
        <div style={overlayStyle} onClick={() => setIsPkgOpen(false)}>
          <div style={{ width: 420, background: 'var(--surface)', borderRadius: 6, boxShadow: '0 20px 45px rgba(0,0,0,0.42)', border: '1px solid var(--border)', overflow: 'hidden' }} onClick={e => e.stopPropagation()}>
            <div style={{ padding: '11px 16px', background: 'var(--surface-hover)', borderBottom: '1px solid var(--border)', display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
              <span style={{ fontSize: 14, fontWeight: 700 }}>Add Package</span>
              <button type="button" onClick={() => setIsPkgOpen(false)} style={{ background: 'transparent', border: 'none', cursor: 'pointer' }}><X size={14} color="var(--text-sub)" /></button>
            </div>
            <div style={{ padding: '14px 16px', fontSize: 12.5 }}>
              <p style={{ margin: '0 0 12px', fontSize: 12, color: 'var(--text-sub)' }}>Paket adalah kumpulan extra charge. Pilih paket lalu klik Add Package.</p>
              <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
                <label style={{ minWidth: 75, fontSize: 12, color: 'var(--text-sub)' }}>Package</label>
                <select className="erp-select" value={selectedPkgId} onChange={e => setSelectedPkgId(e.target.value)} style={{ height: 27, flex: 1 }}>
                  {packages.map(p => <option key={p.id} value={p.id}>{p.name} ({p.chargeIds.length} items)</option>)}
                </select>
              </div>
              {selectedPkgId && (
                <div style={{ marginTop: 10, padding: '7px 10px', background: 'var(--surface-hover)', borderRadius: 4, fontSize: 12, color: 'var(--text-sub)' }}>
                  Items: {packages.find(p => p.id === selectedPkgId)?.chargeIds.map(cid => extraChargeTypes.find(c => c.id === cid)?.name || cid).join(', ')}
                </div>
              )}
            </div>
            <div style={{ padding: '9px 16px', borderTop: '1px solid var(--border)', background: 'var(--surface-hover)', display: 'flex', justifyContent: 'flex-end', gap: 8 }}>
              <button type="button" className="erp-btn erp-btn-primary" onClick={handleAddPackage} style={{ height: 29, fontSize: 13, padding: '0 16px' }}>Add Package</button>
              <button type="button" className="erp-btn" onClick={() => setIsPkgOpen(false)} style={{ height: 29, fontSize: 13, padding: '0 12px' }}>Cancel</button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

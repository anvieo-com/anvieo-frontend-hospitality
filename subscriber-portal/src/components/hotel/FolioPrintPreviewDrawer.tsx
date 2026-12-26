'use client';

import React, { useState, useEffect, useMemo, useRef } from 'react';
import {
  Receipt, Printer, X, Download, Share2, FileText,
  DollarSign, CheckCircle2, AlertCircle, Calendar, User,
  Building2, CreditCard, ChevronDown, ZoomIn, ZoomOut,
  Eye, RefreshCw, Copy, Check, Clock, ShieldCheck, Mail,
  History, Layers
} from 'lucide-react';
import { PaymentItem } from './PaymentDetailsTab';
import { ExtraChargeItem } from './ExtraChargesTab';
import { FolioEntry } from './FolioSummaryTab';
import { getHotelToday } from '@/lib/hotelBusinessDate';

export type FolioPrintMode = 'folio_summary' | 'folio_details' | 'master_summary' | 'master_details';

export interface FolioReservationData {
  reservationNo?: string;
  voucherNo?: string;
  folioNo?: string;
  registrationNo?: string;
  billNo?: string;
  guestFirstName: string;
  guestLastName: string;
  guestPhone?: string;
  guestEmail?: string;
  guestAddress?: string;
  guestCity?: string;
  guestCountry?: string;
  guestIdType?: string;
  guestIdNumber?: string;
  roomNumber: string;
  roomTypeName?: string;
  checkInDate: string;
  checkInTime?: string;
  checkOutDate: string;
  checkOutTime?: string;
  nights: number;
  adults?: number;
  children?: number;
  nightlyRate?: number;
  /** Tarif setiap malam, bila berbeda-beda */
  nightly?: { date: string; rate: number }[];
  rateMode?: 'inclusive' | 'exclusive';
  billTo?: string;
  isGroupBooking?: boolean;
  groupData?: {
    groupName?: string;
    masterFolio?: string;
    contactPerson?: string;
  };
  billingCalculations: {
    baseRoomCharge: number;
    roomDiscount?: number;
    totalRoomNet: number;
    totalService: number;
    totalLuxury?: number;
    totalVat: number;
    totalTax: number;
    totalRate: number;
    extraCharges: number;
    total: number;
    grandTotal: number;
    amountPaid?: number;
    depositAmount: number;
    balance: number;
  };
  extraCharges?: ExtraChargeItem[];
  payments?: PaymentItem[];
  folios?: FolioEntry[];
  currencies?: { code: string; name: string; rate: number; symbol?: string }[];
  businessDate?: string;
  cashierName?: string;
  propertyName?: string;
  propertyAddress?: string;
  propertyPhone?: string;
  propertyEmail?: string;
  propertyNpwp?: string;
}

interface FolioPrintPreviewDrawerProps {
  isOpen: boolean;
  onClose: () => void;
  initialMode?: FolioPrintMode;
  data: FolioReservationData;
}

// ─────────────────────────────────────────────────────────────────
// Utility Helpers
// ─────────────────────────────────────────────────────────────────

const fmtMoney = (n: number | undefined | null) =>
  new Intl.NumberFormat('id-ID', { minimumFractionDigits: 0, maximumFractionDigits: 0 }).format(Math.round(n || 0));

const fmtDateIndo = (iso?: string) => {
  if (!iso) return '-';
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return String(iso);
  return d.toLocaleDateString('id-ID', { day: '2-digit', month: 'short', year: 'numeric' });
};

// Terbilang Rupiah Helper
function terbilang(n: number): string {
  const bilangan = ['', 'Satu', 'Dua', 'Tiga', 'Empat', 'Lima', 'Enam', 'Tujuh', 'Delapan', 'Sembilan', 'Sepuluh', 'Sebelas'];
  const num = Math.floor(Math.abs(n));
  if (num === 0) return 'Nol Rupiah';

  function terbilangSatuan(x: number): string {
    if (x < 12) return bilangan[x];
    if (x < 20) return terbilangSatuan(x - 10) + ' Belas';
    if (x < 100) return terbilangSatuan(Math.floor(x / 10)) + ' Puluh ' + terbilangSatuan(x % 10);
    if (x < 200) return 'Seratus ' + terbilangSatuan(x - 100);
    if (x < 1000) return terbilangSatuan(Math.floor(x / 100)) + ' Ratus ' + terbilangSatuan(x % 100);
    if (x < 2000) return 'Seribu ' + terbilangSatuan(x - 1000);
    if (x < 1000000) return terbilangSatuan(Math.floor(x / 1000)) + ' Ribu ' + terbilangSatuan(x % 1000);
    if (x < 1000000000) return terbilangSatuan(Math.floor(x / 1000000)) + ' Juta ' + terbilangSatuan(x % 1000000);
    if (x < 1000000000000) return terbilangSatuan(Math.floor(x / 1000000000)) + ' Miliar ' + terbilangSatuan(x % 1000000000);
    return '';
  }

  return (terbilangSatuan(num) + ' Rupiah').replace(/\s+/g, ' ').trim();
}

// ─────────────────────────────────────────────────────────────────
// Main Component
// ─────────────────────────────────────────────────────────────────

export default function FolioPrintPreviewDrawer({
  isOpen,
  onClose,
  initialMode = 'folio_summary',
  data
}: FolioPrintPreviewDrawerProps) {
  const [activeMode, setActiveMode] = useState<FolioPrintMode>(initialMode);
  const [selectedCurrency, setSelectedCurrency] = useState<string>('IDR');
  const [paperFormat, setPaperFormat] = useState<'a4' | 'thermal'>('a4');
  const [activeTab, setActiveTab] = useState<'preview' | 'interactive'>('preview');
  const [zoomLevel, setZoomLevel] = useState<number>(100);
  const [copied, setCopied] = useState<boolean>(false);
  const printCanvasRef = useRef<HTMLDivElement>(null);

  // Sync mode when initialMode changes
  useEffect(() => {
    if (initialMode) {
      setActiveMode(initialMode);
    }
  }, [initialMode]);

  // Handle ESC key to close
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape' && isOpen) {
        onClose();
      }
    };
    if (isOpen) {
      document.body.style.overflow = 'hidden';
      window.addEventListener('keydown', handleKeyDown);
    }
    return () => {
      document.body.style.overflow = '';
      window.removeEventListener('keydown', handleKeyDown);
    };
  }, [isOpen, onClose]);

  // Fallback property & guest data
  const propertyName = data.propertyName || 'ANVIEO HOTEL & RESORTS';
  const propertyAddress = data.propertyAddress || 'Kawasan Pariwisata Terpadu, Jl. Sunset Boulevard No. 88, Kuta, Bali - Indonesia';
  const propertyPhone = data.propertyPhone || '+62 361 890 5500';
  const propertyEmail = data.propertyEmail || 'frontdesk@anvieohotel.com';
  const propertyNpwp = data.propertyNpwp || '01.345.678.9-023.000';

  const guestFullName = `${data.guestFirstName || ''} ${data.guestLastName || ''}`.trim() || 'Tamu Walk-In';
  const cashierName = data.cashierName || 'Front Office Cashier';
  const todayStr = data.businessDate || getHotelToday();
  const printTimestamp = new Date().toLocaleString('id-ID', {
    day: '2-digit', month: 'short', year: 'numeric',
    hour: '2-digit', minute: '2-digit', second: '2-digit'
  });

  const bCalc = data.billingCalculations;
  const balance = bCalc.balance;
  const isPaid = balance <= 0;
  const isRefundable = balance < 0;

  // Currency rate
  const activeCurrencyObj = (data.currencies || []).find(c => c.code === selectedCurrency);
  const exchangeRate = activeCurrencyObj?.rate || (selectedCurrency === 'USD' ? 15500 : selectedCurrency === 'EUR' ? 16800 : selectedCurrency === 'SGD' ? 11600 : 1);

  const convertMoney = (idrAmount: number) => {
    if (selectedCurrency === 'IDR') return `Rp ${fmtMoney(idrAmount)}`;
    const converted = idrAmount / (exchangeRate || 1);
    return `${selectedCurrency} ${converted.toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`;
  };

  // Generate Itemized Detailed Transactions
  const detailedTransactions = useMemo(() => {
    const list: Array<{
      date: string;
      time: string;
      ref: string;
      dept: string;
      desc: string;
      debit: number;
      credit: number;
      folioNo: string;
    }> = [];

    // 1. Room Charges per Night
    const nightly = data.nightlyRate || Math.round(bCalc.baseRoomCharge / Math.max(1, data.nights));
    const checkInD = new Date(data.checkInDate || todayStr);
    // Bagian tiap malam dari sewa dan pajak; rata bila tarifnya sama semua
    const rateSum = (data.nightly || []).reduce((sum, n) => sum + n.rate, 0);
    const share = (i: number) => (rateSum > 0 ? (data.nightly?.[i]?.rate || 0) / rateSum : 1 / Math.max(1, data.nights));

    for (let i = 0; i < Math.max(1, data.nights); i++) {
      const curDate = new Date(checkInD);
      curDate.setDate(curDate.getDate() + i);
      const curDateStr = curDate.toISOString().slice(0, 10);

      list.push({
        date: curDateStr,
        time: '14:00',
        ref: `RC-${data.roomNumber}-${i + 1}`,
        dept: 'Front Desk',
        desc: `Tarif Kamar (Night ${i + 1}/${data.nights}) - Kamar ${data.roomNumber} (${data.roomTypeName || 'Standard'})`,
        debit: data.rateMode === 'inclusive' ? Math.round(bCalc.totalRoomNet * share(i)) : data.nightly?.[i]?.rate ?? nightly,
        credit: 0,
        folioNo: data.folioNo || 'FN1'
      });

      // Daily Tax & Service if separated
      if (bCalc.totalTax > 0) {
        list.push({
          date: curDateStr,
          time: '14:00',
          ref: `TAX-${data.roomNumber}-${i + 1}`,
          dept: 'Tax & Service',
          desc: `Pajak Pemerintah (10%) & Service (5%) Night ${i + 1}`,
          debit: Math.round(bCalc.totalTax * share(i)),
          credit: 0,
          folioNo: data.folioNo || 'FN1'
        });
      }
    }

    // 2. Extra Charges Items
    if (Array.isArray(data.extraCharges) && data.extraCharges.length > 0) {
      data.extraCharges.forEach((item, idx) => {
        if (item.isVoided) return;
        list.push({
          date: item.voucherDate || data.checkInDate,
          time: '16:30',
          ref: item.chargeCode || `EXT-${idx + 1}`,
          dept: item.category || 'Incidentals',
          desc: `${item.chargeName} (Qty: ${item.quantity || 1}) ${item.remark ? `[${item.remark}]` : ''}`,
          debit: item.netAmount || (item.amount * (item.quantity || 1)),
          credit: 0,
          folioNo: item.folioNo || data.folioNo || 'FN1'
        });
      });
    }

    // 3. Payment & Deposit Records
    if (Array.isArray(data.payments) && data.payments.length > 0) {
      data.payments.forEach((p, idx) => {
        if (p.isVoided) return;
        list.push({
          date: p.date || data.checkInDate,
          time: '14:15',
          ref: p.referenceNo || `PAY-${idx + 1}`,
          dept: 'Cashier',
          desc: `${p.paymentTypeName || 'Pembayaran'} ${p.remark ? `[${p.remark}]` : ''}`.trim(),
          debit: p.isRefund ? p.amountIDR : 0,
          credit: p.isRefund ? 0 : p.amountIDR,
          folioNo: p.folioNo || data.folioNo || 'FN1'
        });
      });
    } else if (bCalc.depositAmount > 0) {
      list.push({
        date: data.checkInDate,
        time: '14:10',
        ref: 'DEP-CASH',
        dept: 'Cashier',
        desc: 'Deposit Tunai / Uang Muka Registrasi Tamu',
        debit: 0,
        credit: bCalc.depositAmount,
        folioNo: data.folioNo || 'FN1'
      });
    }

    return list;
  }, [data, bCalc, todayStr]);

  // Compute running balance for detailed transactions
  const itemizedLedger = useMemo(() => {
    let running = 0;
    return detailedTransactions.map(tx => {
      running += (tx.debit - tx.credit);
      return {
        ...tx,
        runningBalance: running
      };
    });
  }, [detailedTransactions]);

  // Document Title by Mode
  const getDocumentHeader = () => {
    switch (activeMode) {
      case 'master_summary':
        return {
          title: 'MASTER FOLIO STATEMENT',
          subtitle: 'TAGIHAN KONSOLIDASI KORPORAT / GROUP BILLING (SUMMARY)',
          code: 'FORM-MFS-01',
          typeBadge: 'MASTER FOLIO'
        };
      case 'master_details':
        return {
          title: 'MASTER FOLIO ITEMIZED REPORT',
          subtitle: 'RINCIAN TRANSAKSI KORPORAT & SUB-FOLIO LENGKAP (DETAILED)',
          code: 'FORM-MFD-02',
          typeBadge: 'MASTER FOLIO DETAILS'
        };
      case 'folio_details':
        return {
          title: 'GUEST FOLIO TRANSACTION LEDGER',
          subtitle: 'BUKTI TRANSAKSI & RINCIAN ITEM TAMU (ITEMIZED STATEMENT)',
          code: 'FORM-GFD-03',
          typeBadge: 'FOLIO DETAILS'
        };
      case 'folio_summary':
      default:
        return {
          title: 'GUEST FOLIO STATEMENT',
          subtitle: 'TAX INVOICE & RINGKASAN TAGIHAN KAMAR TAMU (SUMMARY)',
          code: 'FORM-GFS-00',
          typeBadge: 'GUEST FOLIO'
        };
    }
  };

  const docHeader = getDocumentHeader();

  // Execute Print
  const handlePrint = () => {
    window.print();
  };

  // Copy Summary to Clipboard
  const handleCopySummary = () => {
    const text = `${propertyName} - ${docHeader.title}\n` +
      `Folio #: ${data.folioNo || 'FN1'} | Kamar: ${data.roomNumber} (${data.roomTypeName || 'Standard'})\n` +
      `Tamu: ${guestFullName}\n` +
      `Periode: ${data.checkInDate} s/d ${data.checkOutDate} (${data.nights} Malam)\n` +
      `Total Tagihan: Rp ${fmtMoney(bCalc.grandTotal)}\n` +
      `Deposit/Bayar: Rp ${fmtMoney(bCalc.depositAmount + (bCalc.amountPaid || 0))}\n` +
      `Sisa Saldo (Balance Due): Rp ${fmtMoney(balance)}\n` +
      `Status: ${isPaid ? 'LUNAS' : 'BELUM LUNAS'}`;

    navigator.clipboard.writeText(text);
    setCopied(true);
    setTimeout(() => setCopied(false), 2500);
  };

  if (!isOpen) return null;

  return (
    <>
      {/* ── Scoped Print Stylesheet ── */}
      <style jsx global>{`
        @media print {
          @page {
            size: A4 portrait;
            margin: 10mm;
          }
          /* Hide everything in portal when printing */
          body * {
            visibility: hidden !important;
          }
          body, html {
            background: #ffffff !important;
            overflow: visible !important;
            height: auto !important;
          }
          .erp-overlay {
            position: static !important;
            inset: auto !important;
            background: transparent !important;
            backdrop-filter: none !important;
            overflow: visible !important;
            height: auto !important;
            width: auto !important;
            padding: 0 !important;
            margin: 0 !important;
          }
          /* Show only the paper canvas */
          #folio-print-sheet,
          #folio-print-sheet * {
            visibility: visible !important;
          }
          #folio-print-sheet {
            position: absolute !important;
            left: 0 !important;
            top: 0 !important;
            width: 100% !important;
            max-width: 100% !important;
            margin: 0 !important;
            padding: 8mm 12mm !important;
            background: #ffffff !important;
            color: #0f172a !important;
            box-shadow: none !important;
            border: none !important;
            border-radius: 0 !important;
            transform: none !important;
            -webkit-print-color-adjust: exact !important;
            print-color-adjust: exact !important;
          }
          .no-print {
            display: none !important;
          }
        }
      `}</style>

      {/* ── Backdrop Overlay (95% Slide-Over Drawer) ── */}
      <div
        className="erp-overlay"
        style={{
          position: 'fixed',
          inset: 0,
          background: 'rgba(15, 23, 42, 0.7)',
          backdropFilter: 'blur(4px)',
          zIndex: 10499,
          display: 'flex',
          justifyContent: 'flex-end',
          animation: 'fadeIn 0.2s ease-out'
        }}
        onClick={onClose}
      >
        {/* ── 95% Right Slider Drawer Container ── */}
        <div
          style={{
            width: '95vw',
            maxWidth: '95vw',
            height: '100vh',
            background: 'var(--surface)',
            borderLeft: '1px solid var(--border)',
            boxShadow: '-12px 0 40px rgba(0, 0, 0, 0.35)',
            display: 'flex',
            flexDirection: 'column',
            overflow: 'hidden',
            position: 'relative',
            zIndex: 10500,
            animation: 'slideInRight 0.22s ease-out'
          }}
          onClick={e => e.stopPropagation()}
        >
          {/* ════════════════════════════════════════════════════════════════
          {/* ════════════════════════════════════════════════════════════════
              1. HEADER BARIS 1: TITLE, CONTEXT META & ACTION CONTROLS
              ════════════════════════════════════════════════════════════════ */}
          <div
            className="no-print"
            style={{
              padding: '12px 24px',
              borderBottom: '1px solid var(--border)',
              background: 'var(--surface)',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'space-between',
              gap: 16,
              flexShrink: 0
            }}
          >
            {/* Title & Metadata */}
            <div style={{ display: 'flex', alignItems: 'center', gap: 12, minWidth: 280 }}>
              <div
                style={{
                  width: 38,
                  height: 38,
                  borderRadius: 8,
                  background: 'rgba(37, 99, 235, 0.12)',
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                  color: 'var(--brand)',
                  flexShrink: 0
                }}
              >
                <Receipt size={20} />
              </div>
              <div>
                <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                  <span style={{ fontSize: 16, fontWeight: 800, color: 'var(--text-main)', letterSpacing: -0.2 }}>
                    {docHeader.title}
                  </span>
                  <span
                    className="chip chip-purple"
                    style={{ fontSize: 10, fontWeight: 700, padding: '2px 8px', letterSpacing: 0.5 }}
                  >
                    {docHeader.typeBadge}
                  </span>
                </div>
                <div style={{ fontSize: 11, color: 'var(--text-sub)', marginTop: 2, display: 'flex', gap: 10, alignItems: 'center', flexWrap: 'wrap' }}>
                  <span>Folio: <strong style={{ color: 'var(--text-main)' }}>#{data.folioNo || 'FN1'}</strong></span>
                  <span>&bull;</span>
                  <span>Kamar: <strong style={{ color: 'var(--text-main)' }}>{data.roomNumber}</strong> ({data.roomTypeName || 'Standard'})</span>
                  <span>&bull;</span>
                  <span>Tamu: <strong style={{ color: 'var(--text-main)' }}>{guestFullName}</strong></span>
                  <span>&bull;</span>
                  <span><strong style={{ color: 'var(--brand)' }}>{data.nights} Malam</strong></span>
                </div>
              </div>
            </div>

            {/* Actions: Currency, Zoom, Print, Close */}
            <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
              {/* Currency Converter Dropdown */}
              <div style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
                <span style={{ fontSize: 11, color: 'var(--text-sub)', fontWeight: 600 }}>Kurs:</span>
                <select
                  className="erp-select"
                  value={selectedCurrency}
                  onChange={e => setSelectedCurrency(e.target.value)}
                  style={{ width: 85, height: 32, fontSize: 12, fontWeight: 700 }}
                  title="Pilih Mata Uang Konversi Tagihan"
                >
                  <option value="IDR">IDR (Rp)</option>
                  <option value="USD">USD ($)</option>
                  <option value="EUR">EUR (€)</option>
                  <option value="SGD">SGD (S$)</option>
                </select>
              </div>

              {/* Zoom Controls */}
              <div style={{ display: 'flex', alignItems: 'center', gap: 4, background: 'var(--surface-hover)', borderRadius: 6, padding: '2px 6px', border: '1px solid var(--border)' }}>
                <button
                  type="button"
                  className="erp-btn-icon"
                  style={{ width: 26, height: 26 }}
                  onClick={() => setZoomLevel(prev => Math.max(75, prev - 10))}
                  title="Perkecil Tampilan"
                >
                  <ZoomOut size={13} />
                </button>
                <span style={{ fontSize: 11, fontWeight: 700, minWidth: 36, textAlign: 'center', color: 'var(--text-main)' }}>
                  {zoomLevel}%
                </span>
                <button
                  type="button"
                  className="erp-btn-icon"
                  style={{ width: 26, height: 26 }}
                  onClick={() => setZoomLevel(prev => Math.min(130, prev + 10))}
                  title="Perbesar Tampilan"
                >
                  <ZoomIn size={13} />
                </button>
              </div>

              {/* Copy Summary */}
              <button
                type="button"
                className="erp-btn"
                onClick={handleCopySummary}
                style={{ height: 32, fontSize: 12, gap: 6 }}
                title="Salin Ringkasan Tagihan"
              >
                {copied ? <Check size={14} color="#10b981" /> : <Copy size={14} />}
                <span>{copied ? 'Tersalin' : 'Salin Info'}</span>
              </button>

              {/* Print Action Button */}
              <button
                type="button"
                className="erp-btn erp-btn-primary"
                onClick={handlePrint}
                style={{ height: 32, fontSize: 12, fontWeight: 700, gap: 6, padding: '0 16px' }}
              >
                <Printer size={15} />
                <span>Cetak / Print</span>
              </button>

              {/* Close Button */}
              <button
                type="button"
                className="erp-btn-icon"
                onClick={onClose}
                style={{ width: 32, height: 32 }}
                title="Tutup (ESC)"
              >
                <X size={16} />
              </button>
            </div>
          </div>

          {/* ════════════════════════════════════════════════════════════════
              2. HEADER BARIS 2: DEDICATED TABS BAR & STATUS RINGKAS
              ════════════════════════════════════════════════════════════════ */}
          <div
            className="no-print"
            style={{
              padding: '8px 24px',
              borderBottom: '1px solid var(--border)',
              background: 'var(--surface-hover)',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'space-between',
              gap: 16,
              flexShrink: 0
            }}
          >
            {/* Mode Switcher Tabs (Row 2 Sisi Kiri) */}
            <div
              style={{
                display: 'inline-flex',
                background: 'var(--surface)',
                padding: 3,
                borderRadius: 8,
                border: '1px solid var(--border)',
                gap: 4
              }}
            >
              {[
                { key: 'folio_summary', label: 'Folio: Summary', icon: <FileText size={14} />, desc: 'Ringkasan tagihan & deposit kamar tamu' },
                { key: 'folio_details', label: 'Folio: Details', icon: <CreditCard size={14} />, desc: 'Buku besar transaksi rinci kamar tamu' },
                { key: 'master_summary', label: 'Master Folio: Summary', icon: <Building2 size={14} />, desc: 'Ringkasan tagihan konsolidasi korporat/group' },
                { key: 'master_details', label: 'Master Folio: Details', icon: <History size={14} />, desc: 'Rincian transaksi seluruh kamar group' }
              ].map(tab => {
                const isActive = activeMode === tab.key;
                return (
                  <button
                    key={tab.key}
                    type="button"
                    onClick={() => setActiveMode(tab.key as FolioPrintMode)}
                    style={{
                      display: 'inline-flex',
                      alignItems: 'center',
                      gap: 7,
                      padding: '7px 14px',
                      fontSize: 12,
                      fontWeight: isActive ? 700 : 500,
                      borderRadius: 6,
                      border: isActive ? '1px solid var(--border)' : '1px solid transparent',
                      cursor: 'pointer',
                      background: isActive ? 'var(--surface)' : 'transparent',
                      color: isActive ? 'var(--brand)' : 'var(--text-sub)',
                      boxShadow: isActive ? '0 1px 4px rgba(0,0,0,0.08)' : 'none',
                      transition: 'all 0.15s ease'
                    }}
                    title={tab.desc}
                  >
                    <span style={{ color: isActive ? 'var(--brand)' : 'var(--text-sub)' }}>
                      {tab.icon}
                    </span>
                    <span>{tab.label}</span>
                  </button>
                );
              })}
            </div>

            {/* Quick Balance Status & Currency Note (Row 2 Sisi Kanan) */}
            <div style={{ display: 'flex', alignItems: 'center', gap: 14 }}>
              {selectedCurrency !== 'IDR' && (
                <span className="chip chip-info" style={{ fontSize: 11, fontWeight: 600 }}>
                  Kurs: 1 {selectedCurrency} = Rp {fmtMoney(exchangeRate)}
                </span>
              )}
              <div style={{ display: 'flex', alignItems: 'center', gap: 8, fontSize: 12 }}>
                <span style={{ color: 'var(--text-sub)', fontSize: 11, fontWeight: 500 }}>Saldo Tagihan:</span>
                <span
                  style={{
                    fontSize: 14,
                    fontWeight: 900,
                    color: isPaid ? '#10b981' : isRefundable ? '#3b82f6' : '#ef4444'
                  }}
                >
                  {convertMoney(balance)}
                </span>
                <span
                  className={`chip ${isPaid ? 'chip-success' : isRefundable ? 'chip-purple' : 'chip-warning'}`}
                  style={{ fontSize: 10, fontWeight: 700, padding: '2px 8px' }}
                >
                  {isPaid ? 'LUNAS (PAID)' : isRefundable ? 'REFUNDABLE' : 'BELUM LUNAS'}
                </span>
              </div>
            </div>
          </div>

          {/* ════════════════════════════════════════════════════════════════
              3. SCROLLABLE CANVAS WORKSPACE (Realistic A4 Preview Paper)
              ════════════════════════════════════════════════════════════════ */}
          <div
            style={{
              flex: 1,
              overflowY: 'auto',
              padding: '30px 20px',
              background: 'var(--bg)',
              display: 'flex',
              justifyContent: 'center',
              alignItems: 'flex-start'
            }}
          >
            {/* ── Realistic A4 Paper Canvas ── */}
            <div
              id="folio-print-sheet"
              ref={printCanvasRef}
              style={{
                width: '100%',
                maxWidth: '840px',
                minHeight: '1050px',
                background: '#ffffff',
                color: '#0f172a',
                padding: '44px 50px',
                boxShadow: '0 8px 32px rgba(0, 0, 0, 0.25)',
                borderRadius: 4,
                fontFamily: 'Inter, system-ui, -apple-system, sans-serif',
                transform: `scale(${zoomLevel / 100})`,
                transformOrigin: 'top center',
                transition: 'transform 0.15s ease-out',
                position: 'relative'
              }}
            >
              {/* ── WATERMARK STAMP ── */}
              <div
                style={{
                  position: 'absolute',
                  top: '38%',
                  left: '50%',
                  transform: 'translate(-50%, -50%) rotate(-25deg)',
                  fontSize: 64,
                  fontWeight: 900,
                  letterSpacing: 4,
                  color: isPaid ? 'rgba(16, 185, 129, 0.08)' : 'rgba(239, 68, 68, 0.08)',
                  pointerEvents: 'none',
                  userSelect: 'none',
                  border: isPaid ? '6px solid rgba(16, 185, 129, 0.12)' : '6px solid rgba(239, 68, 68, 0.12)',
                  padding: '10px 40px',
                  borderRadius: 12,
                  zIndex: 0
                }}
              >
                {isPaid ? 'PAID / LUNAS' : 'OFFICIAL STATEMENT'}
              </div>

              {/* ── HOTEL BRAND LETTERHEAD ── */}
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', borderBottom: '2px solid #0f172a', paddingBottom: 16, marginBottom: 20 }}>
                {/* Logo & Hotel Address */}
                <div style={{ maxWidth: '62%' }}>
                  <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
                    <div
                      style={{
                        width: 36,
                        height: 36,
                        borderRadius: 6,
                        background: '#0f172a',
                        color: '#ffffff',
                        display: 'flex',
                        alignItems: 'center',
                        justifyContent: 'center',
                        fontWeight: 900,
                        fontSize: 18,
                        letterSpacing: 1
                      }}
                    >
                      A
                    </div>
                    <div>
                      <div style={{ fontSize: 20, fontWeight: 900, color: '#0f172a', letterSpacing: 0.8, textTransform: 'uppercase' }}>
                        {propertyName}
                      </div>
                      <div style={{ fontSize: 10, fontWeight: 600, color: '#64748b', letterSpacing: 1.5, textTransform: 'uppercase' }}>
                        Hospitality &amp; Luxury Resorts
                      </div>
                    </div>
                  </div>
                  <div style={{ fontSize: 11, color: '#475569', marginTop: 8, lineHeight: 1.5 }}>
                    {propertyAddress}<br />
                    Tel: {propertyPhone} | Email: {propertyEmail} | NPWP: {propertyNpwp}
                  </div>
                </div>

                {/* Document Title Banner */}
                <div style={{ textAlign: 'right' }}>
                  <div style={{ fontSize: 16, fontWeight: 900, color: '#0f172a', letterSpacing: 0.5, textTransform: 'uppercase' }}>
                    {docHeader.title}
                  </div>
                  <div style={{ fontSize: 10, fontWeight: 700, color: '#2563eb', marginTop: 2, letterSpacing: 0.4 }}>
                    {docHeader.subtitle}
                  </div>
                  <div style={{ marginTop: 8, display: 'inline-flex', flexDirection: 'column', alignItems: 'flex-end', gap: 2 }}>
                    <div style={{ fontSize: 11, color: '#64748b' }}>
                      No. Dokumen: <strong style={{ color: '#0f172a', fontFamily: 'monospace' }}>{data.billNo || data.folioNo || 'FOL-001'}</strong>
                    </div>
                    <div style={{ fontSize: 10, color: '#64748b' }}>
                      Tanggal Cetak: <strong style={{ color: '#0f172a' }}>{printTimestamp}</strong>
                    </div>
                  </div>
                </div>
              </div>

              {/* ── GUEST & RESERVATION DETAILS BOX (Clean Grid) ── */}
              <div
                style={{
                  border: '1px solid #cbd5e1',
                  borderRadius: 6,
                  padding: '12px 16px',
                  marginBottom: 20,
                  background: '#f8fafc',
                  display: 'grid',
                  gridTemplateColumns: 'repeat(4, 1fr)',
                  gap: '10px 14px',
                  fontSize: 11
                }}
              >
                <div>
                  <div style={{ fontSize: 9, fontWeight: 700, color: '#64748b', textTransform: 'uppercase', letterSpacing: 0.5 }}>Nama Tamu (Guest)</div>
                  <div style={{ fontSize: 13, fontWeight: 800, color: '#0f172a', marginTop: 2 }}>{guestFullName}</div>
                  <div style={{ fontSize: 10, color: '#64748b' }}>{data.guestPhone || data.guestEmail || 'Direct Walk-In'}</div>
                </div>

                <div>
                  <div style={{ fontSize: 9, fontWeight: 700, color: '#64748b', textTransform: 'uppercase', letterSpacing: 0.5 }}>Kamar (Room)</div>
                  <div style={{ fontSize: 13, fontWeight: 800, color: '#2563eb', marginTop: 2 }}>Kamar {data.roomNumber}</div>
                  <div style={{ fontSize: 10, color: '#64748b' }}>{data.roomTypeName || 'Deluxe Room'}</div>
                </div>

                <div>
                  <div style={{ fontSize: 9, fontWeight: 700, color: '#64748b', textTransform: 'uppercase', letterSpacing: 0.5 }}>Check-In &bull; Arrival</div>
                  <div style={{ fontSize: 12, fontWeight: 700, color: '#0f172a', marginTop: 2 }}>{fmtDateIndo(data.checkInDate)}</div>
                  <div style={{ fontSize: 10, color: '#64748b' }}>Jam: {data.checkInTime || '14:00 WIB'}</div>
                </div>

                <div>
                  <div style={{ fontSize: 9, fontWeight: 700, color: '#64748b', textTransform: 'uppercase', letterSpacing: 0.5 }}>Check-Out &bull; Departure</div>
                  <div style={{ fontSize: 12, fontWeight: 700, color: '#0f172a', marginTop: 2 }}>{fmtDateIndo(data.checkOutDate)}</div>
                  <div style={{ fontSize: 10, color: '#64748b' }}>Durasi: <strong>{data.nights} Malam</strong></div>
                </div>

                {/* Row 2: Billing Entity, Confirmation, Folio, Cashier */}
                <div style={{ borderTop: '1px dashed #cbd5e1', paddingTop: 8 }}>
                  <div style={{ fontSize: 9, fontWeight: 700, color: '#64748b', textTransform: 'uppercase', letterSpacing: 0.5 }}>Entitas Tagihan (Bill To)</div>
                  <div style={{ fontSize: 11, fontWeight: 700, color: '#0f172a', marginTop: 2 }}>
                    {data.isGroupBooking && data.groupData?.groupName
                      ? `Group: ${data.groupData.groupName}`
                      : data.billTo || 'Guest Personal (Tamu)'}
                  </div>
                </div>

                <div style={{ borderTop: '1px dashed #cbd5e1', paddingTop: 8 }}>
                  <div style={{ fontSize: 9, fontWeight: 700, color: '#64748b', textTransform: 'uppercase', letterSpacing: 0.5 }}>No. Reservasi / Registrasi</div>
                  <div style={{ fontSize: 11, fontWeight: 700, color: '#0f172a', marginTop: 2, fontFamily: 'monospace' }}>
                    {data.reservationNo || data.registrationNo || 'WALK-IN-DIRECT'}
                  </div>
                </div>

                <div style={{ borderTop: '1px dashed #cbd5e1', paddingTop: 8 }}>
                  <div style={{ fontSize: 9, fontWeight: 700, color: '#64748b', textTransform: 'uppercase', letterSpacing: 0.5 }}>Master / Sub-Folio #</div>
                  <div style={{ fontSize: 11, fontWeight: 700, color: '#0f172a', marginTop: 2, fontFamily: 'monospace' }}>
                    {data.folioNo || 'FN1'} {activeMode.startsWith('master') ? '(Master Bill)' : ''}
                  </div>
                </div>

                <div style={{ borderTop: '1px dashed #cbd5e1', paddingTop: 8 }}>
                  <div style={{ fontSize: 9, fontWeight: 700, color: '#64748b', textTransform: 'uppercase', letterSpacing: 0.5 }}>Petugas Kasir (Cashier)</div>
                  <div style={{ fontSize: 11, fontWeight: 700, color: '#0f172a', marginTop: 2 }}>{cashierName}</div>
                </div>
              </div>

              {/* ════════════════════════════════════════════════════════════════
                  4. MODE A: FOLIO SUMMARY VIEW (folio_summary / master_summary)
                  ════════════════════════════════════════════════════════════════ */}
              {(activeMode === 'folio_summary' || activeMode === 'master_summary') && (
                <div>
                  <div style={{ fontSize: 12, fontWeight: 800, color: '#0f172a', textTransform: 'uppercase', letterSpacing: 0.5, marginBottom: 8, display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                    <span>Ringkasan Beban Tagihan &amp; Pajak (Billing Breakdown)</span>
                    <span style={{ fontSize: 10, fontWeight: 600, color: '#64748b' }}>Mata Uang: IDR (Rupiah)</span>
                  </div>

                  <table style={{ width: '100%', borderCollapse: 'collapse', fontSize: 11, marginBottom: 20 }}>
                    <thead>
                      <tr style={{ background: '#f1f5f9', borderTop: '2px solid #0f172a', borderBottom: '1px solid #cbd5e1' }}>
                        <th style={{ padding: '8px 10px', textAlign: 'left', fontWeight: 700, width: 40 }}>No</th>
                        <th style={{ padding: '8px 10px', textAlign: 'left', fontWeight: 700 }}>Deskripsi Komponen Tagihan</th>
                        <th style={{ padding: '8px 10px', textAlign: 'center', fontWeight: 700, width: 90 }}>Kategori</th>
                        <th style={{ padding: '8px 10px', textAlign: 'center', fontWeight: 700, width: 80 }}>Kuantitas</th>
                        <th style={{ padding: '8px 10px', textAlign: 'right', fontWeight: 700, width: 140 }}>Jumlah Nominal (Rp)</th>
                        {selectedCurrency !== 'IDR' && (
                          <th style={{ padding: '8px 10px', textAlign: 'right', fontWeight: 700, width: 130 }}>Nilai ({selectedCurrency})</th>
                        )}
                      </tr>
                    </thead>
                    <tbody>
                      {/* 1. Room Charge Net */}
                      <tr style={{ borderBottom: '1px solid #e2e8f0' }}>
                        <td style={{ padding: '8px 10px', textAlign: 'center', color: '#64748b' }}>1</td>
                        <td style={{ padding: '8px 10px' }}>
                          <strong style={{ color: '#0f172a' }}>Tarif Sewa Kamar Netto (Room Rent)</strong>
                          <div style={{ fontSize: 10, color: '#64748b' }}>
                            Kamar {data.roomNumber} &bull; {data.nights} Malam @ Rp {fmtMoney(Math.round(bCalc.totalRoomNet / Math.max(1, data.nights)))}
                          </div>
                        </td>
                        <td style={{ padding: '8px 10px', textAlign: 'center' }}>
                          <span style={{ fontSize: 10, padding: '2px 6px', background: '#e0e7ff', color: '#3730a3', borderRadius: 4, fontWeight: 600 }}>
                            Room Charge
                          </span>
                        </td>
                        <td style={{ padding: '8px 10px', textAlign: 'center', fontWeight: 600 }}>{data.nights} Malam</td>
                        <td style={{ padding: '8px 10px', textAlign: 'right', fontWeight: 700, color: '#0f172a' }}>
                          Rp {fmtMoney(bCalc.totalRoomNet)}
                        </td>
                        {selectedCurrency !== 'IDR' && (
                          <td style={{ padding: '8px 10px', textAlign: 'right', fontWeight: 700, color: '#2563eb' }}>
                            {convertMoney(bCalc.totalRoomNet)}
                          </td>
                        )}
                      </tr>

                      {/* 2. Service Charge */}
                      {bCalc.totalService > 0 && (
                        <tr style={{ borderBottom: '1px solid #e2e8f0' }}>
                          <td style={{ padding: '8px 10px', textAlign: 'center', color: '#64748b' }}>2</td>
                          <td style={{ padding: '8px 10px' }}>
                            <strong style={{ color: '#0f172a' }}>Biaya Layanan Hotel (Service Charge 5%)</strong>
                            <div style={{ fontSize: 10, color: '#64748b' }}>Dihitung dari tarif dasar netto kamar</div>
                          </td>
                          <td style={{ padding: '8px 10px', textAlign: 'center' }}>
                            <span style={{ fontSize: 10, padding: '2px 6px', background: '#f1f5f9', color: '#475569', borderRadius: 4, fontWeight: 600 }}>
                              Service
                            </span>
                          </td>
                          <td style={{ padding: '8px 10px', textAlign: 'center' }}>5%</td>
                          <td style={{ padding: '8px 10px', textAlign: 'right', fontWeight: 700, color: '#0f172a' }}>
                            Rp {fmtMoney(bCalc.totalService)}
                          </td>
                          {selectedCurrency !== 'IDR' && (
                            <td style={{ padding: '8px 10px', textAlign: 'right', fontWeight: 700, color: '#2563eb' }}>
                              {convertMoney(bCalc.totalService)}
                            </td>
                          )}
                        </tr>
                      )}

                      {/* 3. Government Tax / PPN 10% */}
                      {bCalc.totalVat > 0 && (
                        <tr style={{ borderBottom: '1px solid #e2e8f0' }}>
                          <td style={{ padding: '8px 10px', textAlign: 'center', color: '#64748b' }}>3</td>
                          <td style={{ padding: '8px 10px' }}>
                            <strong style={{ color: '#0f172a' }}>Pajak Pemerintah / PB1 / PPN (10%)</strong>
                            <div style={{ fontSize: 10, color: '#64748b' }}>Kepatuhan regulasi perpajakan daerah</div>
                          </td>
                          <td style={{ padding: '8px 10px', textAlign: 'center' }}>
                            <span style={{ fontSize: 10, padding: '2px 6px', background: '#fef3c7', color: '#92400e', borderRadius: 4, fontWeight: 600 }}>
                              Gov Tax
                            </span>
                          </td>
                          <td style={{ padding: '8px 10px', textAlign: 'center' }}>10%</td>
                          <td style={{ padding: '8px 10px', textAlign: 'right', fontWeight: 700, color: '#0f172a' }}>
                            Rp {fmtMoney(bCalc.totalVat)}
                          </td>
                          {selectedCurrency !== 'IDR' && (
                            <td style={{ padding: '8px 10px', textAlign: 'right', fontWeight: 700, color: '#2563eb' }}>
                              {convertMoney(bCalc.totalVat)}
                            </td>
                          )}
                        </tr>
                      )}

                      {/* 4. Extra Charges & Incidentals */}
                      {bCalc.extraCharges > 0 && (
                        <tr style={{ borderBottom: '1px solid #e2e8f0' }}>
                          <td style={{ padding: '8px 10px', textAlign: 'center', color: '#64748b' }}>4</td>
                          <td style={{ padding: '8px 10px' }}>
                            <strong style={{ color: '#0f172a' }}>Biaya Tambahan &amp; Incidentals (Extra Charges)</strong>
                            <div style={{ fontSize: 10, color: '#64748b' }}>
                              Layanan tambahan hotel (F&amp;B, Laundry, Extra Bed, Minibar)
                            </div>
                          </td>
                          <td style={{ padding: '8px 10px', textAlign: 'center' }}>
                            <span style={{ fontSize: 10, padding: '2px 6px', background: '#ecfdf5', color: '#065f46', borderRadius: 4, fontWeight: 600 }}>
                              Extra Service
                            </span>
                          </td>
                          <td style={{ padding: '8px 10px', textAlign: 'center' }}>
                            {data.extraCharges?.length || 1} Item
                          </td>
                          <td style={{ padding: '8px 10px', textAlign: 'right', fontWeight: 700, color: '#0f172a' }}>
                            Rp {fmtMoney(bCalc.extraCharges)}
                          </td>
                          {selectedCurrency !== 'IDR' && (
                            <td style={{ padding: '8px 10px', textAlign: 'right', fontWeight: 700, color: '#2563eb' }}>
                              {convertMoney(bCalc.extraCharges)}
                            </td>
                          )}
                        </tr>
                      )}

                      {/* 5. Discounts (if any) */}
                      {(bCalc.roomDiscount || 0) > 0 && (
                        <tr style={{ borderBottom: '1px solid #e2e8f0' }}>
                          <td style={{ padding: '8px 10px', textAlign: 'center', color: '#64748b' }}>5</td>
                          <td style={{ padding: '8px 10px' }}>
                            <strong style={{ color: '#ef4444' }}>Potongan Harga / Diskon Kamar (Discount)</strong>
                          </td>
                          <td style={{ padding: '8px 10px', textAlign: 'center' }}>
                            <span style={{ fontSize: 10, padding: '2px 6px', background: '#fee2e2', color: '#991b1b', borderRadius: 4, fontWeight: 600 }}>
                              Discount
                            </span>
                          </td>
                          <td style={{ padding: '8px 10px', textAlign: 'center' }}>-</td>
                          <td style={{ padding: '8px 10px', textAlign: 'right', fontWeight: 700, color: '#ef4444' }}>
                            -Rp {fmtMoney(bCalc.roomDiscount)}
                          </td>
                          {selectedCurrency !== 'IDR' && (
                            <td style={{ padding: '8px 10px', textAlign: 'right', fontWeight: 700, color: '#ef4444' }}>
                              -{convertMoney(bCalc.roomDiscount || 0)}
                            </td>
                          )}
                        </tr>
                      )}
                    </tbody>
                  </table>

                  {/* Payments & Deposits Box */}
                  <div style={{ fontSize: 12, fontWeight: 800, color: '#0f172a', textTransform: 'uppercase', letterSpacing: 0.5, marginBottom: 8 }}>
                    Daftar Pembayaran &amp; Uang Muka / Deposit (Credits)
                  </div>
                  <table style={{ width: '100%', borderCollapse: 'collapse', fontSize: 11, marginBottom: 20 }}>
                    <thead>
                      <tr style={{ background: '#f1f5f9', borderTop: '2px solid #0f172a', borderBottom: '1px solid #cbd5e1' }}>
                        <th style={{ padding: '6px 10px', textAlign: 'left', fontWeight: 700 }}>Tanggal</th>
                        <th style={{ padding: '6px 10px', textAlign: 'left', fontWeight: 700 }}>Metode Pembayaran</th>
                        <th style={{ padding: '6px 10px', textAlign: 'left', fontWeight: 700 }}>No. Bukti / Referensi</th>
                        <th style={{ padding: '6px 10px', textAlign: 'right', fontWeight: 700 }}>Jumlah Diterima (Rp)</th>
                      </tr>
                    </thead>
                    <tbody>
                      {bCalc.depositAmount > 0 ? (
                        <tr style={{ borderBottom: '1px solid #e2e8f0' }}>
                          <td style={{ padding: '6px 10px' }}>{fmtDateIndo(data.checkInDate)}</td>
                          <td style={{ padding: '6px 10px' }}>
                            <strong style={{ color: '#059669' }}>Deposit Uang Muka Registrasi</strong>
                          </td>
                          <td style={{ padding: '6px 10px', fontFamily: 'monospace' }}>DEP-INIT</td>
                          <td style={{ padding: '6px 10px', textAlign: 'right', fontWeight: 700, color: '#059669' }}>
                            Rp {fmtMoney(bCalc.depositAmount)}
                          </td>
                        </tr>
                      ) : (
                        <tr style={{ borderBottom: '1px solid #e2e8f0' }}>
                          <td colSpan={4} style={{ padding: '10px', textAlign: 'center', color: '#94a3b8', fontStyle: 'italic' }}>
                            Belum ada deposit atau pembayaran yang tercatat pada folio ini.
                          </td>
                        </tr>
                      )}
                    </tbody>
                  </table>
                </div>
              )}

              {/* ════════════════════════════════════════════════════════════════
                  5. MODE B: FOLIO DETAILS VIEW (folio_details / master_details)
                  ════════════════════════════════════════════════════════════════ */}
              {(activeMode === 'folio_details' || activeMode === 'master_details') && (
                <div>
                  <div style={{ fontSize: 12, fontWeight: 800, color: '#0f172a', textTransform: 'uppercase', letterSpacing: 0.5, marginBottom: 8, display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                    <span>Buku Besar Transaksi Rinci (Chronological Itemized Ledger)</span>
                    <span style={{ fontSize: 10, fontWeight: 600, color: '#64748b' }}>
                      Total {itemizedLedger.length} Baris Transaksi
                    </span>
                  </div>

                  <table style={{ width: '100%', borderCollapse: 'collapse', fontSize: 10, marginBottom: 20 }}>
                    <thead>
                      <tr style={{ background: '#f1f5f9', borderTop: '2px solid #0f172a', borderBottom: '1px solid #cbd5e1' }}>
                        <th style={{ padding: '8px 8px', textAlign: 'left', fontWeight: 700, width: 75 }}>Tanggal</th>
                        <th style={{ padding: '8px 6px', textAlign: 'center', fontWeight: 700, width: 45 }}>Jam</th>
                        <th style={{ padding: '8px 8px', textAlign: 'left', fontWeight: 700, width: 85 }}>No. Bukti</th>
                        <th style={{ padding: '8px 8px', textAlign: 'left', fontWeight: 700, width: 85 }}>Departemen</th>
                        <th style={{ padding: '8px 8px', textAlign: 'left', fontWeight: 700 }}>Deskripsi Transaksi / Item</th>
                        <th style={{ padding: '8px 8px', textAlign: 'right', fontWeight: 700, width: 100 }}>Debit (Tagihan)</th>
                        <th style={{ padding: '8px 8px', textAlign: 'right', fontWeight: 700, width: 95 }}>Kredit (Bayar)</th>
                        <th style={{ padding: '8px 8px', textAlign: 'right', fontWeight: 700, width: 105 }}>Saldo Kumulatif</th>
                      </tr>
                    </thead>
                    <tbody>
                      {itemizedLedger.map((tx, idx) => (
                        <tr
                          key={idx}
                          style={{
                            borderBottom: '1px solid #e2e8f0',
                            background: idx % 2 === 0 ? '#ffffff' : '#f8fafc'
                          }}
                        >
                          <td style={{ padding: '6px 8px', whiteSpace: 'nowrap' }}>{tx.date}</td>
                          <td style={{ padding: '6px 6px', textAlign: 'center', color: '#64748b' }}>{tx.time}</td>
                          <td style={{ padding: '6px 8px', fontFamily: 'monospace', fontWeight: 600, color: '#2563eb' }}>
                            {tx.ref}
                          </td>
                          <td style={{ padding: '6px 8px', color: '#475569' }}>{tx.dept}</td>
                          <td style={{ padding: '6px 8px', fontWeight: 500, color: '#0f172a' }}>{tx.desc}</td>
                          <td style={{ padding: '6px 8px', textAlign: 'right', fontWeight: 600, color: tx.debit > 0 ? '#0f172a' : '#94a3b8' }}>
                            {tx.debit > 0 ? `Rp ${fmtMoney(tx.debit)}` : '-'}
                          </td>
                          <td style={{ padding: '6px 8px', textAlign: 'right', fontWeight: 600, color: tx.credit > 0 ? '#059669' : '#94a3b8' }}>
                            {tx.credit > 0 ? `Rp ${fmtMoney(tx.credit)}` : '-'}
                          </td>
                          <td style={{ padding: '6px 8px', textAlign: 'right', fontWeight: 700, color: tx.runningBalance > 0 ? '#b91c1c' : '#059669' }}>
                            Rp {fmtMoney(tx.runningBalance)}
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              )}

              {/* ════════════════════════════════════════════════════════════════
                  6. BILLING SUMMARY & GRAND TOTAL BOX (2-Columns)
                  ════════════════════════════════════════════════════════════════ */}
              <div
                style={{
                  borderTop: '2px solid #0f172a',
                  paddingTop: 16,
                  display: 'grid',
                  gridTemplateColumns: '1.2fr 1fr',
                  gap: 24,
                  marginBottom: 24
                }}
              >
                {/* Left Column: Terbilang, Bank Account & Official Notes */}
                <div>
                  {/* Terbilang Banner */}
                  <div
                    style={{
                      background: '#f8fafc',
                      border: '1px solid #cbd5e1',
                      borderRadius: 6,
                      padding: '10px 14px',
                      marginBottom: 14
                    }}
                  >
                    <div style={{ fontSize: 9, fontWeight: 700, color: '#64748b', textTransform: 'uppercase', letterSpacing: 0.5 }}>
                      Terbilang (Amount in Words):
                    </div>
                    <div style={{ fontSize: 12, fontWeight: 700, color: '#0f172a', marginTop: 3, fontStyle: 'italic' }}>
                      "{terbilang(balance > 0 ? balance : bCalc.grandTotal)}"
                    </div>
                  </div>

                  {/* Bank Account Info for Settlement */}
                  <div style={{ fontSize: 10, color: '#475569', lineHeight: 1.6, background: '#f8fafc', padding: '8px 12px', borderRadius: 6, border: '1px solid #e2e8f0' }}>
                    <strong style={{ color: '#0f172a' }}>Rekening Resmi Pembayaran / Transfer:</strong><br />
                    Bank BCA: <strong>800-987-6543</strong> a/n PT Anvieo Hospitality Resorts<br />
                    Bank Mandiri: <strong>145-00-9876543-2</strong> a/n PT Anvieo Hospitality Resorts
                  </div>

                  {/* Terms & Regulations */}
                  <div style={{ fontSize: 9, color: '#64748b', marginTop: 10, lineHeight: 1.5 }}>
                    * Waktu Check-Out standar pukul 12:00 WIB. Keterlambatan check-out tanpa konfirmasi dikenakan biaya tambahan.<br />
                    * Kartu kunci RFID wajib dikembalikan ke petugas Front Desk saat check-out.<br />
                    * Dokumen ini sah sebagai tanda terima resmi dan bukti rekonsiliasi akuntansi hotel.
                  </div>
                </div>

                {/* Right Column: Total Calculations & Balance Due */}
                <div style={{ display: 'flex', flexDirection: 'column', gap: 6, fontSize: 11 }}>
                  <div style={{ display: 'flex', justifyContent: 'space-between', color: '#475569' }}>
                    <span>Total Tarif Kamar (Room Charge)</span>
                    <strong style={{ color: '#0f172a' }}>Rp {fmtMoney(bCalc.totalRate)}</strong>
                  </div>

                  {bCalc.extraCharges > 0 && (
                    <div style={{ display: 'flex', justifyContent: 'space-between', color: '#475569' }}>
                      <span>Biaya Tambahan (Extra Charges)</span>
                      <strong style={{ color: '#0f172a' }}>Rp {fmtMoney(bCalc.extraCharges)}</strong>
                    </div>
                  )}

                  <div style={{ display: 'flex', justifyContent: 'space-between', color: '#475569' }}>
                    <span>Pajak &amp; Service Terpadu</span>
                    <strong style={{ color: '#0f172a' }}>Rp {fmtMoney(bCalc.totalTax)}</strong>
                  </div>

                  <div style={{ display: 'flex', justifyContent: 'space-between', borderTop: '1px solid #cbd5e1', paddingTop: 6, fontWeight: 700, color: '#0f172a', fontSize: 12 }}>
                    <span>Total Tagihan Bruto (Gross Bill)</span>
                    <span>Rp {fmtMoney(bCalc.grandTotal)}</span>
                  </div>

                  <div style={{ display: 'flex', justifyContent: 'space-between', color: '#059669', fontWeight: 600 }}>
                    <span>Deposit / Uang Muka Diterima (-)</span>
                    <span>-Rp {fmtMoney(bCalc.depositAmount + (bCalc.amountPaid || 0))}</span>
                  </div>

                  {/* Final Balance Due Box */}
                  <div
                    style={{
                      marginTop: 8,
                      padding: '12px 16px',
                      background: isPaid ? '#ecfdf5' : isRefundable ? '#eff6ff' : '#fef2f2',
                      border: isPaid ? '2px solid #10b981' : isRefundable ? '2px solid #3b82f6' : '2px solid #ef4444',
                      borderRadius: 6,
                      display: 'flex',
                      flexDirection: 'column',
                      gap: 4
                    }}
                  >
                    <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                      <span style={{ fontSize: 11, fontWeight: 800, textTransform: 'uppercase', color: isPaid ? '#065f46' : isRefundable ? '#1e40af' : '#991b1b', letterSpacing: 0.5 }}>
                        {isPaid ? 'SALDO TAGIHAN (LUNAS)' : isRefundable ? 'SALDO PENGEMBALIAN (REFUND)' : 'SISA TAGIHAN (BALANCE DUE)'}
                      </span>
                      <span
                        style={{
                          fontSize: 9,
                          fontWeight: 800,
                          padding: '2px 6px',
                          borderRadius: 4,
                          background: isPaid ? '#10b981' : isRefundable ? '#3b82f6' : '#ef4444',
                          color: '#ffffff'
                        }}
                      >
                        {isPaid ? 'PAID IN FULL' : isRefundable ? 'REFUNDABLE' : 'UNPAID'}
                      </span>
                    </div>

                    <div style={{ fontSize: 20, fontWeight: 900, color: isPaid ? '#065f46' : isRefundable ? '#1e40af' : '#b91c1c' }}>
                      {convertMoney(Math.abs(balance))}
                    </div>

                    {selectedCurrency !== 'IDR' && (
                      <div style={{ fontSize: 10, color: '#64748b' }}>
                        Setara dengan: Rp {fmtMoney(Math.abs(balance))} (IDR)
                      </div>
                    )}
                  </div>
                </div>
              </div>

              {/* ════════════════════════════════════════════════════════════════
                  7. SIGNATURES & OFFICIAL STAMP BLOCK
                  ════════════════════════════════════════════════════════════════ */}
              <div
                style={{
                  borderTop: '1px solid #cbd5e1',
                  paddingTop: 16,
                  display: 'grid',
                  gridTemplateColumns: '1fr 1fr',
                  gap: 36,
                  pageBreakInside: 'avoid'
                }}
              >
                {/* Guest Signature */}
                <div>
                  <div style={{ fontSize: 10, fontWeight: 700, color: '#0f172a', textTransform: 'uppercase' }}>
                    Tanda Tangan Tamu (Guest Signature)
                  </div>
                  <div style={{ fontSize: 9, color: '#64748b', marginTop: 3, lineHeight: 1.4 }}>
                    Saya menyetujui rincian tagihan di atas dan bersedia bertanggung jawab secara pribadi atas pelunasan tagihan ini.
                  </div>
                  <div style={{ height: 60, borderBottom: '1px solid #94a3b8', marginTop: 12 }}></div>
                  <div style={{ fontSize: 11, fontWeight: 700, color: '#0f172a', marginTop: 6 }}>
                    {guestFullName}
                  </div>
                </div>

                {/* Cashier / Manager Signature */}
                <div style={{ textAlign: 'right' }}>
                  <div style={{ fontSize: 10, fontWeight: 700, color: '#0f172a', textTransform: 'uppercase' }}>
                    Petugas Front Desk / Kasir (Duty Manager)
                  </div>
                  <div style={{ fontSize: 9, color: '#64748b', marginTop: 3 }}>
                    {propertyName} &bull; {todayStr}
                  </div>
                  <div style={{ height: 60, borderBottom: '1px solid #94a3b8', marginTop: 12, display: 'flex', justifyContent: 'flex-end', alignItems: 'flex-end' }}>
                    <div
                      style={{
                        border: '1.5px dashed #cbd5e1',
                        borderRadius: 4,
                        padding: '2px 10px',
                        fontSize: 8,
                        color: '#94a3b8',
                        marginBottom: 4
                      }}
                    >
                      [Cap Stempel Hotel]
                    </div>
                  </div>
                  <div style={{ fontSize: 11, fontWeight: 700, color: '#0f172a', marginTop: 6 }}>
                    {cashierName}
                  </div>
                </div>
              </div>

              {/* ── FOOTER AUDIT BAR ── */}
              <div
                style={{
                  marginTop: 24,
                  paddingTop: 8,
                  borderTop: '1px dashed #e2e8f0',
                  display: 'flex',
                  justifyContent: 'space-between',
                  alignItems: 'center',
                  fontSize: 9,
                  color: '#94a3b8'
                }}
              >
                <span>Sistem PMS: <strong>Anvieo ERP Hospitality</strong> &bull; Versi 2.4.0</span>
                <span>Dokumen dicetak otomatis dari modul Front Desk &bull; Hal 1 dari 1</span>
              </div>
            </div>
          </div>

          {/* ════════════════════════════════════════════════════════════════
              8. PINNED DRAWER FOOTER (Bottom Action Bar)
              ════════════════════════════════════════════════════════════════ */}
          <div
            className="no-print"
            style={{
              padding: '12px 24px',
              borderTop: '1px solid var(--border)',
              background: 'var(--surface)',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'space-between',
              flexShrink: 0
            }}
          >
            {/* Real-time Financial Ticker */}
            <div style={{ display: 'flex', alignItems: 'center', gap: 16 }}>
              <div style={{ display: 'flex', gap: 6, alignItems: 'center', fontSize: 12 }}>
                <span style={{ color: 'var(--text-sub)' }}>Tagihan Bruto:</span>
                <strong style={{ color: 'var(--text-main)' }}>Rp {fmtMoney(bCalc.grandTotal)}</strong>
              </div>
              <span style={{ color: 'var(--border)' }}>|</span>
              <div style={{ display: 'flex', gap: 6, alignItems: 'center', fontSize: 12 }}>
                <span style={{ color: 'var(--text-sub)' }}>Deposit/Bayar:</span>
                <strong style={{ color: '#10b981' }}>Rp {fmtMoney(bCalc.depositAmount + (bCalc.amountPaid || 0))}</strong>
              </div>
              <span style={{ color: 'var(--border)' }}>|</span>
              <div style={{ display: 'flex', gap: 6, alignItems: 'center', fontSize: 12 }}>
                <span style={{ color: 'var(--text-sub)' }}>Sisa Tagihan:</span>
                <strong style={{ color: isPaid ? '#10b981' : '#ef4444' }}>Rp {fmtMoney(balance)}</strong>
              </div>
            </div>

            {/* Action Buttons */}
            <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
              <button
                type="button"
                className="erp-btn"
                onClick={onClose}
                style={{ height: 34, padding: '0 16px', fontSize: 12 }}
              >
                Tutup Preview
              </button>

              <button
                type="button"
                className="erp-btn erp-btn-primary"
                onClick={handlePrint}
                style={{ height: 34, padding: '0 20px', fontSize: 12, fontWeight: 700, gap: 8 }}
              >
                <Printer size={15} />
                <span>Cetak Dokumen (Print)</span>
              </button>
            </div>
          </div>
        </div>
      </div>
    </>
  );
}

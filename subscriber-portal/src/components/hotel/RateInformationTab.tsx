'use client';

import React, { useState, useMemo, useEffect } from 'react';
import {
  Search, Percent, DollarSign, Split, Layers, Calendar, Clock,
  Check, X, AlertTriangle, ArrowRight, ShieldCheck, ChevronRight,
  Info, Sparkles, Filter, Edit3, CheckSquare, Square
} from 'lucide-react';
import { priceStay, ratesPerNight, type NightRates, type TaxExempt } from '@/lib/stayRules';

export interface DailyRateItem {
  id: string;
  nightIndex: number;
  dateStr: string;        // YYYY-MM-DD
  displayDate: string;    // M/D/YYYY
  dayName: string;        // Tue, Wed, Thu, etc.
  roomNumber: string;
  rateTypeId: string;
  rateTypeName: string;
  baseRate: number;
  discount: number;
  taxableRate: number;
  luxuryTax: number;
  vatTax: number;
  serviceCharge: number;
  total: number;
  season: string;
  adults: number;
  children: number;
  infants?: number;
  isSplit?: boolean;
  splitDetails?: {
    guestName?: string;
    folioId?: string;
    amount?: number;
  }[];
  isChecked?: boolean;
}

export interface RateTypeItem {
  id: string;
  code?: string;
  name: string;
  duration?: number;
  plan_type?: string;
  base_rate?: number;
  description?: string;
}

export interface RateInformationTabProps {
  roomNumber: string;
  roomTypeName: string;
  checkInDate: string;
  checkInTime?: string;
  checkOutDate: string;
  checkOutTime?: string;
  nights: number;
  adults: number;
  numChildren: number;
  infants?: number;
  baseNightlyRate: number;
  rateTypeId: string;
  rateTypes: RateTypeItem[];
  taxExemptLuxury: boolean;
  taxExemptVat: boolean;
  taxExemptService: boolean;
  luxuryRatePercent?: number;
  vatRatePercent?: number;
  serviceRatePercent?: number;
  rateMode?: 'inclusive' | 'exclusive';
  readOnly?: boolean;
  sharedGuests?: any[];
  // Synchronization callbacks with wizard and other tabs
  /** Tarif khusus per tanggal, dipegang layar induk; malam lain memakai `baseNightlyRate` */
  nightRates: NightRates;
  onNightRatesChange?: (rates: NightRates) => void;
  /** Malam sebelum tanggal ini sudah ditagih dan tidak bisa diubah (tamu in-house) */
  lockedBefore?: string;
  /** Nama musim menurut tanggal malam */
  seasonOf?: Record<string, string>;
  onRateChange?: (newNightlyRate: number) => void;
  onRateTypeChange?: (newRateTypeId: string) => void;
  onTaxExemptChange?: (exempts: { luxury: boolean; vat: boolean; service: boolean }) => void;
  onPaxChange?: (adults: number, children: number, infants: number) => void;
  onBreakdownChange?: (dailyRates: DailyRateItem[]) => void;
  notify?: (msg: string, isSuccess?: boolean) => void;
}

// Helper to format date into M/D/YYYY
const formatDisplayDate = (dStr: string): string => {
  if (!dStr) return '';
  try {
    const parts = dStr.split('-');
    if (parts.length === 3) {
      const y = parseInt(parts[0], 10);
      const m = parseInt(parts[1], 10);
      const d = parseInt(parts[2], 10);
      return `${m}/${d}/${y}`;
    }
    const dt = new Date(dStr);
    return `${dt.getMonth() + 1}/${dt.getDate()}/${dt.getFullYear()}`;
  } catch {
    return dStr;
  }
};

// Helper to get short weekday name (Tue, Wed, Thu...)
const getShortDayName = (dStr: string): string => {
  if (!dStr) return '';
  try {
    const [y, m, d] = dStr.split('-').map(Number);
    const dt = new Date(y, m - 1, d);
    return dt.toLocaleDateString('en-US', { weekday: 'short' });
  } catch {
    return '';
  }
};

// Helper to add days to YYYY-MM-DD
const addDaysYmd = (dateStr: string, days: number): string => {
  if (!dateStr) return '';
  try {
    const [y, m, d] = dateStr.split('-').map(Number);
    const dt = new Date(y, m - 1, d);
    dt.setDate(dt.getDate() + days);
    const ny = dt.getFullYear();
    const nm = String(dt.getMonth() + 1).padStart(2, '0');
    const nd = String(dt.getDate()).padStart(2, '0');
    return `${ny}-${nm}-${nd}`;
  } catch {
    return dateStr;
  }
};

export default function RateInformationTab({
  roomNumber,
  roomTypeName,
  checkInDate,
  checkInTime = '14:00',
  checkOutDate,
  checkOutTime = '12:00',
  nights,
  adults,
  numChildren,
  infants = 0,
  baseNightlyRate,
  rateTypeId,
  rateTypes,
  taxExemptLuxury,
  taxExemptVat,
  taxExemptService,
  luxuryRatePercent = 0,
  vatRatePercent = 10,
  serviceRatePercent = 5,
  rateMode = 'exclusive',
  readOnly = false,
  sharedGuests = [],
  nightRates,
  onNightRatesChange,
  lockedBefore,
  seasonOf,
  onRateChange,
  onRateTypeChange,
  onTaxExemptChange,
  onPaxChange,
  onBreakdownChange,
  notify
}: RateInformationTabProps) {
  // Current active / selected rate plan name
  const currentRateTypeName = useMemo(() => {
    const found = rateTypes.find(r => r.id === rateTypeId);
    return found?.name || 'American Plan';
  }, [rateTypes, rateTypeId]);

  // Pajak satu malam dengan rumus yang sama seperti ringkasan tagihan dan server
  const exempt: TaxExempt = { service: taxExemptService, vat: taxExemptVat, luxury: taxExemptLuxury };
  const nightTotals = (rate: number, without: TaxExempt) => {
    const price = priceStay({
      rate,
      nights: 1,
      rates: { service: serviceRatePercent, vat: vatRatePercent, luxury: luxuryRatePercent },
      inclusive: rateMode === 'inclusive',
      exempt: without
    });
    return { lux: price.luxury, vat: price.vat, srv: price.service, tot: price.grandTotal };
  };

  // Harga tiap malam dipegang layar induk (`nightRates`); di sini hanya keterangan tambahan per tanggal
  const [rowExtras, setRowExtras] = useState<Record<string, Partial<DailyRateItem>>>({});

  const dailyRates = useMemo<DailyRateItem[]>(() => {
    return ratesPerNight(checkInDate, nights, Math.max(0, baseNightlyRate), nightRates).map(({ date, rate }, i) => {
      const extra = rowExtras[date] || {};
      const discount = extra.discount ?? 0;
      const { lux, vat, srv, tot } = nightTotals(rate, exempt);
      return {
        rateTypeId: rateTypeId || 'rt-ap',
        rateTypeName: currentRateTypeName,
        season: seasonOf?.[date] || '-',
        adults: adults || 1,
        children: numChildren || 0,
        isChecked: false,
        ...extra,
        id: `night-${i}-${date}`,
        nightIndex: i,
        dateStr: date,
        displayDate: formatDisplayDate(date),
        dayName: getShortDayName(date),
        roomNumber: roomNumber || '101',
        baseRate: rate + discount,
        discount,
        taxableRate: rate,
        luxuryTax: lux,
        vatTax: vat,
        serviceCharge: srv,
        total: tot
      };
    });
  // eslint-disable-next-line react-hooks/exhaustive-deps -- nightTotals hanya bergantung pada pajak dan mode tarif di bawah
  }, [
    checkInDate, nights, baseNightlyRate, nightRates, rowExtras, seasonOf, roomNumber, rateTypeId, currentRateTypeName, adults, numChildren,
    taxExemptLuxury, taxExemptVat, taxExemptService, luxuryRatePercent, vatRatePercent, serviceRatePercent, rateMode
  ]);

  // Malam sebelum tanggal bisnis sudah ditagih, jadi harganya tidak bisa diubah lagi
  const isLocked = (row?: DailyRateItem) => Boolean(row && lockedBefore && row.dateStr < lockedBefore);

  /** Terapkan perubahan baris; harga yang berubah diteruskan ke layar induk */
  const setDailyRates = (update: (rows: DailyRateItem[]) => DailyRateItem[]) => {
    const next = update(dailyRates).map((row, i) =>
      isLocked(row)
        ? { ...row, baseRate: dailyRates[i].baseRate, discount: dailyRates[i].discount, taxableRate: dailyRates[i].taxableRate, season: dailyRates[i].season }
        : row
    );
    setRowExtras(prev => ({
      ...prev,
      ...Object.fromEntries(next.map(({ dateStr, rateTypeId: planId, rateTypeName, discount, season, adults: ad, children: ch, isChecked, isSplit, splitDetails }) => [
        dateStr,
        { rateTypeId: planId, rateTypeName, discount, season, adults: ad, children: ch, isChecked, isSplit, splitDetails }
      ]))
    }));
    const changed = next.filter((row, i) => row.taxableRate !== dailyRates[i].taxableRate);
    if (changed.length > 0) {
      onNightRatesChange?.({ ...nightRates, ...Object.fromEntries(changed.map(row => [row.dateStr, row.taxableRate])) });
    }
  };

  // Notify parent of daily rates breakdown changes — use ref to avoid
  // infinite re-render when parent passes an inline arrow as onBreakdownChange
  const onBreakdownChangeRef = React.useRef(onBreakdownChange);
  React.useEffect(() => { onBreakdownChangeRef.current = onBreakdownChange; });
  useEffect(() => {
    onBreakdownChangeRef.current?.(dailyRates);
   
  }, [dailyRates]);

  // Selected row index (for inspecting / single row edit)
  const [selectedRowIndex, setSelectedRowIndex] = useState<number>(0);

  // Form Controls in Top Panel
  const [formRateType, setFormRateType] = useState<string>(rateTypeId || 'American Plan');
  const [formApplyNewTariff, setFormApplyNewTariff] = useState<boolean>(true);
  const [formRate, setFormRate] = useState<number>(baseNightlyRate || 0);
  const [formDiscount, setFormDiscount] = useState<number>(0);
  const [formTaxExemptLuxury, setFormTaxExemptLuxury] = useState<boolean>(taxExemptLuxury);
  const [formTaxExemptVat, setFormTaxExemptVat] = useState<boolean>(taxExemptVat);
  const [formTaxExemptService, setFormTaxExemptService] = useState<boolean>(taxExemptService);
  const [formAdults, setFormAdults] = useState<number>(adults || 1);
  const [formChildren, setFormChildren] = useState<number>(numChildren || 0);
  const [formInfants, setFormInfants] = useState<number>(infants || 0);
  const [formChangeOnlyPax, setFormChangeOnlyPax] = useState<boolean>(false);
  const [formApplyScope, setFormApplyScope] = useState<'selected' | 'checked' | 'full'>('selected');
  const [showCloseFolioRent, setShowCloseFolioRent] = useState<boolean>(false);

  // Synchronize top panel form when a row in the table is clicked
  const selectedRow = dailyRates[selectedRowIndex];
  const selectedKey = selectedRow &&
    [selectedRow.dateStr, selectedRow.baseRate, selectedRow.discount, selectedRow.rateTypeName, selectedRow.adults, selectedRow.children].join('|');
  useEffect(() => {
    if (selectedRow) {
      setFormRate(selectedRow.baseRate);
      setFormDiscount(selectedRow.discount);
      setFormRateType(selectedRow.rateTypeName);
      setFormAdults(selectedRow.adults);
      setFormChildren(selectedRow.children);
    }
  // eslint-disable-next-line react-hooks/exhaustive-deps -- mencentang baris lain tidak boleh menghapus isian yang belum diterapkan
  }, [selectedKey]);

  // Calculated fields for Top Panel Form
  const formExempt: TaxExempt = { service: formTaxExemptService, vat: formTaxExemptVat, luxury: formTaxExemptLuxury };
  const formTaxableRate = Math.max(0, formRate - formDiscount);
  const {
    lux: formLuxuryTaxAmount, vat: formVatTaxAmount, srv: formServiceTaxAmount, tot: formNetRate
  } = nightTotals(formTaxableRate, formExempt);

  // Handle manual Net Rate change
  const handleNetRateChange = (newNetVal: number) => {
    const multiplier = rateMode === 'inclusive' ? 1 :
      (1 + (formTaxExemptService ? 0 : serviceRatePercent / 100) + (formTaxExemptLuxury ? 0 : luxuryRatePercent / 100)) *
      (1 + (formTaxExemptVat ? 0 : vatRatePercent / 100));
    const derivedTaxable = Math.round((newNetVal / multiplier) * 100) / 100;
    const derivedBaseRate = derivedTaxable + formDiscount;
    setFormRate(derivedBaseRate);
  };

  // Toggle checkbox for a specific row
  const toggleRowCheck = (idx: number) => {
    setDailyRates(prev => prev.map((item, i) => i === idx ? { ...item, isChecked: !item.isChecked } : item));
  };

  // Master Toggle Check All
  const areAllChecked = useMemo(() => {
    return dailyRates.length > 0 && dailyRates.every(r => r.isChecked || Boolean(lockedBefore && r.dateStr < lockedBefore));
  }, [dailyRates, lockedBefore]);

  const toggleCheckAll = () => {
    const target = !areAllChecked;
    setDailyRates(prev => prev.map(item => ({ ...item, isChecked: target && !isLocked(item) })));
  };

  // Execute [Apply Changes] based on chosen scope (selected / checked / full stay)
  const handleApplyChanges = () => {
    if (readOnly) return;
    const targets = dailyRates.filter((row, i) =>
      formApplyScope === 'full' || (formApplyScope === 'checked' ? row.isChecked : i === selectedRowIndex)
    );
    if (targets.length === 0) {
      if (notify) notify('Centang dulu malam yang akan diubah.', false);
      return;
    }
    if (!formChangeOnlyPax && targets.every(isLocked)) {
      if (notify) notify('Malam ini sudah ditagih, tarifnya tidak bisa diubah lagi.', false);
      return;
    }

    setDailyRates(prev => {
      return prev.map((item, idx) => {
        let shouldApply = false;
        if (formApplyScope === 'selected' && idx === selectedRowIndex) shouldApply = true;
        if (formApplyScope === 'checked' && item.isChecked) shouldApply = true;
        if (formApplyScope === 'full') shouldApply = true;

        if (!shouldApply) return item;

        // If "Change only pax info" is checked, only update adult/child
        if (formChangeOnlyPax) {
          return {
            ...item,
            adults: formAdults,
            children: formChildren
          };
        }

        const newBaseRate = formRate;
        const newDiscount = formDiscount;
        const newTaxable = Math.max(0, newBaseRate - newDiscount);
        const { lux, vat, srv, tot } = nightTotals(newTaxable, formExempt);

        return {
          ...item,
          rateTypeName: formRateType,
          baseRate: newBaseRate,
          discount: newDiscount,
          taxableRate: newTaxable,
          luxuryTax: lux,
          vatTax: vat,
          serviceCharge: srv,
          total: tot,
          adults: formAdults,
          children: formChildren
        };
      });
    });

    // Berlaku untuk seluruh masa inap: jadikan tarif dasar, tarif khusus per malam dihapus
    if (formApplyScope === 'full' && !formChangeOnlyPax) {
      onNightRatesChange?.(Object.fromEntries(dailyRates.filter(isLocked).map(row => [row.dateStr, row.taxableRate])));
      onRateChange?.(formTaxableRate);
    }
    if (onTaxExemptChange) {
      onTaxExemptChange({
        luxury: formTaxExemptLuxury,
        vat: formTaxExemptVat,
        service: formTaxExemptService
      });
    }
    if (onPaxChange) onPaxChange(formAdults, formChildren, formInfants);

    const scopeDesc = formApplyScope === 'selected' ? 'malam terpilih' : (formApplyScope === 'checked' ? 'malam tercentang' : 'seluruh masa menginap');
    if (notify) notify(`Perubahan tarif berhasil diterapkan ke ${scopeDesc}.`);
  };

  // ──────────────────────────────────────────────────────────────
  // MODALS STATE
  // ──────────────────────────────────────────────────────────────
  // 1. Group Discount Modal (Exact match to user screenshot 2)
  const [isDiscountModalOpen, setIsDiscountModalOpen] = useState<boolean>(false);
  const [discountPlan, setDiscountPlan] = useState<string>('% of all Nights');
  const [discountValue, setDiscountValue] = useState<number>(25.0);
  const [discountRemark, setDiscountRemark] = useState<string>('');

  // 2. Search Rate Plan Modal (Icon beside Rate Type)
  const [isRatePlanSearchOpen, setIsRatePlanSearchOpen] = useState<boolean>(false);
  const [ratePlanSearchQuery, setRatePlanSearchQuery] = useState<string>('');

  // 3. Split Bulk Rent & Merge Bulk Rent Modals
  const [isSplitBulkOpen, setIsSplitBulkOpen] = useState<boolean>(false);
  const [splitBulkProportion, setSplitBulkProportion] = useState<'equal' | 'custom'>('equal');
  const [splitBulkCount, setSplitBulkCount] = useState<number>(2);

  const [isMergeBulkOpen, setIsMergeBulkOpen] = useState<boolean>(false);

  // 4. Early Check In / Late Check Out Modal (Exact match to manual & Screenshot)
  const [isEarlyCheckInOpen, setIsEarlyCheckInOpen] = useState<boolean>(false);
  const [earlyType, setEarlyType] = useState<'early_check_in' | 'late_check_out'>('early_check_in');
  const [tariffOption, setTariffOption] = useState<'none' | 'half' | 'full' | 'manual'>('none');
  const [manualTariffValue, setManualTariffValue] = useState<number>(0);

  // 5. Nightly Split Folio Modal ('S' button on each row)
  const [isSplitRowModalOpen, setIsSplitRowModalOpen] = useState<boolean>(false);
  const [splitTargetRowIndex, setSplitTargetRowIndex] = useState<number>(0);
  const [splitRowMode, setSplitRowMode] = useState<'equal' | 'manual'>('equal');
  const [splitShareCount, setSplitShareCount] = useState<number>(2);

  // Execute Group Discount
  const handleApplyGroupDiscount = () => {
    if (readOnly) return;
    const val = Number(discountValue) || 0;

    setDailyRates(prev => {
      const checkedRows = prev.filter(r => r.isChecked);
      const targetAll = checkedRows.length === 0; // If none checked, apply to all nights

      return prev.map(item => {
        if (!targetAll && !item.isChecked) return item;

        let nightDiscount = 0;
        if (discountPlan === '% of all Nights' || discountPlan.includes('%')) {
          nightDiscount = Math.round(item.baseRate * (val / 100) * 100) / 100;
        } else if (discountPlan === 'Flat Amount') {
          const count = targetAll ? prev.length : checkedRows.length;
          nightDiscount = Math.round((val / count) * 100) / 100;
        } else if (discountPlan === 'Per Night Amount') {
          nightDiscount = val;
        }

        const newTaxable = Math.max(0, item.baseRate - nightDiscount);
        const { lux, vat, srv, tot } = nightTotals(newTaxable, formExempt);

        return {
          ...item,
          discount: nightDiscount,
          taxableRate: newTaxable,
          luxuryTax: lux,
          vatTax: vat,
          serviceCharge: srv,
          total: tot
        };
      });
    });

    // Also update top form discount to reflect current selected row
    setFormDiscount(Number(discountValue) || 0);

    setIsDiscountModalOpen(false);
    if (notify) notify(`Diskon grup (${discountPlan}: ${val}) berhasil diterapkan.`);
  };

  // Execute Early Check-In / Late Check-Out Addition (Procedure Step 5 & 6)
  const handleApplyEarlyLate = () => {
    if (isLocked(earlyType === 'early_check_in' ? dailyRates[0] : dailyRates[dailyRates.length - 1])) {
      if (notify) notify('Malam ini sudah ditagih, tarifnya tidak bisa diubah lagi.', false);
      return;
    }
    let fee = 0;
    const firstDayRate = dailyRates[0]?.baseRate || formRate;

    if (tariffOption === 'none') {
      fee = 0;
      setIsEarlyCheckInOpen(false);
      return;
    } else if (tariffOption === 'half') {
      fee = Math.round((firstDayRate * 0.5) * 100) / 100;
    } else if (tariffOption === 'full') {
      fee = Math.round(firstDayRate * 100) / 100;
    } else if (tariffOption === 'manual') {
      fee = Number(manualTariffValue) || 0;
    }

    // Add extra fee to first night (early check in) or last night (late check out)
    setDailyRates(prev => {
      const idx = earlyType === 'early_check_in' ? 0 : Math.max(0, prev.length - 1);
      return prev.map((item, i) => {
        if (i !== idx) return item;
        const newRate = item.baseRate + fee;
        const taxable = Math.max(0, newRate - item.discount);
        const { lux, vat, srv, tot } = nightTotals(taxable, formExempt);
        return {
          ...item,
          baseRate: newRate,
          taxableRate: taxable,
          luxuryTax: lux,
          vatTax: vat,
          serviceCharge: srv,
          total: tot,
          season: earlyType === 'early_check_in' ? 'Early CI' : 'Late CO'
        };
      });
    });

    setIsEarlyCheckInOpen(false);
    if (notify) {
      const label = earlyType === 'early_check_in' ? 'Early Check-In' : 'Late Check-Out';
      notify(`Penerapan tarif ${label} (${tariffOption}): +Rp ${fee.toLocaleString('id-ID')} berhasil diaplikasikan.`);
    }
  };

  // Execute Split Folio for a specific night
  const handleSaveNightSplit = () => {
    setDailyRates(prev => {
      return prev.map((item, idx) => {
        if (idx !== splitTargetRowIndex) return item;
        const portion = Math.round((item.total / splitShareCount) * 100) / 100;
        const details = [];
        for (let s = 1; s <= splitShareCount; s++) {
          details.push({
            guestName: s === 1 ? 'Main Guest' : (sharedGuests[s - 2]?.full_name || `Shared Guest ${s}`),
            folioId: `FOL-00${s}`,
            amount: portion
          });
        }
        return {
          ...item,
          isSplit: true,
          splitDetails: details
        };
      });
    });
    setIsSplitRowModalOpen(false);
    if (notify) notify(`Kamar malam ke-${splitTargetRowIndex + 1} berhasil di-split menjadi ${splitShareCount} bagian folio.`);
  };

  // Master rate plans for Search Window
  const standardRatePlans: RateTypeItem[] = useMemo(() => {
    if (rateTypes && rateTypes.length > 0) return rateTypes;
    return [
      { id: 'rt-ap', code: 'AP', name: 'American Plan', plan_type: 'Full Board (B+L+D)', base_rate: 0, description: 'Termasuk makan pagi, siang, dan malam' },
      { id: 'rt-map', code: 'MAP', name: 'Modified American Plan', plan_type: 'Half Board (B+D)', base_rate: 280, description: 'Termasuk sarapan dan makan malam' },
      { id: 'rt-cp', code: 'CP', name: 'Continental Plan', plan_type: 'Bed & Breakfast', base_rate: 240, description: 'Termasuk sarapan pagi ala kontinental' },
      { id: 'rt-ep', code: 'EP', name: 'European Plan', plan_type: 'Room Only', base_rate: 200, description: 'Hanya kamar tanpa makan (Kamar Standar)' },
      { id: 'rt-corp', code: 'CORP', name: 'Corporate Business Plan', plan_type: 'Business Deluxe', base_rate: 300, description: 'Tarif rekanan perusahaan & fasilitas laundry' },
      { id: 'rt-promo', code: 'PROMO', name: 'Weekend Staycation Promo', plan_type: 'Promo Weekend', base_rate: 260, description: 'Tarif promosi akhir pekan inklusif minibar' }
    ];
  }, [rateTypes]);

  const filteredRatePlans = useMemo(() => {
    if (!ratePlanSearchQuery.trim()) return standardRatePlans;
    const q = ratePlanSearchQuery.toLowerCase();
    return standardRatePlans.filter(p =>
      p.name.toLowerCase().includes(q) ||
      (p.code && p.code.toLowerCase().includes(q)) ||
      (p.plan_type && p.plan_type.toLowerCase().includes(q))
    );
  }, [standardRatePlans, ratePlanSearchQuery]);

  return (
    <div
      style={{
        display: 'flex',
        flexDirection: 'column',
        height: '100%',
        width: '100%',
        overflow: 'hidden',
        boxSizing: 'border-box',
        gap: 6
      }}
    >
      {/* ────────────────────────────────────────────────────────────── */}
      {/* PANEL ATAS: RATE INFORMATION FORM CARD                        */}
      {/* ────────────────────────────────────────────────────────────── */}
      <div
        className="erp-card"
        style={{
          padding: 0,
          borderRadius: 3,
          border: '1px solid var(--border)',
          display: 'flex',
          flexDirection: 'column',
          flexShrink: 0,
          background: 'var(--surface)'
        }}
      >
        {/* Header Bar */}
        <div
          style={{
            padding: '4px 10px',
            background: 'var(--surface-hover)',
            borderBottom: '1px solid var(--border)',
            display: 'flex',
            justifyContent: 'space-between',
            alignItems: 'center'
          }}
        >
          <span style={{ fontSize: 11.5, fontWeight: 700, color: 'var(--text-main)' }}>
            Rate Information
          </span>
          <label style={{ display: 'flex', alignItems: 'center', gap: 6, fontSize: 11, color: 'var(--text-sub)', cursor: 'pointer' }}>
            <span>Show Close Folio Rent</span>
            <input
              type="checkbox"
              checked={showCloseFolioRent}
              onChange={e => setShowCloseFolioRent(e.target.checked)}
              style={{ cursor: 'pointer' }}
            />
          </label>
        </div>

        {/* Form Controls Grid matching Reference Image */}
        <div
          style={{
            padding: '8px 10px',
            display: 'grid',
            gridTemplateColumns: '1.25fr 1.15fr 1.35fr 0.85fr 1fr',
            gap: 10,
            alignItems: 'start'
          }}
        >
          {/* GROUP 1: DATE & RATE TYPE */}
          <div style={{ display: 'flex', flexDirection: 'column', gap: 6 }}>
            {/* Date (Reference Only) */}
            <div style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
              <label style={{ fontSize: 11, fontWeight: 500, minWidth: 62, color: 'var(--text-main)' }}>
                Date
              </label>
              <input
                type="text"
                readOnly
                className="erp-input"
                value={formatDisplayDate(selectedRow?.dateStr || checkInDate)}
                title="Malam yang dipilih di tabel"
                style={{
                  height: 23,
                  fontSize: 11,
                  flex: 1,
                  background: 'var(--surface-hover)',
                  color: 'var(--text-main)',
                  borderRadius: 2
                }}
              />
            </div>

            {/* Rate Type with Search Icon */}
            <div style={{ display: 'flex', alignItems: 'center', gap: 4 }}>
              <label style={{ fontSize: 11, fontWeight: 500, minWidth: 62, color: 'var(--text-main)' }}>
                Rate Type
              </label>
              <div style={{ display: 'flex', alignItems: 'center', gap: 2, flex: 1 }}>
                <select
                  className="erp-select"
                  value={formRateType}
                  onChange={e => {
                    const selName = e.target.value;
                    setFormRateType(selName);
                    const matched = standardRatePlans.find(p => p.name === selName);
                    if (matched) {
                      if (onRateTypeChange) onRateTypeChange(matched.id);
                      if (matched.base_rate && formApplyNewTariff) {
                        setFormRate(matched.base_rate);
                      }
                    }
                  }}
                  disabled={readOnly}
                  style={{ height: 23, fontSize: 10.5, flex: 1, borderRadius: 2 }}
                >
                  {standardRatePlans.map(p => (
                    <option key={p.id} value={p.name}>
                      {p.name}
                    </option>
                  ))}
                </select>
                <button
                  type="button"
                  onClick={() => setIsRatePlanSearchOpen(true)}
                  title="Cari Master Rencana Tarif (Search Rate Plan)"
                  style={{
                    height: 23,
                    width: 24,
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'center',
                    background: 'var(--surface-hover)',
                    border: '1px solid var(--border)',
                    borderRadius: 2,
                    cursor: 'pointer',
                    color: 'var(--brand)'
                  }}
                >
                  <Search size={12} />
                </button>
              </div>
            </div>

            {/* Apply new Rate Type Tariff */}
            <label style={{ display: 'flex', alignItems: 'center', gap: 6, fontSize: 10.5, color: 'var(--text-sub)', cursor: 'pointer' }}>
              <span>Apply new Rate Type Tariff</span>
              <input
                type="checkbox"
                checked={formApplyNewTariff}
                onChange={e => setFormApplyNewTariff(e.target.checked)}
                disabled={readOnly}
                style={{ cursor: 'pointer' }}
              />
            </label>
          </div>

          {/* GROUP 2: RATE, DISCOUNT & TAXABLE RATE */}
          <div style={{ display: 'flex', flexDirection: 'column', gap: 6 }}>
            {/* Rate */}
            <div style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
              <label style={{ fontSize: 11, fontWeight: 500, minWidth: 68, color: 'var(--text-main)' }}>
                Rate
              </label>
              <div style={{ display: 'flex', alignItems: 'center', gap: 3, flex: 1 }}>
                <span style={{ fontSize: 11, fontWeight: 700, color: 'var(--brand)' }}>Rp</span>
                <input
                  type="number"
                  step="any"
                  className="erp-input"
                  value={formRate}
                  onChange={e => setFormRate(parseFloat(e.target.value) || 0)}
                  disabled={readOnly}
                  style={{ height: 23, fontSize: 11, flex: 1, borderRadius: 2, textAlign: 'right' }}
                />
              </div>
            </div>

            {/* Discount */}
            <div style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
              <label style={{ fontSize: 11, fontWeight: 500, minWidth: 68, color: 'var(--text-main)' }}>
                Discount
              </label>
              <input
                type="number"
                step="any"
                className="erp-input"
                value={formDiscount.toFixed(4)}
                onChange={e => setFormDiscount(parseFloat(e.target.value) || 0)}
                disabled={readOnly}
                style={{ height: 23, fontSize: 11, flex: 1, borderRadius: 2, textAlign: 'right' }}
              />
            </div>

            {/* Taxable Rate */}
            <div style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
              <label style={{ fontSize: 11, fontWeight: 500, minWidth: 68, color: 'var(--text-sub)' }}>
                Taxable Rate
              </label>
              <input
                type="text"
                readOnly
                className="erp-input"
                value={formTaxableRate.toFixed(4)}
                style={{
                  height: 23,
                  fontSize: 11,
                  flex: 1,
                  background: 'var(--surface-hover)',
                  color: 'var(--text-main)',
                  borderRadius: 2,
                  textAlign: 'right'
                }}
              />
            </div>
          </div>

          {/* GROUP 3: TAX EXEMPT FIELDSET & NET RATE */}
          <div style={{ display: 'flex', flexDirection: 'column', gap: 4 }}>
            <fieldset
              style={{
                border: '1px solid var(--border)',
                borderRadius: 3,
                padding: '3px 8px 5px',
                margin: 0
              }}
            >
              <legend style={{ fontSize: 10, fontWeight: 700, color: 'var(--text-sub)', padding: '0 4px' }}>
                Tax Exempt
              </legend>

              <div style={{ display: 'flex', flexDirection: 'column', gap: 3 }}>
                {/* Luxury Tax */}
                <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 4 }}>
                  <label style={{ display: 'flex', alignItems: 'center', gap: 4, fontSize: 10, cursor: 'pointer', minWidth: 78 }}>
                    <input
                      type="checkbox"
                      checked={formTaxExemptLuxury}
                      onChange={e => setFormTaxExemptLuxury(e.target.checked)}
                      disabled={readOnly}
                      style={{ cursor: 'pointer', margin: 0 }}
                    />
                    <span>Luxury Tax</span>
                  </label>
                  <input
                    type="text"
                    readOnly
                    className="erp-input"
                    value={formLuxuryTaxAmount.toFixed(4)}
                    style={{ height: 19, fontSize: 10, width: 72, textAlign: 'right', background: 'var(--surface-hover)' }}
                  />
                </div>

                {/* VAT */}
                <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 4 }}>
                  <label style={{ display: 'flex', alignItems: 'center', gap: 4, fontSize: 10, cursor: 'pointer', minWidth: 78 }}>
                    <input
                      type="checkbox"
                      checked={formTaxExemptVat}
                      onChange={e => setFormTaxExemptVat(e.target.checked)}
                      disabled={readOnly}
                      style={{ cursor: 'pointer', margin: 0 }}
                    />
                    <span>VAT</span>
                  </label>
                  <input
                    type="text"
                    readOnly
                    className="erp-input"
                    value={formVatTaxAmount.toFixed(4)}
                    style={{ height: 19, fontSize: 10, width: 72, textAlign: 'right', background: 'var(--surface-hover)' }}
                  />
                </div>

                {/* Service */}
                <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 4 }}>
                  <label style={{ display: 'flex', alignItems: 'center', gap: 4, fontSize: 10, cursor: 'pointer', minWidth: 78 }}>
                    <input
                      type="checkbox"
                      checked={formTaxExemptService}
                      onChange={e => setFormTaxExemptService(e.target.checked)}
                      disabled={readOnly}
                      style={{ cursor: 'pointer', margin: 0 }}
                    />
                    <span>Service</span>
                  </label>
                  <input
                    type="text"
                    readOnly
                    className="erp-input"
                    value={formServiceTaxAmount.toFixed(4)}
                    style={{ height: 19, fontSize: 10, width: 72, textAlign: 'right', background: 'var(--surface-hover)' }}
                  />
                </div>
              </div>
            </fieldset>

            {/* Net Rate (editable & reactive) */}
            <div style={{ display: 'flex', alignItems: 'center', gap: 4, marginTop: 2 }}>
              <label style={{ fontSize: 10.5, fontWeight: 600, color: 'var(--text-main)', minWidth: 52 }}>
                Net Rate
              </label>
              <div style={{ display: 'flex', alignItems: 'center', gap: 3, flex: 1 }}>
                <span style={{ fontSize: 11, fontWeight: 700, color: 'var(--brand)' }}>Rp</span>
                <input
                  type="number"
                  step="any"
                  className="erp-input"
                  value={formNetRate.toFixed(2)}
                  onChange={e => handleNetRateChange(parseFloat(e.target.value) || 0)}
                  disabled={readOnly}
                  style={{ height: 21, fontSize: 11, flex: 1, textAlign: 'right', fontWeight: 700, color: 'var(--brand)' }}
                />
              </div>
            </div>
          </div>

          {/* GROUP 4: PAX INFORMATION */}
          <div style={{ display: 'flex', flexDirection: 'column', gap: 6 }}>
            {/* Adult */}
            <div style={{ display: 'flex', alignItems: 'center', gap: 4 }}>
              <label style={{ fontSize: 11, fontWeight: 500, minWidth: 38, color: 'var(--text-main)' }}>
                Adult
              </label>
              <input
                type="number"
                min={1}
                max={10}
                className="erp-input"
                value={formAdults}
                onChange={e => setFormAdults(Math.max(1, parseInt(e.target.value || '1', 10)))}
                disabled={readOnly}
                style={{ height: 23, fontSize: 11, width: 50, textAlign: 'center', borderRadius: 2 }}
              />
            </div>

            {/* Child */}
            <div style={{ display: 'flex', alignItems: 'center', gap: 4 }}>
              <label style={{ fontSize: 11, fontWeight: 500, minWidth: 38, color: 'var(--text-main)' }}>
                Child
              </label>
              <input
                type="number"
                min={0}
                max={10}
                className="erp-input"
                value={formChildren}
                onChange={e => setFormChildren(Math.max(0, parseInt(e.target.value || '0', 10)))}
                disabled={readOnly}
                style={{ height: 23, fontSize: 11, width: 50, textAlign: 'center', borderRadius: 2 }}
              />
            </div>

            {/* Baby */}
            <div style={{ display: 'flex', alignItems: 'center', gap: 4 }}>
              <label style={{ fontSize: 11, fontWeight: 500, minWidth: 38, color: 'var(--text-main)' }}>
                Baby
              </label>
              <input
                type="number"
                min={0}
                max={5}
                className="erp-input"
                value={formInfants}
                onChange={e => setFormInfants(Math.max(0, parseInt(e.target.value || '0', 10)))}
                disabled={readOnly}
                style={{ height: 23, fontSize: 11, width: 50, textAlign: 'center', borderRadius: 2 }}
              />
            </div>

            {/* Change only pax info */}
            <label style={{ display: 'flex', alignItems: 'center', gap: 4, fontSize: 9.5, color: 'var(--text-sub)', cursor: 'pointer' }}>
              <input
                type="checkbox"
                checked={formChangeOnlyPax}
                onChange={e => setFormChangeOnlyPax(e.target.checked)}
                disabled={readOnly}
                style={{ cursor: 'pointer', margin: 0 }}
              />
              <span>Change only pax info.</span>
            </label>
          </div>

          {/* GROUP 5: APPLY SCOPE RADIO BUTTONS */}
          <div style={{ display: 'flex', flexDirection: 'column', gap: 5, paddingLeft: 4, borderLeft: '1px solid var(--border)' }}>
            <label style={{ display: 'flex', alignItems: 'center', gap: 6, fontSize: 10.5, cursor: 'pointer', color: 'var(--text-main)' }}>
              <input
                type="radio"
                name="applyScope"
                checked={formApplyScope === 'selected'}
                onChange={() => setFormApplyScope('selected')}
                style={{ cursor: 'pointer' }}
              />
              <span>Apply to selected</span>
            </label>

            <label style={{ display: 'flex', alignItems: 'center', gap: 6, fontSize: 10.5, cursor: 'pointer', color: 'var(--text-main)' }}>
              <input
                type="radio"
                name="applyScope"
                checked={formApplyScope === 'checked'}
                onChange={() => setFormApplyScope('checked')}
                style={{ cursor: 'pointer' }}
              />
              <span>Apply to checked</span>
            </label>

            <label style={{ display: 'flex', alignItems: 'center', gap: 6, fontSize: 10.5, cursor: 'pointer', color: 'var(--text-main)' }}>
              <input
                type="radio"
                name="applyScope"
                checked={formApplyScope === 'full'}
                onChange={() => setFormApplyScope('full')}
                style={{ cursor: 'pointer' }}
              />
              <span>Apply to full stay</span>
            </label>
          </div>
        </div>

        {/* ACTION BUTTONS BAR */}
        <div
          style={{
            padding: '4px 10px 6px',
            borderTop: '1px solid var(--border)',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'flex-end',
            gap: 6,
            background: 'var(--surface-hover)'
          }}
        >
          <button
            type="button"
            className="erp-btn"
            onClick={() => setIsSplitBulkOpen(true)}
            title="Bagi rata tarif kamar untuk seluruh atau hari terpilih ke beberapa folio"
            style={{ height: 25, fontSize: 10.5, padding: '0 10px' }}
          >
            Split Bulk Rent
          </button>

          <button
            type="button"
            className="erp-btn"
            onClick={() => setIsMergeBulkOpen(true)}
            title="Gabungkan kembali tarif kamar yang terpisah menjadi satu folio utama"
            style={{ height: 25, fontSize: 10.5, padding: '0 10px' }}
          >
            Merge Bulk Rent
          </button>

          <button
            type="button"
            className="erp-btn"
            onClick={() => setIsEarlyCheckInOpen(true)}
            title="Hitung penyesuaian biaya kedatangan awal (Early Check-In) atau checkout terlambat (Late Check-Out)"
            style={{ height: 25, fontSize: 10.5, padding: '0 10px' }}
          >
            Early Check In
          </button>

          <button
            type="button"
            className="erp-btn"
            onClick={() => setIsDiscountModalOpen(true)}
            title="Buka dialog Group Discount untuk memberikan diskon persentase atau nominal"
            style={{ height: 25, fontSize: 10.5, padding: '0 12px' }}
          >
            Apply Discount
          </button>

          <button
            type="button"
            className="erp-btn erp-btn-primary"
            onClick={handleApplyChanges}
            disabled={readOnly}
            title="Terapkan perubahan tarif ke baris yang dipilih/tercentang"
            style={{ height: 25, fontSize: 10.5, padding: '0 14px', fontWeight: 600 }}
          >
            Apply Changes
          </button>
        </div>
      </div>

      {/* ────────────────────────────────────────────────────────────── */}
      {/* PANEL BAWAH: NIGHTLY RATES BREAKDOWN TABLE                    */}
      {/* ────────────────────────────────────────────────────────────── */}
      <div
        className="erp-card"
        style={{
          flex: 1,
          minHeight: 0,
          padding: 0,
          borderRadius: 3,
          border: '1px solid var(--border)',
          display: 'flex',
          flexDirection: 'column',
          overflow: 'hidden',
          background: 'var(--surface)'
        }}
      >
        <div style={{ flex: 1, overflowY: 'auto' }}>
          <table
            className="erp-table"
            style={{
              width: '100%',
              borderCollapse: 'collapse',
              fontSize: 10.5,
              textAlign: 'left'
            }}
          >
            <thead
              style={{
                position: 'sticky',
                top: 0,
                background: 'var(--surface-hover)',
                zIndex: 1,
                borderBottom: '1px solid var(--border)'
              }}
            >
              <tr style={{ height: 26 }}>
                <th style={{ width: 28, textAlign: 'center', padding: '2px 4px' }}>
                  <input
                    type="checkbox"
                    checked={areAllChecked}
                    onChange={toggleCheckAll}
                    title="Pilih / Centang Semua Malam"
                    style={{ cursor: 'pointer', margin: 0 }}
                  />
                </th>
                <th style={{ padding: '2px 6px', fontWeight: 600 }}>Date</th>
                <th style={{ padding: '2px 6px', fontWeight: 600 }}>Day</th>
                <th style={{ padding: '2px 6px', fontWeight: 600 }}>Room</th>
                <th style={{ padding: '2px 6px', fontWeight: 600 }}>Rate Type</th>
                <th style={{ padding: '2px 6px', fontWeight: 600, textAlign: 'right' }}>Rate</th>
                <th style={{ padding: '2px 6px', fontWeight: 600, textAlign: 'right' }}>Dis.</th>
                <th style={{ padding: '2px 6px', fontWeight: 600, textAlign: 'right' }}>Luxu...</th>
                <th style={{ padding: '2px 6px', fontWeight: 600, textAlign: 'right' }}>VAT</th>
                <th style={{ padding: '2px 6px', fontWeight: 600, textAlign: 'right' }}>Servi...</th>
                <th style={{ padding: '2px 6px', fontWeight: 600, textAlign: 'right' }}>Total</th>
                <th style={{ padding: '2px 6px', fontWeight: 600 }}>Season</th>
                <th style={{ padding: '2px 4px', fontWeight: 600, textAlign: 'center' }}>Adult</th>
                <th style={{ padding: '2px 4px', fontWeight: 600, textAlign: 'center' }}>Child</th>
                <th style={{ width: 28, textAlign: 'center', padding: '2px 4px', fontWeight: 600 }}>Split</th>
              </tr>
            </thead>
            <tbody>
              {dailyRates.map((row, idx) => {
                const isSelected = selectedRowIndex === idx;
                return (
                  <tr
                    key={row.id}
                    onClick={() => setSelectedRowIndex(idx)}
                    style={{
                      height: 24,
                      cursor: 'pointer',
                      borderBottom: '1px solid var(--border)',
                      background: isSelected
                        ? 'rgba(37, 99, 235, 0.08)'
                        : idx % 2 === 0 ? 'transparent' : 'rgba(0,0,0,0.015)'
                    }}
                  >
                    {/* Checkbox */}
                    <td
                      style={{ textAlign: 'center', padding: '2px 4px' }}
                      onClick={e => e.stopPropagation()}
                    >
                      <input
                        type="checkbox"
                        checked={Boolean(row.isChecked)}
                        disabled={isLocked(row)}
                        title={isLocked(row) ? 'Malam ini sudah ditagih' : undefined}
                        onChange={() => toggleRowCheck(idx)}
                        style={{ cursor: 'pointer', margin: 0 }}
                      />
                    </td>

                    {/* Date */}
                    <td style={{ padding: '2px 6px', fontWeight: isSelected ? 600 : 400 }}>
                      {row.displayDate}
                    </td>

                    {/* Day */}
                    <td style={{ padding: '2px 6px', color: 'var(--text-sub)' }}>
                      {row.dayName}
                    </td>

                    {/* Room */}
                    <td style={{ padding: '2px 6px', fontWeight: 600, color: 'var(--brand)' }}>
                      {row.roomNumber}
                    </td>

                    {/* Rate Type */}
                    <td style={{ padding: '2px 6px', whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis', maxWidth: 120 }}>
                      {row.rateTypeName}
                    </td>

                    {/* Rate */}
                    <td style={{ padding: '2px 6px', textAlign: 'right', fontWeight: 500 }}>
                      {row.baseRate.toLocaleString('id-ID', { minimumFractionDigits: 2 })}
                    </td>

                    {/* Discount */}
                    <td style={{ padding: '2px 6px', textAlign: 'right', color: row.discount > 0 ? '#16a34a' : 'inherit' }}>
                      {row.discount.toLocaleString('id-ID', { minimumFractionDigits: 2 })}
                    </td>

                    {/* Luxury Tax */}
                    <td style={{ padding: '2px 6px', textAlign: 'right', color: 'var(--text-sub)' }}>
                      {row.luxuryTax.toLocaleString('id-ID', { minimumFractionDigits: 2 })}
                    </td>

                    {/* VAT */}
                    <td style={{ padding: '2px 6px', textAlign: 'right', color: 'var(--text-sub)' }}>
                      {row.vatTax.toLocaleString('id-ID', { minimumFractionDigits: 2 })}
                    </td>

                    {/* Service */}
                    <td style={{ padding: '2px 6px', textAlign: 'right', color: 'var(--text-sub)' }}>
                      {row.serviceCharge.toLocaleString('id-ID', { minimumFractionDigits: 2 })}
                    </td>

                    {/* Total */}
                    <td style={{ padding: '2px 6px', textAlign: 'right', fontWeight: 700, color: 'var(--text-main)' }}>
                      {`Rp ${row.total.toLocaleString('id-ID', { minimumFractionDigits: 2 })}`}
                    </td>

                    {/* Season */}
                    <td style={{ padding: '2px 6px', color: 'var(--text-sub)' }}>
                      {row.season}
                    </td>

                    {/* Adult */}
                    <td style={{ padding: '2px 4px', textAlign: 'center' }}>
                      {row.adults}
                    </td>

                    {/* Child */}
                    <td style={{ padding: '2px 4px', textAlign: 'center' }}>
                      {row.children}
                    </td>

                    {/* S (Split Folio Button) */}
                    <td
                      style={{ textAlign: 'center', padding: '2px 4px' }}
                      onClick={e => {
                        e.stopPropagation();
                        setSplitTargetRowIndex(idx);
                        setIsSplitRowModalOpen(true);
                      }}
                    >
                      <button
                        type="button"
                        title={`Split Folio malam ini (${row.displayDate})`}
                        style={{
                          background: row.isSplit ? 'var(--brand)' : 'transparent',
                          color: row.isSplit ? '#ffffff' : 'var(--brand)',
                          border: '1px solid var(--brand)',
                          borderRadius: 2,
                          width: 18,
                          height: 18,
                          fontSize: 10,
                          fontWeight: 700,
                          cursor: 'pointer',
                          display: 'inline-flex',
                          alignItems: 'center',
                          justifyContent: 'center',
                          padding: 0
                        }}
                      >
                        S
                      </button>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </div>

      {/* ────────────────────────────────────────────────────────────── */}
      {/* MODAL 1: GROUP DISCOUNT MODAL (EXACT MATCH TO USER IMAGE 2)    */}
      {/* ────────────────────────────────────────────────────────────── */}
      {isDiscountModalOpen && (
        <div
          className="erp-modal-overlay"
          style={{
            position: 'fixed',
            top: 0,
            left: 0,
            right: 0,
            bottom: 0,
            background: 'rgba(15, 23, 42, 0.7)',
            backdropFilter: 'blur(3px)',
            zIndex: 11000,
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            padding: 16
          }}
          onClick={() => setIsDiscountModalOpen(false)}
        >
          <div
            className="erp-modal"
            style={{
              width: 440,
              maxWidth: '95vw',
              background: 'var(--surface)',
              borderRadius: 4,
              boxShadow: '0 20px 45px rgba(0,0,0,0.4)',
              display: 'flex',
              flexDirection: 'column',
              overflow: 'hidden',
              border: '1px solid var(--border)'
            }}
            onClick={e => e.stopPropagation()}
          >
            {/* Header */}
            <div
              style={{
                padding: '10px 14px',
                background: 'var(--surface-hover)',
                borderBottom: '1px solid var(--border)',
                display: 'flex',
                flexDirection: 'column',
                gap: 2
              }}
            >
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                <span style={{ fontSize: 13, fontWeight: 700, color: 'var(--text-main)' }}>
                  Group Discount
                </span>
                <button
                  type="button"
                  onClick={() => setIsDiscountModalOpen(false)}
                  style={{ background: 'transparent', border: 'none', cursor: 'pointer', padding: 2 }}
                >
                  <X size={15} color="var(--text-sub)" />
                </button>
              </div>
              <span style={{ fontSize: 10.5, color: 'var(--text-sub)' }}>
                This discount will be applicable to all transactions selected on previous dialogue.
              </span>
            </div>

            {/* Body */}
            <div style={{ padding: '16px 14px', display: 'flex', flexDirection: 'column', gap: 12 }}>
              <div
                style={{
                  border: '1px solid var(--border)',
                  borderRadius: 3,
                  padding: 12,
                  display: 'flex',
                  flexDirection: 'column',
                  gap: 10
                }}
              >
                <div style={{ fontSize: 11, fontWeight: 700, color: 'var(--text-main)', borderBottom: '1px solid var(--border)', paddingBottom: 4 }}>
                  Group Discount
                </div>

                {/* Discount Plan */}
                <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
                  <label style={{ fontSize: 11, minWidth: 90, color: 'var(--text-main)' }}>
                    Discount Plan
                  </label>
                  <select
                    className="erp-select"
                    value={discountPlan}
                    onChange={e => setDiscountPlan(e.target.value)}
                    style={{ height: 26, fontSize: 11, flex: 1 }}
                  >
                    <option value="% of all Nights">% of all Nights</option>
                    <option value="Flat Amount">Flat Amount (Total Stay)</option>
                    <option value="Per Night Amount">Per Night Amount</option>
                    <option value="Weekend Promo (15%)">Weekend Promo (15%)</option>
                    <option value="Corporate Agreement (20%)">Corporate Agreement (20%)</option>
                  </select>
                </div>

                {/* Value */}
                <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
                  <label style={{ fontSize: 11, minWidth: 90, color: 'var(--text-main)' }}>
                    Value
                  </label>
                  <input
                    type="number"
                    step="any"
                    className="erp-input"
                    value={discountValue}
                    onChange={e => setDiscountValue(parseFloat(e.target.value) || 0)}
                    style={{ height: 26, fontSize: 11, width: 120 }}
                  />
                </div>

                {/* Remark with Lookup Icon */}
                <div style={{ display: 'flex', alignItems: 'flex-start', gap: 10 }}>
                  <label style={{ fontSize: 11, minWidth: 90, color: 'var(--text-main)', paddingTop: 4 }}>
                    Remark
                  </label>
                  <div style={{ display: 'flex', gap: 4, flex: 1 }}>
                    <textarea
                      className="erp-textarea"
                      rows={2}
                      placeholder="Enter discount remarks or approval note..."
                      value={discountRemark}
                      onChange={e => setDiscountRemark(e.target.value)}
                      style={{ fontSize: 11, flex: 1 }}
                    />
                    <button
                      type="button"
                      title="Pilih Template Catatan Diskon"
                      onClick={() => setDiscountRemark('Persetujuan Front Office Manager / Promo Loyalitas')}
                      style={{
                        height: 26,
                        width: 26,
                        background: 'var(--surface-hover)',
                        border: '1px solid var(--border)',
                        borderRadius: 2,
                        cursor: 'pointer',
                        display: 'flex',
                        alignItems: 'center',
                        justifyContent: 'center',
                        color: 'var(--text-sub)'
                      }}
                    >
                      <Layers size={13} />
                    </button>
                  </div>
                </div>
              </div>
            </div>

            {/* Footer Buttons */}
            <div
              style={{
                padding: '8px 14px',
                borderTop: '1px solid var(--border)',
                display: 'flex',
                justifyContent: 'flex-end',
                gap: 8,
                background: 'var(--surface-hover)'
              }}
            >
              <button
                type="button"
                className="erp-btn erp-btn-primary"
                onClick={handleApplyGroupDiscount}
                style={{ height: 26, fontSize: 11, padding: '0 14px' }}
              >
                Apply Discount
              </button>
              <button
                type="button"
                className="erp-btn"
                onClick={() => setIsDiscountModalOpen(false)}
                style={{ height: 26, fontSize: 11, padding: '0 14px' }}
              >
                Cancel
              </button>
            </div>
          </div>
        </div>
      )}

      {/* ────────────────────────────────────────────────────────────── */}
      {/* MODAL 2: SEARCH RATE PLAN MODAL                               */}
      {/* ────────────────────────────────────────────────────────────── */}
      {isRatePlanSearchOpen && (
        <div
          className="erp-modal-overlay"
          style={{
            position: 'fixed',
            top: 0,
            left: 0,
            right: 0,
            bottom: 0,
            background: 'rgba(15, 23, 42, 0.7)',
            backdropFilter: 'blur(3px)',
            zIndex: 11000,
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            padding: 16
          }}
          onClick={() => setIsRatePlanSearchOpen(false)}
        >
          <div
            className="erp-modal"
            style={{
              width: 550,
              maxWidth: '95vw',
              background: 'var(--surface)',
              borderRadius: 4,
              boxShadow: '0 20px 45px rgba(0,0,0,0.4)',
              display: 'flex',
              flexDirection: 'column',
              overflow: 'hidden',
              border: '1px solid var(--border)'
            }}
            onClick={e => e.stopPropagation()}
          >
            <div
              style={{
                padding: '10px 14px',
                background: 'var(--surface-hover)',
                borderBottom: '1px solid var(--border)',
                display: 'flex',
                justifyContent: 'space-between',
                alignItems: 'center'
              }}
            >
              <span style={{ fontSize: 12.5, fontWeight: 700, color: 'var(--text-main)' }}>
                Cari Rencana Tarif (Search Rate Plan)
              </span>
              <button
                type="button"
                onClick={() => setIsRatePlanSearchOpen(false)}
                style={{ background: 'transparent', border: 'none', cursor: 'pointer', padding: 2 }}
              >
                <X size={15} color="var(--text-sub)" />
              </button>
            </div>

            <div style={{ padding: '12px 14px', display: 'flex', flexDirection: 'column', gap: 10 }}>
              <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                <Search size={14} color="var(--text-sub)" />
                <input
                  type="text"
                  className="erp-input"
                  placeholder="Ketik nama rencana tarif atau kode..."
                  value={ratePlanSearchQuery}
                  onChange={e => setRatePlanSearchQuery(e.target.value)}
                  style={{ height: 26, fontSize: 11.5, flex: 1 }}
                />
              </div>

              <div style={{ border: '1px solid var(--border)', borderRadius: 3, maxHeight: 220, overflowY: 'auto' }}>
                <table style={{ width: '100%', borderCollapse: 'collapse', fontSize: 11 }}>
                  <thead>
                    <tr style={{ background: 'var(--surface-hover)', borderBottom: '1px solid var(--border)', height: 24 }}>
                      <th style={{ padding: '2px 8px', textAlign: 'left' }}>Kode</th>
                      <th style={{ padding: '2px 8px', textAlign: 'left' }}>Nama Rencana Tarif</th>
                      <th style={{ padding: '2px 8px', textAlign: 'left' }}>Paket Makan</th>
                      <th style={{ padding: '2px 8px', textAlign: 'right' }}>Tarif Dasar</th>
                      <th style={{ padding: '2px 8px', textAlign: 'center' }}>Aksi</th>
                    </tr>
                  </thead>
                  <tbody>
                    {filteredRatePlans.map(plan => (
                      <tr
                        key={plan.id}
                        style={{ borderBottom: '1px solid var(--border)', height: 28 }}
                      >
                        <td style={{ padding: '2px 8px', fontWeight: 600, color: 'var(--brand)' }}>{plan.code || 'RP'}</td>
                        <td style={{ padding: '2px 8px' }}>{plan.name}</td>
                        <td style={{ padding: '2px 8px', color: 'var(--text-sub)' }}>{plan.plan_type || '-'}</td>
                        <td style={{ padding: '2px 8px', textAlign: 'right', fontWeight: 600 }}>${(plan.base_rate || 0).toFixed(2)}</td>
                        <td style={{ padding: '2px 8px', textAlign: 'center' }}>
                          <button
                            type="button"
                            className="erp-btn erp-btn-primary"
                            onClick={() => {
                              setFormRateType(plan.name);
                              if (onRateTypeChange) onRateTypeChange(plan.id);
                              if (plan.base_rate && formApplyNewTariff) {
                                setFormRate(plan.base_rate);
                              }
                              setIsRatePlanSearchOpen(false);
                            }}
                            style={{ height: 20, fontSize: 10, padding: '0 8px' }}
                          >
                            Pilih
                          </button>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>

            <div style={{ padding: '8px 14px', borderTop: '1px solid var(--border)', display: 'flex', justifyContent: 'flex-end', background: 'var(--surface-hover)' }}>
              <button
                type="button"
                className="erp-btn"
                onClick={() => setIsRatePlanSearchOpen(false)}
                style={{ height: 25, fontSize: 11, padding: '0 12px' }}
              >
                Tutup
              </button>
            </div>
          </div>
        </div>
      )}

      {/* ────────────────────────────────────────────────────────────── */}
      {/* MODAL 3: SPLIT BULK RENT & MERGE BULK RENT                     */}
      {/* ────────────────────────────────────────────────────────────── */}
      {isSplitBulkOpen && (
        <div
          className="erp-modal-overlay"
          style={{
            position: 'fixed',
            top: 0,
            left: 0,
            right: 0,
            bottom: 0,
            background: 'rgba(15, 23, 42, 0.7)',
            backdropFilter: 'blur(3px)',
            zIndex: 11000,
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            padding: 16
          }}
          onClick={() => setIsSplitBulkOpen(false)}
        >
          <div
            className="erp-modal"
            style={{
              width: 450,
              background: 'var(--surface)',
              borderRadius: 4,
              boxShadow: '0 20px 45px rgba(0,0,0,0.4)',
              display: 'flex',
              flexDirection: 'column',
              overflow: 'hidden',
              border: '1px solid var(--border)'
            }}
            onClick={e => e.stopPropagation()}
          >
            <div style={{ padding: '10px 14px', background: 'var(--surface-hover)', borderBottom: '1px solid var(--border)', display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
              <span style={{ fontSize: 12.5, fontWeight: 700, color: 'var(--text-main)' }}>Split Bulk Rent</span>
              <button type="button" onClick={() => setIsSplitBulkOpen(false)} style={{ background: 'transparent', border: 'none', cursor: 'pointer' }}><X size={15} color="var(--text-sub)" /></button>
            </div>
            <div style={{ padding: 14, display: 'flex', flexDirection: 'column', gap: 10, fontSize: 11.5 }}>
              <div>Opsi ini membagi sewa kamar (Room Rent) untuk seluruh masa inap atau hari terpilih secara massal:</div>
              <div style={{ display: 'flex', flexDirection: 'column', gap: 6 }}>
                <label style={{ display: 'flex', alignItems: 'center', gap: 6, cursor: 'pointer' }}>
                  <input type="radio" checked={splitBulkProportion === 'equal'} onChange={() => setSplitBulkProportion('equal')} />
                  <span>Bagi Rata (Equal Proportions)</span>
                </label>
                <div style={{ paddingLeft: 20, display: 'flex', alignItems: 'center', gap: 8 }}>
                  <span>Jumlah bagian:</span>
                  <input
                    type="number"
                    min={2}
                    max={5}
                    value={splitBulkCount}
                    onChange={e => setSplitBulkCount(Math.max(2, parseInt(e.target.value || '2', 10)))}
                    className="erp-input"
                    style={{ height: 22, width: 50, textAlign: 'center' }}
                  />
                  <span>Folio</span>
                </div>
              </div>
            </div>
            <div style={{ padding: '8px 14px', borderTop: '1px solid var(--border)', display: 'flex', justifyContent: 'flex-end', gap: 6, background: 'var(--surface-hover)' }}>
              <button
                type="button"
                className="erp-btn erp-btn-primary"
                onClick={() => {
                  setDailyRates(prev => prev.map(r => ({ ...r, isSplit: true })));
                  setIsSplitBulkOpen(false);
                  if (notify) notify(`Bulk Rent berhasil di-split rata menjadi ${splitBulkCount} folio.`);
                }}
                style={{ height: 26, fontSize: 11, padding: '0 12px' }}
              >
                Terapkan Split Bulk
              </button>
              <button type="button" className="erp-btn" onClick={() => setIsSplitBulkOpen(false)} style={{ height: 26, fontSize: 11, padding: '0 12px' }}>Batal</button>
            </div>
          </div>
        </div>
      )}

      {isMergeBulkOpen && (
        <div
          className="erp-modal-overlay"
          style={{
            position: 'fixed',
            top: 0,
            left: 0,
            right: 0,
            bottom: 0,
            background: 'rgba(15, 23, 42, 0.7)',
            backdropFilter: 'blur(3px)',
            zIndex: 11000,
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            padding: 16
          }}
          onClick={() => setIsMergeBulkOpen(false)}
        >
          <div
            className="erp-modal"
            style={{
              width: 420,
              background: 'var(--surface)',
              borderRadius: 4,
              boxShadow: '0 20px 45px rgba(0,0,0,0.4)',
              display: 'flex',
              flexDirection: 'column',
              overflow: 'hidden',
              border: '1px solid var(--border)'
            }}
            onClick={e => e.stopPropagation()}
          >
            <div style={{ padding: '10px 14px', background: 'var(--surface-hover)', borderBottom: '1px solid var(--border)', display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
              <span style={{ fontSize: 12.5, fontWeight: 700, color: 'var(--text-main)' }}>Merge Bulk Rent</span>
              <button type="button" onClick={() => setIsMergeBulkOpen(false)} style={{ background: 'transparent', border: 'none', cursor: 'pointer' }}><X size={15} color="var(--text-sub)" /></button>
            </div>
            <div style={{ padding: 14, fontSize: 11.5, color: 'var(--text-sub)' }}>
              Apakah Anda ingin menggabungkan kembali seluruh tagihan sewa kamar yang telah di-split ke satu folio utama?
            </div>
            <div style={{ padding: '8px 14px', borderTop: '1px solid var(--border)', display: 'flex', justifyContent: 'flex-end', gap: 6, background: 'var(--surface-hover)' }}>
              <button
                type="button"
                className="erp-btn erp-btn-primary"
                onClick={() => {
                  setDailyRates(prev => prev.map(r => ({ ...r, isSplit: false, splitDetails: undefined })));
                  setIsMergeBulkOpen(false);
                  if (notify) notify('Seluruh sewa kamar berhasil digabungkan kembali ke Folio Utama.');
                }}
                style={{ height: 26, fontSize: 11, padding: '0 12px' }}
              >
                Gabungkan (Merge)
              </button>
              <button type="button" className="erp-btn" onClick={() => setIsMergeBulkOpen(false)} style={{ height: 26, fontSize: 11, padding: '0 12px' }}>Batal</button>
            </div>
          </div>
        </div>
      )}

      {/* ────────────────────────────────────────────────────────────── */}
      {/* MODAL 4: EARLY CHECK-IN / LATE CHECK-OUT                       */}
      {/* ────────────────────────────────────────────────────────────── */}
      {isEarlyCheckInOpen && (
        <div
          className="erp-modal-overlay"
          style={{
            position: 'fixed',
            top: 0,
            left: 0,
            right: 0,
            bottom: 0,
            background: 'rgba(15, 23, 42, 0.7)',
            backdropFilter: 'blur(3px)',
            zIndex: 11000,
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            padding: 16
          }}
          onClick={() => setIsEarlyCheckInOpen(false)}
        >
          <div
            className="erp-modal"
            style={{
              width: 480,
              background: 'var(--surface)',
              borderRadius: 4,
              boxShadow: '0 20px 45px rgba(0,0,0,0.4)',
              display: 'flex',
              flexDirection: 'column',
              overflow: 'hidden',
              border: '1px solid var(--border)'
            }}
            onClick={e => e.stopPropagation()}
          >
            {/* Header — matches screenshot grey gradient bar */}
            <div style={{
              padding: '9px 14px',
              background: 'linear-gradient(180deg, #d0d0d0 0%, #b0b0b0 100%)',
              borderBottom: '1px solid #888',
              display: 'flex',
              justifyContent: 'space-between',
              alignItems: 'center'
            }}>
              <span style={{ fontSize: 13, fontWeight: 700, color: '#1a1a1a' }}>Early Check In / Late Check Out</span>
              <button type="button" onClick={() => setIsEarlyCheckInOpen(false)}
                style={{ background: 'transparent', border: 'none', cursor: 'pointer', color: '#444', fontSize: 17, lineHeight: 1, padding: '0 2px' }}>
                ✕
              </button>
            </div>

            {/* Type toggle */}
            <div style={{ padding: '10px 20px 0', display: 'flex', gap: 20, fontSize: 12 }}>
              <label style={{ display: 'flex', alignItems: 'center', gap: 6, cursor: 'pointer' }}>
                <input type="radio" name="earlyType_ri" checked={earlyType === 'early_check_in'} onChange={() => setEarlyType('early_check_in')} />
                <span>Early Check In</span>
              </label>
              <label style={{ display: 'flex', alignItems: 'center', gap: 6, cursor: 'pointer' }}>
                <input type="radio" name="earlyType_ri" checked={earlyType === 'late_check_out'} onChange={() => setEarlyType('late_check_out')} />
                <span>Late Check Out</span>
              </label>
            </div>

            {/* Main body: globe+clock icon left, radio tariff options right */}
            <div style={{ padding: '16px 20px 12px', display: 'flex', alignItems: 'flex-start', gap: 22 }}>
              {/* Globe illustration (CSS-only) */}
              <div style={{
                width: 90, height: 90, flexShrink: 0,
                background: 'radial-gradient(circle at 38% 38%, #7dd3fc 0%, #1d6fa4 55%, #0c4269 100%)',
                borderRadius: '50%',
                border: '3px solid #3b9fd1',
                boxShadow: '0 4px 14px rgba(0,80,180,0.35)',
                position: 'relative',
                display: 'flex', alignItems: 'center', justifyContent: 'center'
              }}>
                {/* Grid lines on globe */}
                <div style={{ position: 'absolute', inset: 0, borderRadius: '50%', overflow: 'hidden', opacity: 0.25 }}>
                  <div style={{ position: 'absolute', top: '50%', left: 0, right: 0, height: 1, background: '#fff' }} />
                  <div style={{ position: 'absolute', top: '25%', left: 0, right: 0, height: 1, background: '#fff' }} />
                  <div style={{ position: 'absolute', top: '75%', left: 0, right: 0, height: 1, background: '#fff' }} />
                  <div style={{ position: 'absolute', top: 0, bottom: 0, left: '50%', width: 1, background: '#fff' }} />
                </div>
                {/* Clock badge */}
                <div style={{
                  position: 'absolute', top: -8, right: -8,
                  width: 42, height: 42,
                  background: 'radial-gradient(circle at 38% 33%, #fff 0%, #ddd 100%)',
                  borderRadius: '50%',
                  border: '2.5px solid #43a047',
                  boxShadow: '0 2px 8px rgba(0,0,0,0.28)',
                  display: 'flex', alignItems: 'center', justifyContent: 'center',
                  fontSize: 20
                }}>🕐</div>
              </div>

              {/* Radio options — exactly matching screenshot */}
              <div style={{ display: 'flex', flexDirection: 'column', gap: 14, fontSize: 12.5, flex: 1, paddingTop: 6 }}>
                <label style={{ display: 'flex', alignItems: 'center', gap: 10, cursor: 'pointer' }}>
                  <input type="radio" name="tariffOpt_ri" checked={tariffOption === 'none'} onChange={() => setTariffOption('none')} />
                  <span>None</span>
                </label>

                <label style={{ display: 'flex', alignItems: 'center', gap: 10, cursor: 'pointer' }}>
                  <input type="radio" name="tariffOpt_ri" checked={tariffOption === 'half'} onChange={() => setTariffOption('half')} />
                  <span>
                    Half Tariff
                    {tariffOption === 'half' && (
                      <span style={{ color: 'var(--text-sub)', fontSize: 11, marginLeft: 8 }}>
                        = {((dailyRates[0]?.baseRate || formRate) * 0.5).toFixed(4)}
                      </span>
                    )}
                  </span>
                </label>

                <label style={{ display: 'flex', alignItems: 'center', gap: 10, cursor: 'pointer' }}>
                  <input type="radio" name="tariffOpt_ri" checked={tariffOption === 'full'} onChange={() => setTariffOption('full')} />
                  <span>
                    Full Tariff
                    {tariffOption === 'full' && (
                      <span style={{ color: 'var(--text-sub)', fontSize: 11, marginLeft: 8 }}>
                        = {(dailyRates[0]?.baseRate || formRate).toFixed(4)}
                      </span>
                    )}
                  </span>
                </label>

                {/* Manual Tariff with adjacent numeric input — exactly as per screenshot */}
                <label style={{ display: 'flex', alignItems: 'center', gap: 10, cursor: 'pointer' }}>
                  <input type="radio" name="tariffOpt_ri" checked={tariffOption === 'manual'} onChange={() => setTariffOption('manual')} />
                  <span>Manual Tariff</span>
                  <input
                    type="number"
                    value={manualTariffValue === 0 ? '' : manualTariffValue}
                    placeholder="0.0000"
                    min={0}
                    step={0.01}
                    disabled={tariffOption !== 'manual'}
                    onChange={e => setManualTariffValue(parseFloat(e.target.value) || 0)}
                    style={{
                      height: 24, width: 110, textAlign: 'right', fontSize: 11.5,
                      marginLeft: 6, border: '1px solid #b0b0b0', borderRadius: 2,
                      padding: '0 6px', outline: 'none',
                      background: tariffOption === 'manual' ? '#fff' : '#f0f0f0',
                      opacity: tariffOption === 'manual' ? 1 : 0.5,
                      cursor: tariffOption === 'manual' ? 'text' : 'not-allowed'
                    }}
                  />
                </label>
              </div>
            </div>

            {/* Footer */}
            <div style={{ padding: '8px 20px', borderTop: '1px solid var(--border)', display: 'flex', justifyContent: 'flex-end', gap: 8, background: 'var(--surface-hover)' }}>
              <button type="button" className="erp-btn erp-btn-primary" onClick={handleApplyEarlyLate}
                style={{ height: 28, fontSize: 12, padding: '0 20px', fontWeight: 600 }}>
                Proceed
              </button>
              <button type="button" className="erp-btn" onClick={() => setIsEarlyCheckInOpen(false)}
                style={{ height: 28, fontSize: 12, padding: '0 14px' }}>
                Cancel
              </button>
            </div>
          </div>
        </div>
      )}

      {/* ────────────────────────────────────────────────────────────── */}
      {/* MODAL 5: NIGHTLY SPLIT FOLIO MODAL ('S' BUTTON ON ROW)        */}
      {/* ────────────────────────────────────────────────────────────── */}
      {isSplitRowModalOpen && (
        <div
          className="erp-modal-overlay"
          style={{
            position: 'fixed',
            top: 0,
            left: 0,
            right: 0,
            bottom: 0,
            background: 'rgba(15, 23, 42, 0.7)',
            backdropFilter: 'blur(3px)',
            zIndex: 11000,
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            padding: 16
          }}
          onClick={() => setIsSplitRowModalOpen(false)}
        >
          <div
            className="erp-modal"
            style={{
              width: 440,
              background: 'var(--surface)',
              borderRadius: 4,
              boxShadow: '0 20px 45px rgba(0,0,0,0.4)',
              display: 'flex',
              flexDirection: 'column',
              overflow: 'hidden',
              border: '1px solid var(--border)'
            }}
            onClick={e => e.stopPropagation()}
          >
            <div style={{ padding: '10px 14px', background: 'var(--surface-hover)', borderBottom: '1px solid var(--border)', display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
              <span style={{ fontSize: 12.5, fontWeight: 700, color: 'var(--text-main)' }}>
                Split Folio Malam {dailyRates[splitTargetRowIndex]?.displayDate}
              </span>
              <button type="button" onClick={() => setIsSplitRowModalOpen(false)} style={{ background: 'transparent', border: 'none', cursor: 'pointer' }}><X size={15} color="var(--text-sub)" /></button>
            </div>
            <div style={{ padding: 14, display: 'flex', flexDirection: 'column', gap: 10, fontSize: 11 }}>
              <div>Total biaya kamar malam ini: <strong>${dailyRates[splitTargetRowIndex]?.total.toFixed(2)}</strong></div>
              <div style={{ display: 'flex', flexDirection: 'column', gap: 6, border: '1px solid var(--border)', padding: 10, borderRadius: 3 }}>
                <label style={{ display: 'flex', alignItems: 'center', gap: 6, cursor: 'pointer' }}>
                  <input type="radio" checked={splitRowMode === 'equal'} onChange={() => setSplitRowMode('equal')} />
                  <span>Bagi Rata (Equally) Antara Tamu Kamar</span>
                </label>
                <div style={{ paddingLeft: 20, display: 'flex', alignItems: 'center', gap: 8 }}>
                  <span>Jumlah Tamu / Folio:</span>
                  <input type="number" min={2} max={4} value={splitShareCount} onChange={e => setSplitShareCount(Math.max(2, parseInt(e.target.value || '2', 10)))} className="erp-input" style={{ height: 22, width: 50, textAlign: 'center' }} />
                  <span>Tamu (Masing-masing: ${( (dailyRates[splitTargetRowIndex]?.total || 0) / splitShareCount ).toFixed(2)})</span>
                </div>
              </div>
            </div>
            <div style={{ padding: '8px 14px', borderTop: '1px solid var(--border)', display: 'flex', justifyContent: 'flex-end', gap: 6, background: 'var(--surface-hover)' }}>
              <button type="button" className="erp-btn erp-btn-primary" onClick={handleSaveNightSplit} style={{ height: 26, fontSize: 11, padding: '0 12px' }}>Simpan Split Folio</button>
              <button type="button" className="erp-btn" onClick={() => setIsSplitRowModalOpen(false)} style={{ height: 26, fontSize: 11, padding: '0 12px' }}>Batal</button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

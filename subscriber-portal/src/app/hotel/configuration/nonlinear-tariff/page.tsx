'use client';

import React, { useState, useEffect, useMemo, useRef } from 'react';
import { useRouter } from 'next/navigation';
import {
  ChevronDown, Save, X, Download, Upload, Percent,
  CheckCircle2, AlertCircle, RefreshCw, DollarSign,
  ArrowRightLeft, FileSpreadsheet, FileText,
} from 'lucide-react';
import { dataApi as api } from '@/lib/dataApi';

// ── Types ─────────────────────────────────────────────────────────────────────

interface ChargeRow {
  id?: string | null;
  day_category: 'WEEKDAY' | 'WEEKEND';
  room_type_id: string;
  room_type_name: string;
  rate_type_id: string;
  rate_type_name: string;
  business_source_id: string | null;
  business_source_name?: string;
  season_id: string | null;
  season_name?: string;
  rate_1_adult:   number;
  rate_2_adults:  number;
  rate_3_adults:  number;
  rate_4_adults:  number;
  rate_1_child:    number;
  rate_2_children: number;
  rate_3_children: number;
  rate_4_children: number;
  extra_adult: number;
  extra_child: number;
  is_inclusive_tax: boolean;
}

interface SelectOption { id: string; name: string; code?: string; }

type OccupancyField =
  | 'rate_1_adult' | 'rate_2_adults' | 'rate_3_adults' | 'rate_4_adults'
  | 'rate_1_child' | 'rate_2_children' | 'rate_3_children' | 'rate_4_children'
  | 'extra_adult' | 'extra_child';

const OCCUPANCY_COLS: { field: OccupancyField; label: string; group: 'adult' | 'child' | 'extra' }[] = [
  { field: 'rate_1_adult',   label: '1 Adult',    group: 'adult' },
  { field: 'rate_2_adults',  label: '2 Adults',   group: 'adult' },
  { field: 'rate_3_adults',  label: '3 Adults',   group: 'adult' },
  { field: 'rate_4_adults',  label: '4 Adults',   group: 'adult' },
  { field: 'rate_1_child',    label: '1 Child',    group: 'child' },
  { field: 'rate_2_children', label: '2 Children', group: 'child' },
  { field: 'rate_3_children', label: '3 Children', group: 'child' },
  { field: 'rate_4_children', label: '4 Children', group: 'child' },
  { field: 'extra_adult', label: 'Extra Adult', group: 'extra' },
  { field: 'extra_child',  label: 'Extra Child',  group: 'extra' },
];

// ── Default Fallback Matrix ────────────────────────────────────────────────────

function buildFallbackMatrix(dayCategory: 'WEEKDAY' | 'WEEKEND'): ChargeRow[] {
  const rooms: SelectOption[] = [
    { id: '1', name: 'Twins',        code: 'TWN' },
    { id: '2', name: 'Super Deluxe', code: 'SDX' },
    { id: '3', name: 'Presidential', code: 'PRE' },
    { id: '4', name: 'King Suite',   code: 'KNG' },
  ];
  const rates: SelectOption[] = [
    { id: '1', name: 'Daily'         },
    { id: '2', name: 'Weekend'       },
    { id: '3', name: 'American Plan' },
  ];
  const extras: Record<string, [number, number]> = {
    'Twins':        [79.5000,  15.9000],
    'Super Deluxe': [95.4000,  21.2000],
    'Presidential': [106.0000, 26.5000],
    'King Suite':   [132.5000, 42.4000],
  };
  const mult = dayCategory === 'WEEKEND' ? 1.08 : 1.0;
  const rows: ChargeRow[] = [];
  rates.forEach(rate => {
    rooms.forEach(room => {
      const [ea, ec] = extras[room.name] ?? [80, 20];
      rows.push({
        day_category: dayCategory,
        room_type_id: room.id,
        room_type_name: room.name,
        rate_type_id: rate.id,
        rate_type_name: rate.name,
        business_source_id: null,
        business_source_name: '',
        season_id: null,
        season_name: '',
        rate_1_adult:   0,
        rate_2_adults:  0,
        rate_3_adults:  0,
        rate_4_adults:  0,
        rate_1_child:    0,
        rate_2_children: 0,
        rate_3_children: 0,
        rate_4_children: 0,
        extra_adult: Number((ea * mult).toFixed(4)),
        extra_child:  Number((ec  * mult).toFixed(4)),
        is_inclusive_tax: false,
      });
    });
  });
  return rows;
}

// ── Component ─────────────────────────────────────────────────────────────────

export default function NonLinearTariffPage() {
  const router = useRouter();

  const [activeTab, setActiveTab] = useState<'WEEKDAY' | 'WEEKEND'>('WEEKDAY');

  // Filter states
  const [selectedRoomType, setSelectedRoomType] = useState('all');
  const [selectedRateType, setSelectedRateType] = useState('all');
  const [selectedSource,   setSelectedSource]   = useState('na');
  const [selectedSeason,   setSelectedSeason]   = useState('all');
  const [isInclusiveTax,   setIsInclusiveTax]   = useState(false);

  // Dropdown options
  const [roomTypes, setRoomTypes] = useState<SelectOption[]>([]);
  const [rateTypes, setRateTypes] = useState<SelectOption[]>([]);
  const [sources,   setSources]   = useState<SelectOption[]>([]);
  const [seasons,   setSeasons]   = useState<SelectOption[]>([]);

  // Matrix data per tab
  const [weekdayCharges, setWeekdayCharges] = useState<ChargeRow[]>([]);
  const [weekendCharges, setWeekendCharges] = useState<ChargeRow[]>([]);

  // Selection
  const [selectedRowKey, setSelectedRowKey] = useState<string | null>(null);

  // UI
  const [loading, setLoading] = useState(false);
  const [saving,  setSaving]  = useState(false);
  const [toast, setToast] = useState<{ msg: string; ok: boolean } | null>(null);

  // Toolbar dropdowns
  const [showBulkModal,  setShowBulkModal]  = useState(false);
  const [showExportMenu, setShowExportMenu] = useState(false);
  const [showImportMenu, setShowImportMenu] = useState(false);

  // Bulk modal state
  const [bulkAdjType,  setBulkAdjType]  = useState<'percent' | 'nominal'>('percent');
  const [bulkDir,      setBulkDir]      = useState<'increase' | 'decrease'>('increase');
  const [bulkValue,    setBulkValue]    = useState(10);
  const [bulkTarget,   setBulkTarget]   = useState<'all' | 'adults' | 'children' | 'extra'>('all');
  const [bulkScope,    setBulkScope]    = useState<'all' | 'selected' | 'filtered'>('all');

  const fileInputRef   = useRef<HTMLInputElement>(null);
  const exportMenuRef  = useRef<HTMLDivElement>(null);
  const importMenuRef  = useRef<HTMLDivElement>(null);

  const notify = (msg: string, ok = true) => {
    setToast({ msg, ok });
    setTimeout(() => setToast(null), 3500);
  };

  // Close dropdowns on outside click
  useEffect(() => {
    const handler = (e: MouseEvent) => {
      if (exportMenuRef.current && !exportMenuRef.current.contains(e.target as Node)) setShowExportMenu(false);
      if (importMenuRef.current && !importMenuRef.current.contains(e.target as Node)) setShowImportMenu(false);
    };
    document.addEventListener('mousedown', handler);
    return () => document.removeEventListener('mousedown', handler);
  }, []);

  // ── Fetch ──────────────────────────────────────────────────────────────────

  const loadCharges = async (dayCategory: 'WEEKDAY' | 'WEEKEND') => {
    setLoading(true);
    try {
      const params = new URLSearchParams({
        day_category: dayCategory,
        room_type_id: selectedRoomType,
        rate_type_id: selectedRateType,
        business_source_id: selectedSource,
        season_id: selectedSeason,
      });
      const res = await api.get(`/hotel/nonlinear-charges?${params.toString()}`);
      if (res && res.charges) {
        if (dayCategory === 'WEEKDAY') setWeekdayCharges(res.charges);
        else setWeekendCharges(res.charges);

        if (res.room_types?.length) setRoomTypes(res.room_types);
        if (res.rate_types?.length) setRateTypes(res.rate_types);
        if (res.sources?.length)    setSources(res.sources);
        if (res.seasons?.length)    setSeasons(res.seasons);
        if (res.is_inclusive_tax !== undefined) setIsInclusiveTax(Boolean(res.is_inclusive_tax));
      }
    } catch {
      // Fallback
      const rows = buildFallbackMatrix(dayCategory);
      if (dayCategory === 'WEEKDAY') setWeekdayCharges(rows);
      else setWeekendCharges(rows);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadCharges('WEEKDAY');
    loadCharges('WEEKEND');
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  // ── Derived data ───────────────────────────────────────────────────────────

  const currentCharges = activeTab === 'WEEKDAY' ? weekdayCharges : weekendCharges;

  const filteredCharges = useMemo(() => {
    return currentCharges.filter(row => {
      if (selectedRoomType !== 'all' && row.room_type_id !== selectedRoomType) return false;
      if (selectedRateType !== 'all' && row.rate_type_id !== selectedRateType) return false;
      if (selectedSource !== 'all' && selectedSource !== 'na' && row.business_source_id !== selectedSource) return false;
      if (selectedSeason !== 'all' && row.season_id !== selectedSeason) return false;
      return true;
    });
  }, [currentCharges, selectedRoomType, selectedRateType, selectedSource, selectedSeason]);

  // ── Cell change ────────────────────────────────────────────────────────────

  const handleCellChange = (idx: number, field: OccupancyField, value: string) => {
    const updated = [...currentCharges];
    const target = filteredCharges[idx];
    if (!target) return;
    const realIdx = updated.findIndex(
      r => r.room_type_id === target.room_type_id && r.rate_type_id === target.rate_type_id &&
           r.business_source_id === target.business_source_id && r.season_id === target.season_id
    );
    if (realIdx === -1) return;
    const num = parseFloat(value);
    (updated[realIdx] as any)[field] = isNaN(num) ? 0 : num;
    if (activeTab === 'WEEKDAY') setWeekdayCharges(updated);
    else setWeekendCharges(updated);
  };

  // ── Copy rates ─────────────────────────────────────────────────────────────

  const handleCopyRates = async () => {
    const fromTab = activeTab === 'WEEKDAY' ? 'WEEKEND' : 'WEEKDAY';
    const toTab   = activeTab;
    try {
      await api.post('/hotel/nonlinear-charges/copy', { from_day_category: fromTab, to_day_category: toTab });
      notify(`Tarif berhasil disalin dari ${fromTab === 'WEEKEND' ? 'Weekend' : 'Weekday'} ke ${toTab === 'WEEKDAY' ? 'Weekday' : 'Weekend'}!`);
      loadCharges(toTab);
    } catch {
      const sourceList = fromTab === 'WEEKDAY' ? weekdayCharges : weekendCharges;
      const copied = sourceList.map(item => ({ ...item, day_category: toTab as 'WEEKDAY' | 'WEEKEND' }));
      if (toTab === 'WEEKDAY') setWeekdayCharges(copied);
      else setWeekendCharges(copied);
      notify(`Tarif disalin dari ${fromTab} ke ${toTab}!`);
    }
  };

  // ── Save ───────────────────────────────────────────────────────────────────

  const handleSaveAll = async () => {
    setSaving(true);
    try {
      const payload = {
        day_category: activeTab,
        is_inclusive_tax: isInclusiveTax,
        charges: currentCharges.map(r => ({ ...r, is_inclusive_tax: isInclusiveTax })),
      };
      await api.post('/hotel/nonlinear-charges/batch', payload);
      notify(`Konfigurasi Non-Linear Charge (${activeTab === 'WEEKDAY' ? 'Weekday' : 'Weekend'}) berhasil disimpan!`);
      loadCharges(activeTab);
    } catch (err: any) {
      notify(err?.message || 'Gagal menyimpan konfigurasi', false);
    } finally {
      setSaving(false);
    }
  };

  // ── Bulk adjust ────────────────────────────────────────────────────────────

  const handleApplyBulk = () => {
    const sign = bulkDir === 'increase' ? 1 : -1;
    const adjust = (val: number) => {
      if (bulkAdjType === 'percent') return Math.max(0, Number((val + val * (bulkValue / 100) * sign).toFixed(4)));
      return Math.max(0, Number((val + bulkValue * sign).toFixed(4)));
    };

    const targetFields: OccupancyField[] = bulkTarget === 'all'
      ? OCCUPANCY_COLS.map(c => c.field)
      : bulkTarget === 'adults'
        ? ['rate_1_adult', 'rate_2_adults', 'rate_3_adults', 'rate_4_adults']
        : bulkTarget === 'children'
          ? ['rate_1_child', 'rate_2_children', 'rate_3_children', 'rate_4_children']
          : ['extra_adult', 'extra_child'];

    const updated = currentCharges.map(row => {
      const rowKey = `${row.room_type_id}-${row.rate_type_id}`;
      const isSelected = selectedRowKey === rowKey;
      const isFiltered = filteredCharges.some(f => f.room_type_id === row.room_type_id && f.rate_type_id === row.rate_type_id);
      let shouldModify = bulkScope === 'all' || (bulkScope === 'selected' && isSelected) || (bulkScope === 'filtered' && isFiltered);
      if (!shouldModify) return row;
      const newRow = { ...row };
      targetFields.forEach(f => { (newRow as any)[f] = adjust((newRow as any)[f]); });
      return newRow;
    });

    if (activeTab === 'WEEKDAY') setWeekdayCharges(updated);
    else setWeekendCharges(updated);
    notify(`Pembaruan massal diterapkan!`);
    setShowBulkModal(false);
  };

  // ── Export CSV ─────────────────────────────────────────────────────────────

  const handleExportCSV = () => {
    if (filteredCharges.length === 0) { notify('Tidak ada data untuk diekspor', false); return; }
    const headers = ['Day Category', 'Room Type', 'Rate Type', 'Source', 'Season',
      '1 Adult', '2 Adults', '3 Adults', '4 Adults',
      '1 Child', '2 Children', '3 Children', '4 Children',
      'Extra Adult', 'Extra Child', 'Tax Inclusive'];
    const rows = filteredCharges.map(r => [
      r.day_category, `"${r.room_type_name}"`, `"${r.rate_type_name}"`,
      `"${r.business_source_name || ''}"`, `"${r.season_name || ''}"`,
      r.rate_1_adult.toFixed(4), r.rate_2_adults.toFixed(4), r.rate_3_adults.toFixed(4), r.rate_4_adults.toFixed(4),
      r.rate_1_child.toFixed(4), r.rate_2_children.toFixed(4), r.rate_3_children.toFixed(4), r.rate_4_children.toFixed(4),
      r.extra_adult.toFixed(4), r.extra_child.toFixed(4),
      isInclusiveTax ? 'YES' : 'NO',
    ]);
    const csv = 'data:text/csv;charset=utf-8,' + [headers.join(','), ...rows.map(r => r.join(','))].join('\n');
    const link = document.createElement('a');
    link.href = encodeURI(csv);
    link.download = `NonLinear_Charge_${activeTab}_${new Date().toISOString().slice(0, 10)}.csv`;
    document.body.appendChild(link); link.click(); document.body.removeChild(link);
    setShowExportMenu(false);
    notify(`Berhasil mengekspor ${activeTab} non-linear charge ke CSV!`);
  };

  // ── Import CSV ─────────────────────────────────────────────────────────────

  const handleFileImport = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = event => {
      try {
        const text = event.target?.result as string;
        const lines = text.split('\n').map(l => l.trim()).filter(Boolean);
        if (lines.length < 2) { notify('Format CSV tidak sesuai', false); return; }
        const updated = [...currentCharges];
        let count = 0;
        for (let i = 1; i < lines.length; i++) {
          const cols = lines[i].split(',').map(c => c.replace(/^"|"$/g, '').trim());
          if (cols.length >= 15) {
            const [, rtName, rateName, , , a1, a2, a3, a4, c1, c2, c3, c4, ea, ec] = cols;
            const idx = updated.findIndex(
              r => r.room_type_name.toLowerCase() === rtName.toLowerCase() &&
                   r.rate_type_name.toLowerCase() === rateName.toLowerCase()
            );
            if (idx !== -1) {
              updated[idx].rate_1_adult   = parseFloat(a1) || 0;
              updated[idx].rate_2_adults  = parseFloat(a2) || 0;
              updated[idx].rate_3_adults  = parseFloat(a3) || 0;
              updated[idx].rate_4_adults  = parseFloat(a4) || 0;
              updated[idx].rate_1_child    = parseFloat(c1) || 0;
              updated[idx].rate_2_children = parseFloat(c2) || 0;
              updated[idx].rate_3_children = parseFloat(c3) || 0;
              updated[idx].rate_4_children = parseFloat(c4) || 0;
              updated[idx].extra_adult = parseFloat(ea) || 0;
              updated[idx].extra_child  = parseFloat(ec) || 0;
              count++;
            }
          }
        }
        if (activeTab === 'WEEKDAY') setWeekdayCharges(updated);
        else setWeekendCharges(updated);
        notify(`Berhasil mengimpor ${count} baris dari file!`);
      } catch { notify('Gagal membaca file CSV', false); }
    };
    reader.readAsText(file);
    e.target.value = '';
    setShowImportMenu(false);
  };

  // ── Helpers ────────────────────────────────────────────────────────────────

  const numInput = (idx: number, field: OccupancyField, val: number) => (
    <input
      type="number"
      step="0.0001"
      value={val}
      onChange={e => handleCellChange(idx, field, e.target.value)}
      onClick={e => e.stopPropagation()}
      style={{
        width: 78, height: 26, textAlign: 'right',
        fontFamily: 'monospace, monospace', fontSize: 11.5, fontWeight: 600,
        color: 'var(--text-main, #0f172a)',
        background: 'var(--surface, #ffffff)',
        border: '1px solid var(--border, #cbd5e1)',
        borderRadius: 3, padding: '0 4px',
      }}
    />
  );

  // Group header widths
  const COL_FIXED_W = 118; // px for Room Type / Rate Type
  const COL_SRC_W   = 110;
  const COL_SEA_W   = 110;
  const COL_OCC_W   = 82;  // Each occupancy column

  // ── JSX ────────────────────────────────────────────────────────────────────

  return (
    <div className="erp-page" style={{ background: 'var(--bg, #f8fafc)', minHeight: '100vh', display: 'flex', flexDirection: 'column' }}>

      {/* ── TOAST ── */}
      {toast && (
        <div className={`erp-toast ${toast.ok ? 'success' : 'error'}`}
          style={{ position: 'fixed', top: 20, right: 20, zIndex: 10100 }}>
          {toast.ok ? <CheckCircle2 size={16} /> : <AlertCircle size={16} />}
          <span>{toast.msg}</span>
        </div>
      )}

      {/* ── HEADER ── */}
      <header style={{
        padding: '16px 22px 12px 22px',
        display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start',
        background: 'var(--surface, #ffffff)',
        borderBottom: '1px solid var(--border, #e2e8f0)',
      }}>
        <div>
          <h1 style={{ margin: 0, fontSize: 18, fontWeight: 700, color: 'var(--text-main, #0f172a)', letterSpacing: '-0.02em' }}>
            Non Linear Room Charge
          </h1>
          <p style={{ margin: '3px 0 0 0', fontSize: 12.5, color: 'var(--text-sub, #64748b)' }}>
            You can define Tariff, Seasonal Tariff, Tariff for Company, etc.
          </p>
        </div>
        <div style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
          <svg width="38" height="38" viewBox="0 0 48 48" fill="none" xmlns="http://www.w3.org/2000/svg" aria-label="Brand Emblem">
            <path d="M12 24C12 17.3726 17.3726 12 24 12C28.2 12 31.8 14.1 33.9 17.4" stroke="#eab308" strokeWidth="4.5" strokeLinecap="round" />
            <path d="M36 24C36 30.6274 30.6274 36 24 36C19.8 36 16.2 33.9 14.1 30.6" stroke="#0284c7" strokeWidth="4.5" strokeLinecap="round" />
          </svg>
        </div>
      </header>

      {/* ── TABS ── */}
      <div style={{ display: 'flex', padding: '10px 22px 0 22px', background: 'var(--bg, #f8fafc)', gap: 4 }}>
        {(['WEEKDAY', 'WEEKEND'] as const).map(tab => (
          <button
            key={tab}
            type="button"
            onClick={() => { setActiveTab(tab); setSelectedRowKey(null); }}
            style={{
              padding: '8px 20px', fontSize: 13,
              fontWeight: activeTab === tab ? 700 : 500,
              borderTopLeftRadius: 6, borderTopRightRadius: 6,
              border: '1px solid var(--border, #cbd5e1)',
              borderBottom: activeTab === tab ? '1px solid var(--surface, #ffffff)' : '1px solid var(--border, #cbd5e1)',
              background: activeTab === tab ? 'var(--surface, #ffffff)' : 'var(--border-subtle, #f1f5f9)',
              color: activeTab === tab ? 'var(--text-main, #0f172a)' : 'var(--text-sub, #64748b)',
              cursor: 'pointer', marginBottom: -1,
              zIndex: activeTab === tab ? 2 : 1,
              transition: 'all 0.15s ease',
            }}
          >
            {tab === 'WEEKDAY' ? 'Weekday Rates' : 'Weekend Rates'}
          </button>
        ))}
      </div>

      {/* ── MAIN CARD ── */}
      <div style={{
        margin: '0 22px 18px 22px',
        background: 'var(--surface, #ffffff)',
        border: '1px solid var(--border, #cbd5e1)',
        borderRadius: '0 8px 8px 8px',
        boxShadow: '0 2px 6px rgba(0,0,0,0.03)',
        display: 'flex', flexDirection: 'column', flex: 1, overflow: 'hidden',
      }}>

        {/* ── FILTER PANEL ── */}
        <div style={{ padding: '12px 16px', borderBottom: '1px solid var(--border, #e2e8f0)' }}>
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 10 }}>
            <h2 style={{ margin: 0, fontSize: 13.5, fontWeight: 700, color: 'var(--text-main, #0f172a)' }}>
              {activeTab === 'WEEKDAY' ? 'Weekday Rates' : 'Weekend Rates'}
            </h2>
            <label style={{ display: 'inline-flex', alignItems: 'center', gap: 8, fontSize: 12.5, fontWeight: 500, color: 'var(--text-main, #0f172a)', cursor: 'pointer', userSelect: 'none' }}>
              <span>Tariff Inclusive Tax</span>
              <input type="checkbox" checked={isInclusiveTax} onChange={e => setIsInclusiveTax(e.target.checked)}
                style={{ width: 16, height: 16, accentColor: 'var(--brand, #2563eb)', cursor: 'pointer' }} />
            </label>
          </div>

          <div style={{ display: 'grid', gridTemplateColumns: 'minmax(130px,1fr) minmax(130px,1fr) minmax(130px,1fr) minmax(130px,1fr) auto', gap: 12, alignItems: 'flex-end' }}>
            {/* Room Type */}
            <div className="erp-field">
              <label style={{ fontSize: 11.5, fontWeight: 600, color: 'var(--text-sub)', marginBottom: 4, display: 'block' }}>Room Type</label>
              <select className="erp-select" value={selectedRoomType} onChange={e => setSelectedRoomType(e.target.value)} style={{ height: 32, fontSize: 12, width: '100%' }}>
                <option value="all">-- All --</option>
                {roomTypes.map(rt => <option key={rt.id} value={rt.id}>{rt.name}</option>)}
              </select>
            </div>
            {/* Rate Type */}
            <div className="erp-field">
              <label style={{ fontSize: 11.5, fontWeight: 600, color: 'var(--text-sub)', marginBottom: 4, display: 'block' }}>Rate Type</label>
              <select className="erp-select" value={selectedRateType} onChange={e => setSelectedRateType(e.target.value)} style={{ height: 32, fontSize: 12, width: '100%' }}>
                <option value="all">-- All --</option>
                {rateTypes.map(r => <option key={r.id} value={r.id}>{r.name}</option>)}
              </select>
            </div>
            {/* Business Source */}
            <div className="erp-field">
              <label style={{ fontSize: 11.5, fontWeight: 600, color: 'var(--text-sub)', marginBottom: 4, display: 'block' }}>Business Source</label>
              <select className="erp-select" value={selectedSource} onChange={e => setSelectedSource(e.target.value)} style={{ height: 32, fontSize: 12, width: '100%' }}>
                <option value="na">--N/A--</option>
                <option value="all">-- All Sources --</option>
                {sources.map(s => <option key={s.id} value={s.id}>{s.name}</option>)}
              </select>
            </div>
            {/* Season */}
            <div className="erp-field">
              <label style={{ fontSize: 11.5, fontWeight: 600, color: 'var(--text-sub)', marginBottom: 4, display: 'block' }}>Season</label>
              <select className="erp-select" value={selectedSeason} onChange={e => setSelectedSeason(e.target.value)} style={{ height: 32, fontSize: 12, width: '100%' }}>
                <option value="all">-- ALL --</option>
                {seasons.map(s => <option key={s.id} value={s.id}>{s.name}</option>)}
              </select>
            </div>
            {/* Get Tariff */}
            <div>
              <button type="button" className="erp-btn" onClick={() => loadCharges(activeTab)} disabled={loading}
                style={{ height: 32, padding: '0 16px', fontWeight: 600, fontSize: 12.5, display: 'inline-flex', alignItems: 'center', gap: 6, background: 'var(--surface-hover, #f1f5f9)', border: '1px solid var(--border-strong, #cbd5e1)', color: 'var(--text-main, #0f172a)', boxShadow: '0 1px 2px rgba(0,0,0,0.05)' }}>
                {loading ? <RefreshCw size={13} className="animate-spin" /> : null}
                <span>Get Tariff</span>
              </button>
            </div>
          </div>
        </div>

        {/* ── MATRIX TABLE (horizontally scrollable) ── */}
        <div style={{ flex: 1, overflowX: 'auto', overflowY: 'auto', position: 'relative', background: 'var(--surface, #ffffff)', borderBottom: '1px solid var(--border, #e2e8f0)', minHeight: 320 }}>
          <table style={{ borderCollapse: 'collapse', minWidth: COL_FIXED_W * 2 + COL_SRC_W + COL_SEA_W + COL_OCC_W * 10 }}>
            <thead>
              {/* Group header row */}
              <tr style={{ background: 'var(--bg-main, #f1f5f9)' }}>
                <th colSpan={4} style={{ padding: '5px 12px', fontSize: 11, fontWeight: 700, color: 'var(--text-sub)', textAlign: 'left', borderBottom: '1px solid var(--border, #cbd5e1)', position: 'sticky', top: 0, zIndex: 11, background: 'var(--bg-main, #f1f5f9)', borderRight: '2px solid var(--border, #cbd5e1)' }}>
                  Identitas
                </th>
                <th colSpan={4} style={{ padding: '5px 12px', fontSize: 11, fontWeight: 700, color: '#1d4ed8', textAlign: 'center', background: 'rgba(37,99,235,0.06)', borderBottom: '1px solid var(--border, #cbd5e1)', position: 'sticky', top: 0, zIndex: 11, borderRight: '1px solid #c7d2fe' }}>
                  👤 Occupancy Adults
                </th>
                <th colSpan={4} style={{ padding: '5px 12px', fontSize: 11, fontWeight: 700, color: '#15803d', textAlign: 'center', background: 'rgba(22,163,74,0.06)', borderBottom: '1px solid var(--border, #cbd5e1)', position: 'sticky', top: 0, zIndex: 11, borderRight: '1px solid #bbf7d0' }}>
                  🧒 Occupancy Children
                </th>
                <th colSpan={2} style={{ padding: '5px 12px', fontSize: 11, fontWeight: 700, color: '#b45309', textAlign: 'center', background: 'rgba(234,179,8,0.06)', borderBottom: '1px solid var(--border, #cbd5e1)', position: 'sticky', top: 0, zIndex: 11 }}>
                  Extra Pax
                </th>
              </tr>
              {/* Column header row */}
              <tr style={{ background: 'var(--bg-main, #f8fafc)', borderBottom: '2px solid var(--border, #cbd5e1)' }}>
                {/* Fixed identity columns */}
                {[
                  { label: 'Room Type', w: COL_FIXED_W },
                  { label: 'Rate Type', w: COL_FIXED_W },
                  { label: 'Source',    w: COL_SRC_W   },
                  { label: 'Season',    w: COL_SEA_W   },
                ].map((col, i) => (
                  <th key={col.label} style={{
                    width: col.w, minWidth: col.w, textAlign: 'left',
                    padding: '7px 10px', fontSize: 11.5, fontWeight: 700,
                    color: 'var(--text-sub, #475569)',
                    position: 'sticky', top: 27, zIndex: 10, background: 'var(--bg-main, #f8fafc)',
                    borderRight: i === 3 ? '2px solid var(--border, #cbd5e1)' : undefined,
                  }}>{col.label}</th>
                ))}
                {/* Occupancy adult columns */}
                {(['rate_1_adult','rate_2_adults','rate_3_adults','rate_4_adults'] as const).map((f, i) => (
                  <th key={f} style={{
                    width: COL_OCC_W, minWidth: COL_OCC_W, textAlign: 'right',
                    padding: '7px 8px', fontSize: 11.5, fontWeight: 700,
                    color: '#1d4ed8',
                    position: 'sticky', top: 27, zIndex: 10,
                    background: 'rgba(37,99,235,0.04)',
                    borderRight: i === 3 ? '1px solid #c7d2fe' : undefined,
                  }}>
                    {i + 1} Adult{i > 0 ? 's' : ''}
                  </th>
                ))}
                {/* Occupancy child columns */}
                {(['rate_1_child','rate_2_children','rate_3_children','rate_4_children'] as const).map((f, i) => (
                  <th key={f} style={{
                    width: COL_OCC_W, minWidth: COL_OCC_W, textAlign: 'right',
                    padding: '7px 8px', fontSize: 11.5, fontWeight: 700,
                    color: '#15803d',
                    position: 'sticky', top: 27, zIndex: 10,
                    background: 'rgba(22,163,74,0.04)',
                    borderRight: i === 3 ? '1px solid #bbf7d0' : undefined,
                  }}>
                    {i === 0 ? '1 Child' : `${i + 1} Children`}
                  </th>
                ))}
                {/* Extra columns */}
                <th style={{ width: COL_OCC_W, minWidth: COL_OCC_W, textAlign: 'right', padding: '7px 8px', fontSize: 11.5, fontWeight: 700, color: '#b45309', position: 'sticky', top: 27, zIndex: 10, background: 'rgba(234,179,8,0.04)' }}>Extra Adult</th>
                <th style={{ width: COL_OCC_W, minWidth: COL_OCC_W, textAlign: 'right', padding: '7px 8px', fontSize: 11.5, fontWeight: 700, color: '#b45309', position: 'sticky', top: 27, zIndex: 10, background: 'rgba(234,179,8,0.04)' }}>Extra Child</th>
              </tr>
            </thead>
            <tbody>
              {filteredCharges.length === 0 ? (
                <tr>
                  <td colSpan={14} style={{ textAlign: 'center', padding: '40px 16px', color: 'var(--text-muted)' }}>
                    Tidak ada kombinasi tarif yang sesuai dengan kriteria filter.
                  </td>
                </tr>
              ) : (
                filteredCharges.map((row, idx) => {
                  const rowKey = `${row.room_type_id}-${row.rate_type_id}`;
                  const isSelected = selectedRowKey === rowKey;
                  const isZebra = idx % 2 === 1;
                  const rowBg = isSelected
                    ? 'rgba(37, 99, 235, 0.07)'
                    : isZebra ? 'var(--surface-hover, #f8fafc)' : 'var(--surface, #ffffff)';

                  return (
                    <tr key={`${rowKey}-${idx}`}
                      onClick={() => setSelectedRowKey(rowKey)}
                      style={{ background: rowBg, borderBottom: '1px solid var(--border-subtle, #f1f5f9)', cursor: 'pointer', transition: 'background-color 0.12s ease' }}
                    >
                      {/* Room Type */}
                      <td style={{ padding: '5px 10px', fontSize: 12.5, fontWeight: 600, color: isSelected ? '#1e293b' : 'var(--text-main, #0f172a)', background: isSelected ? 'rgba(37,99,235,0.12)' : 'transparent', borderRight: undefined }}>
                        {row.room_type_name}
                      </td>
                      {/* Rate Type */}
                      <td style={{ padding: '5px 10px', fontSize: 12, color: 'var(--text-main)' }}>
                        {row.rate_type_name}
                      </td>
                      {/* Source */}
                      <td style={{ padding: '3px 6px', borderRight: undefined }}>
                        <select className="erp-select" value={row.business_source_id || ''} onClick={e => e.stopPropagation()}
                          onChange={e => {
                            const updated = [...currentCharges];
                            const target = filteredCharges[idx];
                            const ri = updated.findIndex(r => r.room_type_id === target.room_type_id && r.rate_type_id === target.rate_type_id && r.business_source_id === target.business_source_id && r.season_id === target.season_id);
                            if (ri !== -1) { updated[ri].business_source_id = e.target.value || null; updated[ri].business_source_name = sources.find(s => s.id === e.target.value)?.name || ''; }
                            if (activeTab === 'WEEKDAY') setWeekdayCharges(updated); else setWeekendCharges(updated);
                          }}
                          style={{ height: 26, fontSize: 11, border: '1px solid transparent', background: 'transparent', padding: '0 2px', cursor: 'pointer', width: COL_SRC_W - 12 }}>
                          <option value="">--</option>
                          {sources.map(s => <option key={s.id} value={s.id}>{s.name}</option>)}
                        </select>
                      </td>
                      {/* Season */}
                      <td style={{ padding: '3px 6px', borderRight: '2px solid var(--border, #cbd5e1)' }}>
                        <select className="erp-select" value={row.season_id || ''} onClick={e => e.stopPropagation()}
                          onChange={e => {
                            const updated = [...currentCharges];
                            const target = filteredCharges[idx];
                            const ri = updated.findIndex(r => r.room_type_id === target.room_type_id && r.rate_type_id === target.rate_type_id && r.business_source_id === target.business_source_id && r.season_id === target.season_id);
                            if (ri !== -1) { updated[ri].season_id = e.target.value || null; updated[ri].season_name = seasons.find(s => s.id === e.target.value)?.name || ''; }
                            if (activeTab === 'WEEKDAY') setWeekdayCharges(updated); else setWeekendCharges(updated);
                          }}
                          style={{ height: 26, fontSize: 11, border: '1px solid transparent', background: 'transparent', padding: '0 2px', cursor: 'pointer', width: COL_SEA_W - 12 }}>
                          <option value="">--</option>
                          {seasons.map(s => <option key={s.id} value={s.id}>{s.name}</option>)}
                        </select>
                      </td>

                      {/* Occupancy adult inputs */}
                      <td style={{ padding: '3px 4px', textAlign: 'right', background: 'rgba(37,99,235,0.02)' }}>{numInput(idx, 'rate_1_adult',   row.rate_1_adult)}</td>
                      <td style={{ padding: '3px 4px', textAlign: 'right', background: 'rgba(37,99,235,0.02)' }}>{numInput(idx, 'rate_2_adults',  row.rate_2_adults)}</td>
                      <td style={{ padding: '3px 4px', textAlign: 'right', background: 'rgba(37,99,235,0.02)' }}>{numInput(idx, 'rate_3_adults',  row.rate_3_adults)}</td>
                      <td style={{ padding: '3px 4px', textAlign: 'right', background: 'rgba(37,99,235,0.02)', borderRight: '1px solid #c7d2fe' }}>{numInput(idx, 'rate_4_adults',  row.rate_4_adults)}</td>

                      {/* Occupancy child inputs */}
                      <td style={{ padding: '3px 4px', textAlign: 'right', background: 'rgba(22,163,74,0.02)' }}>{numInput(idx, 'rate_1_child',    row.rate_1_child)}</td>
                      <td style={{ padding: '3px 4px', textAlign: 'right', background: 'rgba(22,163,74,0.02)' }}>{numInput(idx, 'rate_2_children', row.rate_2_children)}</td>
                      <td style={{ padding: '3px 4px', textAlign: 'right', background: 'rgba(22,163,74,0.02)' }}>{numInput(idx, 'rate_3_children', row.rate_3_children)}</td>
                      <td style={{ padding: '3px 4px', textAlign: 'right', background: 'rgba(22,163,74,0.02)', borderRight: '1px solid #bbf7d0' }}>{numInput(idx, 'rate_4_children', row.rate_4_children)}</td>

                      {/* Extra pax */}
                      <td style={{ padding: '3px 4px', textAlign: 'right', background: 'rgba(234,179,8,0.03)' }}>{numInput(idx, 'extra_adult', row.extra_adult)}</td>
                      <td style={{ padding: '3px 4px', textAlign: 'right', background: 'rgba(234,179,8,0.03)' }}>{numInput(idx, 'extra_child',  row.extra_child)}</td>
                    </tr>
                  );
                })
              )}
            </tbody>
          </table>
        </div>

        {/* ── COPY RATES LINK ── */}
        <div style={{ padding: '8px 16px', display: 'flex', justifyContent: 'flex-end', alignItems: 'center', background: 'var(--surface, #ffffff)', borderBottom: '1px solid var(--border, #e2e8f0)' }}>
          <button type="button" onClick={handleCopyRates}
            style={{ fontSize: 12, fontWeight: 600, color: 'var(--brand, #2563eb)', textDecoration: 'underline', cursor: 'pointer', display: 'inline-flex', alignItems: 'center', gap: 4, padding: '2px 6px' }}>
            <ArrowRightLeft size={12} />
            <span>{activeTab === 'WEEKDAY' ? 'Copy WeekEnd Rates' : 'Copy WeekDay Rates'}</span>
          </button>
        </div>
      </div>

      {/* ── STICKY BOTTOM TOOLBAR ── */}
      <footer style={{
        position: 'sticky', bottom: 0, zIndex: 20,
        padding: '10px 22px',
        background: 'var(--surface, #ffffff)',
        borderTop: '1px solid var(--border, #cbd5e1)',
        display: 'flex', justifyContent: 'space-between', alignItems: 'center',
        boxShadow: '0 -2px 8px rgba(0,0,0,0.04)',
      }}>
        {/* Bulk Rate */}
        <div>
          <button type="button" className="erp-btn" onClick={() => setShowBulkModal(true)}
            style={{ height: 34, padding: '0 16px', fontSize: 12.5, fontWeight: 600, display: 'inline-flex', alignItems: 'center', gap: 8, background: 'var(--surface-hover, #f1f5f9)', border: '1px solid var(--border-strong, #cbd5e1)', borderRadius: 4, color: 'var(--text-main, #0f172a)' }}>
            <Percent size={14} /><span>Bulk Rate</span><ChevronDown size={14} />
          </button>
        </div>

        <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
          {/* Export Rate */}
          <div style={{ position: 'relative' }} ref={exportMenuRef}>
            <button type="button" className="erp-btn" onClick={() => setShowExportMenu(p => !p)}
              style={{ height: 34, padding: '0 14px', fontSize: 12.5, fontWeight: 600, display: 'inline-flex', alignItems: 'center', gap: 6, background: 'var(--surface-hover, #f1f5f9)', border: '1px solid var(--border-strong, #cbd5e1)', borderRadius: 4, color: 'var(--text-main, #0f172a)' }}>
              <Download size={13} /><span>Export Rate</span><ChevronDown size={14} />
            </button>
            {showExportMenu && (
              <div style={{ position: 'absolute', bottom: '100%', right: 0, marginBottom: 6, width: 175, background: 'var(--surface)', border: '1px solid var(--border)', borderRadius: 6, boxShadow: '0 8px 24px rgba(0,0,0,0.15)', zIndex: 100, padding: '4px 0' }}>
                {[
                  { icon: <FileSpreadsheet size={14} color="#16a34a" />, label: 'Ekspor ke CSV', action: handleExportCSV },
                  { icon: <FileText size={14} color="#0284c7" />, label: 'Cetak / PDF', action: () => { window.print(); setShowExportMenu(false); } },
                ].map(item => (
                  <button key={item.label} type="button" onClick={item.action}
                    style={{ width: '100%', padding: '8px 12px', display: 'flex', alignItems: 'center', gap: 8, fontSize: 12, color: 'var(--text-main)', background: 'none', border: 'none', cursor: 'pointer', textAlign: 'left' }}
                    onMouseEnter={e => (e.currentTarget.style.background = 'var(--surface-hover, #f1f5f9)')}
                    onMouseLeave={e => (e.currentTarget.style.background = 'none')}>
                    {item.icon}<span>{item.label}</span>
                  </button>
                ))}
              </div>
            )}
          </div>

          {/* Import Rate */}
          <div style={{ position: 'relative' }} ref={importMenuRef}>
            <input type="file" ref={fileInputRef} accept=".csv" style={{ display: 'none' }} onChange={handleFileImport} />
            <button type="button" className="erp-btn" onClick={() => setShowImportMenu(p => !p)}
              style={{ height: 34, padding: '0 14px', fontSize: 12.5, fontWeight: 600, display: 'inline-flex', alignItems: 'center', gap: 6, background: 'var(--surface-hover, #f1f5f9)', border: '1px solid var(--border-strong, #cbd5e1)', borderRadius: 4, color: 'var(--text-main, #0f172a)' }}>
              <Upload size={13} /><span>Import Rate</span><ChevronDown size={14} />
            </button>
            {showImportMenu && (
              <div style={{ position: 'absolute', bottom: '100%', right: 0, marginBottom: 6, width: 195, background: 'var(--surface)', border: '1px solid var(--border)', borderRadius: 6, boxShadow: '0 8px 24px rgba(0,0,0,0.15)', zIndex: 100, padding: '4px 0' }}>
                {[
                  { icon: <Upload size={14} color="var(--brand)" />, label: 'Unggah File CSV', action: () => fileInputRef.current?.click() },
                  { icon: <Download size={14} color="var(--text-sub)" />, label: 'Unduh Template CSV', action: handleExportCSV },
                ].map(item => (
                  <button key={item.label} type="button" onClick={item.action}
                    style={{ width: '100%', padding: '8px 12px', display: 'flex', alignItems: 'center', gap: 8, fontSize: 12, color: 'var(--text-main)', background: 'none', border: 'none', cursor: 'pointer', textAlign: 'left' }}
                    onMouseEnter={e => (e.currentTarget.style.background = 'var(--surface-hover, #f1f5f9)')}
                    onMouseLeave={e => (e.currentTarget.style.background = 'none')}>
                    {item.icon}<span>{item.label}</span>
                  </button>
                ))}
              </div>
            )}
          </div>

          {/* Save */}
          <button type="button" className="erp-btn erp-btn-primary" onClick={handleSaveAll} disabled={saving}
            style={{ height: 34, padding: '0 20px', fontSize: 12.5, fontWeight: 600, display: 'inline-flex', alignItems: 'center', gap: 6, borderRadius: 4 }}>
            {saving ? <RefreshCw size={14} className="animate-spin" /> : <Save size={14} />}
            <span>{saving ? 'Menyimpan...' : 'Save'}</span>
          </button>

          {/* Close */}
          <button type="button" className="erp-btn" onClick={() => router.push('/hotel/configuration/property-info')}
            style={{ height: 34, padding: '0 18px', fontSize: 12.5, fontWeight: 600, background: 'var(--surface-hover, #f1f5f9)', border: '1px solid var(--border-strong, #cbd5e1)', borderRadius: 4, color: 'var(--text-main, #0f172a)' }}>
            Close
          </button>
        </div>
      </footer>

      {/* ── BULK RATE MODAL ── */}
      {showBulkModal && (
        <div className="erp-overlay" onClick={() => setShowBulkModal(false)}>
          <div className="erp-modal" style={{ maxWidth: 460 }} onClick={e => e.stopPropagation()}>
            <div className="erp-modal-header" style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
              <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                <Percent size={18} color="var(--brand, #2563eb)" />
                <h3 style={{ margin: 0, fontSize: 15, fontWeight: 700 }}>
                  Bulk Rate Update ({activeTab === 'WEEKDAY' ? 'Weekday' : 'Weekend'})
                </h3>
              </div>
              <button type="button" className="erp-modal-close" onClick={() => setShowBulkModal(false)} title="Tutup Modal">
                <X size={16} />
              </button>
            </div>

            <div className="erp-modal-body" style={{ display: 'flex', flexDirection: 'column', gap: 14 }}>
              <p style={{ margin: 0, fontSize: 12, color: 'var(--text-sub)' }}>
                Perbarui nilai tarif okupansi secara massal ke seluruh baris yang dipilih.
              </p>

              <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 10 }}>
                <div className="erp-field">
                  <label className="erp-label">Arah Penyesuaian</label>
                  <select className="erp-select" value={bulkDir} onChange={e => setBulkDir(e.target.value as any)}>
                    <option value="increase">Naikkan (+)</option>
                    <option value="decrease">Turunkan (-)</option>
                  </select>
                </div>
                <div className="erp-field">
                  <label className="erp-label">Metode Penyesuaian</label>
                  <select className="erp-select" value={bulkAdjType} onChange={e => setBulkAdjType(e.target.value as any)}>
                    <option value="percent">Persentase (%)</option>
                    <option value="nominal">Nominal Satuan</option>
                  </select>
                </div>
              </div>

              <div className="erp-field">
                <label className="erp-label">{bulkAdjType === 'percent' ? 'Nilai Persentase (%)' : 'Nilai Nominal'}</label>
                <input type="number" step="0.01" className="erp-input" value={bulkValue}
                  onChange={e => setBulkValue(parseFloat(e.target.value) || 0)}
                  placeholder={bulkAdjType === 'percent' ? 'Contoh: 10' : 'Contoh: 25.0000'} />
              </div>

              <div className="erp-field">
                <label className="erp-label">Kolom Sasaran Okupansi</label>
                <select className="erp-select" value={bulkTarget} onChange={e => setBulkTarget(e.target.value as any)}>
                  <option value="all">Semua Kolom (Adult + Child + Extra)</option>
                  <option value="adults">Kolom Dewasa Saja (1–4 Adults)</option>
                  <option value="children">Kolom Anak Saja (1–4 Children)</option>
                  <option value="extra">Extra Pax Saja (Extra Adult & Child)</option>
                </select>
              </div>

              <div className="erp-field">
                <label className="erp-label">Lingkup Penerapan</label>
                <select className="erp-select" value={bulkScope} onChange={e => setBulkScope(e.target.value as any)}>
                  <option value="all">Seluruh Baris Grid ({currentCharges.length} kombinasi)</option>
                  <option value="filtered">Hanya Baris Hasil Filter ({filteredCharges.length} kombinasi)</option>
                  <option value="selected" disabled={!selectedRowKey}>
                    Hanya Baris Terpilih {selectedRowKey ? '' : '(Klik salah satu baris terlebih dahulu)'}
                  </option>
                </select>
              </div>
            </div>

            <div className="erp-modal-footer">
              <button type="button" className="erp-btn erp-btn-secondary" onClick={() => setShowBulkModal(false)}>Batal</button>
              <button type="button" className="erp-btn erp-btn-primary" onClick={handleApplyBulk}>Terapkan Bulk Rate</button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

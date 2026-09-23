'use client';

import React, { useState, useEffect, useMemo, useRef } from 'react';
import { useRouter } from 'next/navigation';
import { 
  ChevronDown, Save, X, Download, Upload, Percent, 
  CheckCircle2, AlertCircle, RefreshCw, Layers, DollarSign,
  ArrowRightLeft, FileSpreadsheet, FileText, Check
} from 'lucide-react';
import { dataApi as api } from '@/lib/dataApi';

interface TariffRow {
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
  tariff: number;
  extra_adult: number;
  extra_child: number;
  is_inclusive_tax: boolean;
}

interface SelectOption {
  id: string;
  name: string;
  code?: string;
}

export default function LinearTariffPage() {
  const router = useRouter();

  // Active Day Category Tab
  const [activeTab, setActiveTab] = useState<'WEEKDAY' | 'WEEKEND'>('WEEKDAY');

  // Filter criteria states
  const [selectedRoomType, setSelectedRoomType] = useState<string>('all');
  const [selectedRateType, setSelectedRateType] = useState<string>('all');
  const [selectedSource, setSelectedSource] = useState<string>('na');
  const [selectedSeason, setSelectedSeason] = useState<string>('all');
  const [isInclusiveTax, setIsInclusiveTax] = useState<boolean>(true);

  // Data states
  const [roomTypes, setRoomTypes] = useState<SelectOption[]>([]);
  const [rateTypes, setRateTypes] = useState<SelectOption[]>([]);
  const [sources, setSources] = useState<SelectOption[]>([]);
  const [seasons, setSeasons] = useState<SelectOption[]>([]);

  // Matrices per day category
  const [weekdayTariffs, setWeekdayTariffs] = useState<TariffRow[]>([]);
  const [weekendTariffs, setWeekendTariffs] = useState<TariffRow[]>([]);

  // Selected row index for active highlight
  const [selectedRowKey, setSelectedRowKey] = useState<string | null>(null);

  // UI state
  const [loading, setLoading] = useState<boolean>(false);
  const [saving, setSaving] = useState<boolean>(false);
  const [toast, setToast] = useState<{ msg: string; ok: boolean } | null>(null);

  // Dropdown states for toolbar
  const [showBulkModal, setShowBulkModal] = useState<boolean>(false);
  const [showExportMenu, setShowExportMenu] = useState<boolean>(false);
  const [showImportMenu, setShowImportMenu] = useState<boolean>(false);

  // Bulk rate modal form state
  const [bulkAdjustmentType, setBulkAdjustmentType] = useState<'percent' | 'nominal'>('percent');
  const [bulkDirection, setBulkDirection] = useState<'increase' | 'decrease'>('increase');
  const [bulkValue, setBulkValue] = useState<number>(10);
  const [bulkTargetField, setBulkTargetField] = useState<'all' | 'tariff' | 'extra_adult' | 'extra_child'>('all');
  const [bulkScope, setBulkScope] = useState<'all' | 'selected' | 'filtered'>('all');

  const fileInputRef = useRef<HTMLInputElement>(null);
  const exportMenuRef = useRef<HTMLDivElement>(null);
  const importMenuRef = useRef<HTMLDivElement>(null);

  const notify = (msg: string, ok = true) => {
    setToast({ msg, ok });
    setTimeout(() => setToast(null), 3500);
  };

  // Close menus when clicking outside
  useEffect(() => {
    const handleClickOutside = (e: MouseEvent) => {
      if (exportMenuRef.current && !exportMenuRef.current.contains(e.target as Node)) {
        setShowExportMenu(false);
      }
      if (importMenuRef.current && !importMenuRef.current.contains(e.target as Node)) {
        setShowImportMenu(false);
      }
    };
    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, []);

  // Fetch matrix data from backend
  const loadTariffs = async (dayCategory: 'WEEKDAY' | 'WEEKEND') => {
    setLoading(true);
    try {
      const params = new URLSearchParams({
        day_category: dayCategory,
        room_type_id: selectedRoomType,
        rate_type_id: selectedRateType,
        business_source_id: selectedSource,
        season_id: selectedSeason,
      });

      const res = await api.get(`/hotel/linear-tariffs?${params.toString()}`);
      if (res && res.tariffs) {
        if (dayCategory === 'WEEKDAY') {
          setWeekdayTariffs(res.tariffs);
        } else {
          setWeekendTariffs(res.tariffs);
        }

        if (res.room_types && res.room_types.length > 0) {
          setRoomTypes(res.room_types);
        }
        if (res.rate_types && res.rate_types.length > 0) {
          setRateTypes(res.rate_types);
        }
        if (res.sources && res.sources.length > 0) {
          setSources(res.sources);
        }
        if (res.seasons && res.seasons.length > 0) {
          setSeasons(res.seasons);
        }
        if (res.is_inclusive_tax !== undefined) {
          setIsInclusiveTax(Boolean(res.is_inclusive_tax));
        }
      }
    } catch (err: any) {
      console.warn('Could not fetch from /hotel/linear-tariffs, using fallback master data:', err);
      // Fallback baseline generator matching reference
      generateFallbackMatrix(dayCategory);
    } finally {
      setLoading(false);
    }
  };

  const generateFallbackMatrix = (dayCategory: 'WEEKDAY' | 'WEEKEND') => {
    const fallbackRooms: SelectOption[] = [
      { id: '1', name: 'Twins', code: 'TWN' },
      { id: '2', name: 'Super Deluxe', code: 'SDX' },
      { id: '3', name: 'Presidential', code: 'PRE' },
      { id: '4', name: 'King Suite', code: 'KNG' },
    ];
    const fallbackRates: SelectOption[] = [
      { id: '1', name: 'Daily', code: 'DLY' },
      { id: '2', name: 'Weekend', code: 'WKND' },
      { id: '3', name: 'American Plan', code: 'AP' },
    ];
    const fallbackSources: SelectOption[] = [
      { id: '1', name: 'OTA Marketplace' },
      { id: '2', name: 'Corporate Account' },
      { id: '3', name: 'Direct Guest' }
    ];
    const fallbackSeasons: SelectOption[] = [
      { id: '1', name: 'Regular Season' },
      { id: '2', name: 'Peak Season' },
      { id: '3', name: 'Low Season' }
    ];

    setRoomTypes(fallbackRooms);
    setRateTypes(fallbackRates);
    setSources(fallbackSources);
    setSeasons(fallbackSeasons);

    const baseTable: Record<string, Record<string, [number, number, number]>> = {
      'Twins': {
        'Daily': [212.0000, 79.5000, 15.9000],
        'Weekend': [238.5000, 84.8000, 21.2000],
        'American Plan': [275.6000, 84.8000, 21.2000],
      },
      'Super Deluxe': {
        'Daily': [291.5000, 95.4000, 21.2000],
        'Weekend': [296.8000, 95.4000, 21.2000],
        'American Plan': [339.2000, 106.0000, 31.8000],
      },
      'Presidential': {
        'Daily': [344.5000, 106.0000, 26.5000],
        'Weekend': [360.4000, 116.6000, 31.8000],
        'American Plan': [402.8000, 132.5000, 42.4000],
      },
      'King Suite': {
        'Daily': [503.5000, 132.5000, 42.4000],
        'Weekend': [514.1000, 137.8000, 53.0000],
        'American Plan': [556.5000, 148.4000, 63.6000],
      },
    };

    const rows: TariffRow[] = [];
    fallbackRates.forEach(rate => {
      fallbackRooms.forEach(room => {
        const [baseT, baseA, baseC] = baseTable[room.name]?.[rate.name] || [250.0000, 80.0000, 20.0000];
        const mult = dayCategory === 'WEEKEND' ? 1.08 : 1.0;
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
          tariff: Number((baseT * mult).toFixed(4)),
          extra_adult: Number((baseA * mult).toFixed(4)),
          extra_child: Number((baseC * mult).toFixed(4)),
          is_inclusive_tax: true,
        });
      });
    });

    if (dayCategory === 'WEEKDAY') {
      setWeekdayTariffs(rows);
    } else {
      setWeekendTariffs(rows);
    }
  };

  // Initial load
  useEffect(() => {
    loadTariffs('WEEKDAY');
    loadTariffs('WEEKEND');
  }, []);

  // Filtered rows for active tab
  const currentTariffs = activeTab === 'WEEKDAY' ? weekdayTariffs : weekendTariffs;

  const filteredTariffs = useMemo(() => {
    return currentTariffs.filter(row => {
      if (selectedRoomType !== 'all' && row.room_type_id !== selectedRoomType) return false;
      if (selectedRateType !== 'all' && row.rate_type_id !== selectedRateType) return false;
      if (selectedSource !== 'all' && selectedSource !== 'na' && row.business_source_id !== selectedSource) return false;
      if (selectedSeason !== 'all' && row.season_id !== selectedSeason) return false;
      return true;
    });
  }, [currentTariffs, selectedRoomType, selectedRateType, selectedSource, selectedSeason]);

  // Update cell values in grid
  const handleCellChange = (
    index: number,
    field: 'tariff' | 'extra_adult' | 'extra_child' | 'business_source_id' | 'season_id',
    value: any
  ) => {
    const updated = [...currentTariffs];
    const targetRow = filteredTariffs[index];
    if (!targetRow) return;

    const realIndex = updated.findIndex(
      r => r.room_type_id === targetRow.room_type_id && 
           r.rate_type_id === targetRow.rate_type_id &&
           r.business_source_id === targetRow.business_source_id &&
           r.season_id === targetRow.season_id
    );

    if (realIndex !== -1) {
      if (field === 'tariff' || field === 'extra_adult' || field === 'extra_child') {
        const numVal = parseFloat(value);
        updated[realIndex][field] = isNaN(numVal) ? 0 : numVal;
      } else if (field === 'business_source_id') {
        updated[realIndex].business_source_id = value === '' ? null : value;
        const src = sources.find(s => s.id === value);
        updated[realIndex].business_source_name = src ? src.name : '';
      } else if (field === 'season_id') {
        updated[realIndex].season_id = value === '' ? null : value;
        const sea = seasons.find(s => s.id === value);
        updated[realIndex].season_name = sea ? sea.name : '';
      }

      if (activeTab === 'WEEKDAY') {
        setWeekdayTariffs(updated);
      } else {
        setWeekendTariffs(updated);
      }
    }
  };

  // Copy Rates between tabs
  const handleCopyRates = async () => {
    const fromTab = activeTab === 'WEEKDAY' ? 'WEEKEND' : 'WEEKDAY';
    const toTab = activeTab;

    try {
      await api.post('/hotel/linear-tariffs/copy', {
        from_day_category: fromTab,
        to_day_category: toTab,
      });
      notify(`Tarif berhasil disalin dari ${fromTab === 'WEEKEND' ? 'Weekend' : 'Weekday'} ke ${toTab === 'WEEKDAY' ? 'Weekday' : 'Weekend'}!`);
      loadTariffs(toTab);
    } catch (e: any) {
      // Local copy fallback
      const sourceList = fromTab === 'WEEKDAY' ? weekdayTariffs : weekendTariffs;
      const copied = sourceList.map(item => ({
        ...item,
        day_category: toTab,
      }));

      if (toTab === 'WEEKDAY') {
        setWeekdayTariffs(copied);
      } else {
        setWeekendTariffs(copied);
      }
      notify(`Tarif disalin dari ${fromTab} ke ${toTab}!`);
    }
  };

  // Save changes to database
  const handleSaveAll = async () => {
    setSaving(true);
    try {
      const payload = {
        day_category: activeTab,
        is_inclusive_tax: isInclusiveTax,
        tariffs: currentTariffs.map(t => ({
          ...t,
          is_inclusive_tax: isInclusiveTax,
        })),
      };

      await api.post('/hotel/linear-tariffs/batch', payload);
      notify(`Konfigurasi Room Tariff (${activeTab === 'WEEKDAY' ? 'Weekday' : 'Weekend'}) berhasil disimpan ke database!`);
      loadTariffs(activeTab);
    } catch (err: any) {
      notify(err?.message || 'Gagal menyimpan konfigurasi tarif', false);
    } finally {
      setSaving(false);
    }
  };

  // Apply Bulk Adjustment
  const handleApplyBulk = () => {
    const factor = bulkDirection === 'increase' ? 1 : -1;
    const adjustVal = (val: number) => {
      if (bulkAdjustmentType === 'percent') {
        const change = val * (bulkValue / 100) * factor;
        return Math.max(0, Number((val + change).toFixed(4)));
      } else {
        const change = bulkValue * factor;
        return Math.max(0, Number((val + change).toFixed(4)));
      }
    };

    const updated = currentTariffs.map(row => {
      const rowKey = `${row.room_type_id}-${row.rate_type_id}`;
      const isSelected = selectedRowKey === rowKey;
      const isFiltered = filteredTariffs.some(
        f => f.room_type_id === row.room_type_id && f.rate_type_id === row.rate_type_id
      );

      let shouldModify = false;
      if (bulkScope === 'all') shouldModify = true;
      if (bulkScope === 'selected' && isSelected) shouldModify = true;
      if (bulkScope === 'filtered' && isFiltered) shouldModify = true;

      if (!shouldModify) return row;

      const newRow = { ...row };
      if (bulkTargetField === 'all' || bulkTargetField === 'tariff') {
        newRow.tariff = adjustVal(newRow.tariff);
      }
      if (bulkTargetField === 'all' || bulkTargetField === 'extra_adult') {
        newRow.extra_adult = adjustVal(newRow.extra_adult);
      }
      if (bulkTargetField === 'all' || bulkTargetField === 'extra_child') {
        newRow.extra_child = adjustVal(newRow.extra_child);
      }
      return newRow;
    });

    if (activeTab === 'WEEKDAY') {
      setWeekdayTariffs(updated);
    } else {
      setWeekendTariffs(updated);
    }

    notify(`Pembaruan massal ${bulkAdjustmentType === 'percent' ? `${bulkValue}%` : `Rp ${bulkValue}`} berhasil diterapkan!`);
    setShowBulkModal(false);
  };

  // Export to CSV
  const handleExportCSV = () => {
    if (filteredTariffs.length === 0) {
      notify('Tidak ada data tarif untuk diekspor', false);
      return;
    }

    const headers = ['Day Category', 'Room Type', 'Rate Type', 'Source', 'Season', 'Tariff', 'Extra Adult', 'Extra Child', 'Tax Inclusive'];
    const rows = filteredTariffs.map(r => [
      r.day_category,
      `"${r.room_type_name}"`,
      `"${r.rate_type_name}"`,
      `"${r.business_source_name || ''}"`,
      `"${r.season_name || ''}"`,
      r.tariff.toFixed(4),
      r.extra_adult.toFixed(4),
      r.extra_child.toFixed(4),
      isInclusiveTax ? 'YES' : 'NO'
    ]);

    const csvContent = 'data:text/csv;charset=utf-8,' + [headers.join(','), ...rows.map(e => e.join(','))].join('\n');
    const encodedUri = encodeURI(csvContent);
    const link = document.createElement('a');
    link.setAttribute('href', encodedUri);
    link.setAttribute('download', `Room_Tariff_${activeTab}_${new Date().toISOString().slice(0, 10)}.csv`);
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    setShowExportMenu(false);
    notify(`Berhasil mengekspor tarif ${activeTab} ke file CSV!`);
  };

  // Import CSV handler
  const handleFileImport = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    const reader = new FileReader();
    reader.onload = (event) => {
      try {
        const text = event.target?.result as string;
        const lines = text.split('\n').map(l => l.trim()).filter(Boolean);
        if (lines.length < 2) {
          notify('Format file CSV kosong atau tidak sesuai', false);
          return;
        }

        const updated = [...currentTariffs];
        let importCount = 0;

        for (let i = 1; i < lines.length; i++) {
          const cols = lines[i].split(',').map(c => c.replace(/^"|"$/g, '').trim());
          if (cols.length >= 8) {
            const [ , rTypeName, rateTypeName, , , tVal, eaVal, ecVal ] = cols;
            const matchIndex = updated.findIndex(
              r => r.room_type_name.toLowerCase() === rTypeName.toLowerCase() &&
                   r.rate_type_name.toLowerCase() === rateTypeName.toLowerCase()
            );

            if (matchIndex !== -1) {
              if (!isNaN(parseFloat(tVal))) updated[matchIndex].tariff = parseFloat(tVal);
              if (!isNaN(parseFloat(eaVal))) updated[matchIndex].extra_adult = parseFloat(eaVal);
              if (!isNaN(parseFloat(ecVal))) updated[matchIndex].extra_child = parseFloat(ecVal);
              importCount++;
            }
          }
        }

        if (activeTab === 'WEEKDAY') {
          setWeekdayTariffs(updated);
        } else {
          setWeekendTariffs(updated);
        }

        notify(`Berhasil mengimpor ${importCount} baris tarif dari file!`);
      } catch (err) {
        notify('Gagal membaca file CSV', false);
      }
    };
    reader.readAsText(file);
    e.target.value = '';
    setShowImportMenu(false);
  };

  return (
    <div className="erp-page" style={{ background: 'var(--bg, #f8fafc)', minHeight: '100vh', display: 'flex', flexDirection: 'column' }}>
      {/* ── TOAST NOTIFICATION ── */}
      {toast && (
        <div className={`erp-toast ${toast.ok ? 'success' : 'error'}`} style={{ position: 'fixed', top: 20, right: 20, zIndex: 10100 }}>
          {toast.ok ? <CheckCircle2 size={16} /> : <AlertCircle size={16} />}
          <span>{toast.msg}</span>
        </div>
      )}

      {/* ── HEADER AREA (Matching Reference Image) ── */}
      <header style={{
        padding: '16px 22px 12px 22px',
        display: 'flex',
        justifyContent: 'space-between',
        alignItems: 'flex-start',
        background: 'var(--surface, #ffffff)',
        borderBottom: '1px solid var(--border, #e2e8f0)',
      }}>
        <div>
          <h1 style={{ margin: 0, fontSize: 18, fontWeight: 700, color: 'var(--text-main, #0f172a)', letterSpacing: '-0.02em' }}>
            Room Tariff
          </h1>
          <p style={{ margin: '3px 0 0 0', fontSize: 12.5, color: 'var(--text-sub, #64748b)' }}>
            You can define Tariff, Seasonal Tariff, Tariff for Company, etc.
          </p>
        </div>

        {/* Brand Emblem (Yellow & Blue Arc motif matching reference) */}
        <div style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
          <svg width="38" height="38" viewBox="0 0 48 48" fill="none" xmlns="http://www.w3.org/2000/svg" aria-label="Brand Emblem">
            <path d="M12 24C12 17.3726 17.3726 12 24 12C28.2 12 31.8 14.1 33.9 17.4" stroke="#eab308" strokeWidth="4.5" strokeLinecap="round" />
            <path d="M36 24C36 30.6274 30.6274 36 24 36C19.8 36 16.2 33.9 14.1 30.6" stroke="#0284c7" strokeWidth="4.5" strokeLinecap="round" />
          </svg>
        </div>
      </header>

      {/* ── TAB SELECTOR (Weekday Rates / Weekend Rates) ── */}
      <div style={{
        display: 'flex',
        padding: '10px 22px 0 22px',
        background: 'var(--bg, #f8fafc)',
        gap: 4,
      }}>
        <button
          type="button"
          onClick={() => { setActiveTab('WEEKDAY'); setSelectedRowKey(null); }}
          style={{
            padding: '8px 20px',
            fontSize: 13,
            fontWeight: activeTab === 'WEEKDAY' ? 700 : 500,
            borderTopLeftRadius: 6,
            borderTopRightRadius: 6,
            border: '1px solid var(--border, #cbd5e1)',
            borderBottom: activeTab === 'WEEKDAY' ? '1px solid var(--surface, #ffffff)' : '1px solid var(--border, #cbd5e1)',
            background: activeTab === 'WEEKDAY' ? 'var(--surface, #ffffff)' : 'var(--border-subtle, #f1f5f9)',
            color: activeTab === 'WEEKDAY' ? 'var(--text-main, #0f172a)' : 'var(--text-sub, #64748b)',
            cursor: 'pointer',
            marginBottom: -1,
            zIndex: activeTab === 'WEEKDAY' ? 2 : 1,
            transition: 'all 0.15s ease',
          }}
        >
          Weekday Rates
        </button>

        <button
          type="button"
          onClick={() => { setActiveTab('WEEKEND'); setSelectedRowKey(null); }}
          style={{
            padding: '8px 20px',
            fontSize: 13,
            fontWeight: activeTab === 'WEEKEND' ? 700 : 500,
            borderTopLeftRadius: 6,
            borderTopRightRadius: 6,
            border: '1px solid var(--border, #cbd5e1)',
            borderBottom: activeTab === 'WEEKEND' ? '1px solid var(--surface, #ffffff)' : '1px solid var(--border, #cbd5e1)',
            background: activeTab === 'WEEKEND' ? 'var(--surface, #ffffff)' : 'var(--border-subtle, #f1f5f9)',
            color: activeTab === 'WEEKEND' ? 'var(--text-main, #0f172a)' : 'var(--text-sub, #64748b)',
            cursor: 'pointer',
            marginBottom: -1,
            zIndex: activeTab === 'WEEKEND' ? 2 : 1,
            transition: 'all 0.15s ease',
          }}
        >
          Weekend Rates
        </button>
      </div>

      {/* ── MAIN CONTENT CARD ── */}
      <div style={{
        margin: '0 22px 18px 22px',
        background: 'var(--surface, #ffffff)',
        border: '1px solid var(--border, #cbd5e1)',
        borderRadius: '0 8px 8px 8px',
        boxShadow: '0 2px 6px rgba(0,0,0,0.03)',
        display: 'flex',
        flexDirection: 'column',
        flex: 1,
        overflow: 'hidden'
      }}>
        {/* ── FILTER & SEARCH CRITERIA HEADER PANEL ── */}
        <div style={{
          padding: '12px 16px',
          borderBottom: '1px solid var(--border, #e2e8f0)',
          background: 'var(--surface, #ffffff)',
        }}>
          {/* Subheader bar with Title and Tax Checkbox */}
          <div style={{
            display: 'flex',
            justifyContent: 'space-between',
            alignItems: 'center',
            marginBottom: 10,
          }}>
            <h2 style={{ margin: 0, fontSize: 13.5, fontWeight: 700, color: 'var(--text-main, #0f172a)' }}>
              {activeTab === 'WEEKDAY' ? 'Weekday Rates' : 'Weekend Rates'}
            </h2>

            <label style={{
              display: 'inline-flex',
              alignItems: 'center',
              gap: 8,
              fontSize: 12.5,
              fontWeight: 500,
              color: 'var(--text-main, #0f172a)',
              cursor: 'pointer',
              userSelect: 'none'
            }}>
              <span>Tariff Inclusive Tax</span>
              <input
                type="checkbox"
                checked={isInclusiveTax}
                onChange={e => setIsInclusiveTax(e.target.checked)}
                style={{
                  width: 16,
                  height: 16,
                  accentColor: 'var(--brand, #2563eb)',
                  cursor: 'pointer'
                }}
              />
            </label>
          </div>

          {/* Filter Dropdowns & Get Tariff Button */}
          <div style={{
            display: 'grid',
            gridTemplateColumns: 'minmax(140px, 1fr) minmax(140px, 1fr) minmax(140px, 1fr) minmax(140px, 1fr) auto',
            gap: 12,
            alignItems: 'flex-end',
          }}>
            {/* Room Type */}
            <div className="erp-field">
              <label style={{ fontSize: 11.5, fontWeight: 600, color: 'var(--text-sub, #475569)', marginBottom: 4, display: 'block' }}>
                Room Type
              </label>
              <select
                className="erp-select"
                value={selectedRoomType}
                onChange={e => setSelectedRoomType(e.target.value)}
                style={{ height: 32, fontSize: 12, width: '100%' }}
              >
                <option value="all">-- All --</option>
                {roomTypes.map(rt => (
                  <option key={rt.id} value={rt.id}>{rt.name}</option>
                ))}
              </select>
            </div>

            {/* Rate Type */}
            <div className="erp-field">
              <label style={{ fontSize: 11.5, fontWeight: 600, color: 'var(--text-sub, #475569)', marginBottom: 4, display: 'block' }}>
                Rate Type
              </label>
              <select
                className="erp-select"
                value={selectedRateType}
                onChange={e => setSelectedRateType(e.target.value)}
                style={{ height: 32, fontSize: 12, width: '100%' }}
              >
                <option value="all">-- All --</option>
                {rateTypes.map(r => (
                  <option key={r.id} value={r.id}>{r.name}</option>
                ))}
              </select>
            </div>

            {/* Business Source */}
            <div className="erp-field">
              <label style={{ fontSize: 11.5, fontWeight: 600, color: 'var(--text-sub, #475569)', marginBottom: 4, display: 'block' }}>
                Business Source
              </label>
              <select
                className="erp-select"
                value={selectedSource}
                onChange={e => setSelectedSource(e.target.value)}
                style={{ height: 32, fontSize: 12, width: '100%' }}
              >
                <option value="na">-- N/A --</option>
                <option value="all">-- All Sources --</option>
                {sources.map(s => (
                  <option key={s.id} value={s.id}>{s.name}</option>
                ))}
              </select>
            </div>

            {/* Season */}
            <div className="erp-field">
              <label style={{ fontSize: 11.5, fontWeight: 600, color: 'var(--text-sub, #475569)', marginBottom: 4, display: 'block' }}>
                Season
              </label>
              <select
                className="erp-select"
                value={selectedSeason}
                onChange={e => setSelectedSeason(e.target.value)}
                style={{ height: 32, fontSize: 12, width: '100%' }}
              >
                <option value="all">-- ALL --</option>
                {seasons.map(s => (
                  <option key={s.id} value={s.id}>{s.name}</option>
                ))}
              </select>
            </div>

            {/* Get Tariff Button */}
            <div>
              <button
                type="button"
                className="erp-btn"
                onClick={() => loadTariffs(activeTab)}
                disabled={loading}
                style={{
                  height: 32,
                  padding: '0 16px',
                  fontWeight: 600,
                  fontSize: 12.5,
                  display: 'inline-flex',
                  alignItems: 'center',
                  gap: 6,
                  background: 'var(--surface-hover, #f1f5f9)',
                  border: '1px solid var(--border-strong, #cbd5e1)',
                  color: 'var(--text-main, #0f172a)',
                  boxShadow: '0 1px 2px rgba(0,0,0,0.05)',
                }}
              >
                {loading ? <RefreshCw size={13} className="animate-spin" /> : null}
                <span>Get Tariff</span>
              </button>
            </div>
          </div>
        </div>

        {/* ── EDITABLE MATRIX TABLE ── */}
        <div style={{
          flex: 1,
          overflow: 'auto',
          position: 'relative',
          background: 'var(--surface, #ffffff)',
          borderBottom: '1px solid var(--border, #e2e8f0)',
          minHeight: 320,
        }}>
          <table className="erp-table" style={{ width: '100%', borderCollapse: 'collapse' }}>
            <thead>
              <tr style={{ background: 'var(--bg-main, #f8fafc)', borderBottom: '1px solid var(--border, #cbd5e1)' }}>
                <th style={{ width: '18%', textAlign: 'left', padding: '8px 12px', fontSize: 12, fontWeight: 700, position: 'sticky', top: 0, zIndex: 10, background: 'inherit' }}>
                  Room Type
                </th>
                <th style={{ width: '18%', textAlign: 'left', padding: '8px 12px', fontSize: 12, fontWeight: 700, position: 'sticky', top: 0, zIndex: 10, background: 'inherit' }}>
                  Rate Type
                </th>
                <th style={{ width: '16%', textAlign: 'left', padding: '8px 12px', fontSize: 12, fontWeight: 700, position: 'sticky', top: 0, zIndex: 10, background: 'inherit' }}>
                  Source
                </th>
                <th style={{ width: '16%', textAlign: 'left', padding: '8px 12px', fontSize: 12, fontWeight: 700, position: 'sticky', top: 0, zIndex: 10, background: 'inherit' }}>
                  Season
                </th>
                <th style={{ width: '11%', textAlign: 'right', padding: '8px 12px', fontSize: 12, fontWeight: 700, position: 'sticky', top: 0, zIndex: 10, background: 'inherit' }}>
                  Tariff
                </th>
                <th style={{ width: '11%', textAlign: 'right', padding: '8px 12px', fontSize: 12, fontWeight: 700, position: 'sticky', top: 0, zIndex: 10, background: 'inherit' }}>
                  Extra Adult
                </th>
                <th style={{ width: '10%', textAlign: 'right', padding: '8px 12px', fontSize: 12, fontWeight: 700, position: 'sticky', top: 0, zIndex: 10, background: 'inherit' }}>
                  Extra Child
                </th>
              </tr>
            </thead>
            <tbody>
              {filteredTariffs.length === 0 ? (
                <tr>
                  <td colSpan={7} style={{ textAlign: 'center', padding: '36px 16px', color: 'var(--text-muted)' }}>
                    Tidak ada kombinasi tarif yang sesuai dengan kriteria filter.
                  </td>
                </tr>
              ) : (
                filteredTariffs.map((row, idx) => {
                  const rowKey = `${row.room_type_id}-${row.rate_type_id}`;
                  const isSelected = selectedRowKey === rowKey;
                  const isZebra = idx % 2 === 1;

                  return (
                    <tr
                      key={rowKey}
                      onClick={() => setSelectedRowKey(rowKey)}
                      style={{
                        background: isSelected 
                          ? 'rgba(37, 99, 235, 0.08)' 
                          : isZebra 
                            ? 'var(--surface-hover, #f8fafc)' 
                            : 'var(--surface, #ffffff)',
                        borderBottom: '1px solid var(--border-subtle, #f1f5f9)',
                        cursor: 'pointer',
                        transition: 'background-color 0.15s ease'
                      }}
                    >
                      {/* Room Type (Read-only text with subtle highlight if active) */}
                      <td style={{
                        padding: '6px 12px',
                        fontSize: 12.5,
                        fontWeight: 600,
                        color: isSelected ? '#ffffff' : 'var(--text-main, #0f172a)',
                        background: isSelected ? '#1e293b' : 'transparent',
                        borderRadius: isSelected ? '4px 0 0 4px' : 0,
                      }}>
                        {row.room_type_name}
                      </td>

                      {/* Rate Type (Read-only text) */}
                      <td style={{ padding: '6px 12px', fontSize: 12, color: 'var(--text-main, #0f172a)' }}>
                        {row.rate_type_name}
                      </td>

                      {/* Source */}
                      <td style={{ padding: '4px 8px' }}>
                        <select
                          className="erp-select"
                          value={row.business_source_id || ''}
                          onChange={e => handleCellChange(idx, 'business_source_id', e.target.value)}
                          style={{
                            height: 28,
                            fontSize: 11.5,
                            border: '1px solid transparent',
                            background: 'transparent',
                            padding: '0 4px',
                            cursor: 'pointer'
                          }}
                          onClick={e => e.stopPropagation()}
                        >
                          <option value="">--</option>
                          {sources.map(s => (
                            <option key={s.id} value={s.id}>{s.name}</option>
                          ))}
                        </select>
                      </td>

                      {/* Season */}
                      <td style={{ padding: '4px 8px' }}>
                        <select
                          className="erp-select"
                          value={row.season_id || ''}
                          onChange={e => handleCellChange(idx, 'season_id', e.target.value)}
                          style={{
                            height: 28,
                            fontSize: 11.5,
                            border: '1px solid transparent',
                            background: 'transparent',
                            padding: '0 4px',
                            cursor: 'pointer'
                          }}
                          onClick={e => e.stopPropagation()}
                        >
                          <option value="">--</option>
                          {seasons.map(s => (
                            <option key={s.id} value={s.id}>{s.name}</option>
                          ))}
                        </select>
                      </td>

                      {/* Tariff (Editable Number Input, 4 decimal places) */}
                      <td style={{ padding: '4px 8px', textAlign: 'right' }}>
                        <input
                          type="number"
                          step="0.0001"
                          value={row.tariff}
                          onChange={e => handleCellChange(idx, 'tariff', e.target.value)}
                          onClick={e => e.stopPropagation()}
                          style={{
                            width: '100%',
                            height: 28,
                            textAlign: 'right',
                            fontFamily: 'monospace, monospace',
                            fontSize: 12.5,
                            fontWeight: 600,
                            color: 'var(--text-main, #0f172a)',
                            background: 'var(--surface, #ffffff)',
                            border: '1px solid var(--border, #cbd5e1)',
                            borderRadius: 4,
                            padding: '0 6px',
                          }}
                        />
                      </td>

                      {/* Extra Adult (Editable Number Input) */}
                      <td style={{ padding: '4px 8px', textAlign: 'right' }}>
                        <input
                          type="number"
                          step="0.0001"
                          value={row.extra_adult}
                          onChange={e => handleCellChange(idx, 'extra_adult', e.target.value)}
                          onClick={e => e.stopPropagation()}
                          style={{
                            width: '100%',
                            height: 28,
                            textAlign: 'right',
                            fontFamily: 'monospace, monospace',
                            fontSize: 12.5,
                            color: 'var(--text-main, #0f172a)',
                            background: 'var(--surface, #ffffff)',
                            border: '1px solid var(--border, #cbd5e1)',
                            borderRadius: 4,
                            padding: '0 6px',
                          }}
                        />
                      </td>

                      {/* Extra Child (Editable Number Input) */}
                      <td style={{ padding: '4px 8px', textAlign: 'right' }}>
                        <input
                          type="number"
                          step="0.0001"
                          value={row.extra_child}
                          onChange={e => handleCellChange(idx, 'extra_child', e.target.value)}
                          onClick={e => e.stopPropagation()}
                          style={{
                            width: '100%',
                            height: 28,
                            textAlign: 'right',
                            fontFamily: 'monospace, monospace',
                            fontSize: 12.5,
                            color: 'var(--text-main, #0f172a)',
                            background: 'var(--surface, #ffffff)',
                            border: '1px solid var(--border, #cbd5e1)',
                            borderRadius: 4,
                            padding: '0 6px',
                          }}
                        />
                      </td>
                    </tr>
                  );
                })
              )}
            </tbody>
          </table>
        </div>

        {/* ── SHORTCUT ACTION UNDER TABLE (Bottom-Right Link) ── */}
        <div style={{
          padding: '8px 16px',
          display: 'flex',
          justifyContent: 'flex-end',
          alignItems: 'center',
          background: 'var(--surface, #ffffff)',
          borderBottom: '1px solid var(--border, #e2e8f0)',
        }}>
          <button
            type="button"
            onClick={handleCopyRates}
            style={{
              fontSize: 12,
              fontWeight: 600,
              color: 'var(--brand, #2563eb)',
              textDecoration: 'underline',
              cursor: 'pointer',
              display: 'inline-flex',
              alignItems: 'center',
              gap: 4,
              padding: '2px 6px',
            }}
          >
            <ArrowRightLeft size={12} />
            <span>{activeTab === 'WEEKDAY' ? 'Copy WeekEnd Rates' : 'Copy WeekDay Rates'}</span>
          </button>
        </div>
      </div>

      {/* ── STICKY BOTTOM TOOLBAR (Matching Reference Image) ── */}
      <footer style={{
        position: 'sticky',
        bottom: 0,
        zIndex: 20,
        padding: '10px 22px',
        background: 'var(--surface, #ffffff)',
        borderTop: '1px solid var(--border, #cbd5e1)',
        display: 'flex',
        justifyContent: 'space-between',
        alignItems: 'center',
        boxShadow: '0 -2px 8px rgba(0,0,0,0.04)',
      }}>
        {/* Left Side: Bulk Rate Dropdown Button */}
        <div>
          <button
            type="button"
            className="erp-btn"
            onClick={() => setShowBulkModal(true)}
            style={{
              height: 34,
              padding: '0 16px',
              fontSize: 12.5,
              fontWeight: 600,
              display: 'inline-flex',
              alignItems: 'center',
              gap: 8,
              background: 'var(--surface-hover, #f1f5f9)',
              border: '1px solid var(--border-strong, #cbd5e1)',
              borderRadius: 4,
              color: 'var(--text-main, #0f172a)'
            }}
          >
            <Percent size={14} />
            <span>Bulk Rate</span>
            <ChevronDown size={14} />
          </button>
        </div>

        {/* Right Side: Export Rate, Import Rate, Save, Close */}
        <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
          {/* Export Rate Dropdown */}
          <div style={{ position: 'relative' }} ref={exportMenuRef}>
            <button
              type="button"
              className="erp-btn"
              onClick={() => setShowExportMenu(prev => !prev)}
              style={{
                height: 34,
                padding: '0 14px',
                fontSize: 12.5,
                fontWeight: 600,
                display: 'inline-flex',
                alignItems: 'center',
                gap: 6,
                background: 'var(--surface-hover, #f1f5f9)',
                border: '1px solid var(--border-strong, #cbd5e1)',
                borderRadius: 4,
                color: 'var(--text-main, #0f172a)'
              }}
            >
              <Download size={13} />
              <span>Export Rate</span>
              <ChevronDown size={14} />
            </button>

            {showExportMenu && (
              <div style={{
                position: 'absolute',
                bottom: '100%',
                right: 0,
                marginBottom: 6,
                width: 170,
                background: 'var(--surface, #ffffff)',
                border: '1px solid var(--border, #e2e8f0)',
                borderRadius: 6,
                boxShadow: '0 8px 24px rgba(0,0,0,0.15)',
                zIndex: 100,
                overflow: 'hidden',
                padding: '4px 0'
              }}>
                <button
                  type="button"
                  onClick={handleExportCSV}
                  style={{
                    width: '100%',
                    padding: '8px 12px',
                    display: 'flex',
                    alignItems: 'center',
                    gap: 8,
                    fontSize: 12,
                    color: 'var(--text-main, #0f172a)',
                    background: 'none',
                    border: 'none',
                    cursor: 'pointer',
                    textAlign: 'left'
                  }}
                  onMouseEnter={e => e.currentTarget.style.background = 'var(--surface-hover, #f1f5f9)'}
                  onMouseLeave={e => e.currentTarget.style.background = 'none'}
                >
                  <FileSpreadsheet size={14} color="#16a34a" />
                  <span>Ekspor ke CSV</span>
                </button>
                <button
                  type="button"
                  onClick={() => { window.print(); setShowExportMenu(false); }}
                  style={{
                    width: '100%',
                    padding: '8px 12px',
                    display: 'flex',
                    alignItems: 'center',
                    gap: 8,
                    fontSize: 12,
                    color: 'var(--text-main, #0f172a)',
                    background: 'none',
                    border: 'none',
                    cursor: 'pointer',
                    textAlign: 'left'
                  }}
                  onMouseEnter={e => e.currentTarget.style.background = 'var(--surface-hover, #f1f5f9)'}
                  onMouseLeave={e => e.currentTarget.style.background = 'none'}
                >
                  <FileText size={14} color="#0284c7" />
                  <span>Cetak / PDF</span>
                </button>
              </div>
            )}
          </div>

          {/* Import Rate Dropdown */}
          <div style={{ position: 'relative' }} ref={importMenuRef}>
            <input
              type="file"
              ref={fileInputRef}
              accept=".csv"
              style={{ display: 'none' }}
              onChange={handleFileImport}
            />
            <button
              type="button"
              className="erp-btn"
              onClick={() => setShowImportMenu(prev => !prev)}
              style={{
                height: 34,
                padding: '0 14px',
                fontSize: 12.5,
                fontWeight: 600,
                display: 'inline-flex',
                alignItems: 'center',
                gap: 6,
                background: 'var(--surface-hover, #f1f5f9)',
                border: '1px solid var(--border-strong, #cbd5e1)',
                borderRadius: 4,
                color: 'var(--text-main, #0f172a)'
              }}
            >
              <Upload size={13} />
              <span>Import Rate</span>
              <ChevronDown size={14} />
            </button>

            {showImportMenu && (
              <div style={{
                position: 'absolute',
                bottom: '100%',
                right: 0,
                marginBottom: 6,
                width: 190,
                background: 'var(--surface, #ffffff)',
                border: '1px solid var(--border, #e2e8f0)',
                borderRadius: 6,
                boxShadow: '0 8px 24px rgba(0,0,0,0.15)',
                zIndex: 100,
                overflow: 'hidden',
                padding: '4px 0'
              }}>
                <button
                  type="button"
                  onClick={() => fileInputRef.current?.click()}
                  style={{
                    width: '100%',
                    padding: '8px 12px',
                    display: 'flex',
                    alignItems: 'center',
                    gap: 8,
                    fontSize: 12,
                    color: 'var(--text-main, #0f172a)',
                    background: 'none',
                    border: 'none',
                    cursor: 'pointer',
                    textAlign: 'left'
                  }}
                  onMouseEnter={e => e.currentTarget.style.background = 'var(--surface-hover, #f1f5f9)'}
                  onMouseLeave={e => e.currentTarget.style.background = 'none'}
                >
                  <Upload size={14} color="var(--brand)" />
                  <span>Unggah File CSV</span>
                </button>
                <button
                  type="button"
                  onClick={handleExportCSV}
                  style={{
                    width: '100%',
                    padding: '8px 12px',
                    display: 'flex',
                    alignItems: 'center',
                    gap: 8,
                    fontSize: 12,
                    color: 'var(--text-main, #0f172a)',
                    background: 'none',
                    border: 'none',
                    cursor: 'pointer',
                    textAlign: 'left'
                  }}
                  onMouseEnter={e => e.currentTarget.style.background = 'var(--surface-hover, #f1f5f9)'}
                  onMouseLeave={e => e.currentTarget.style.background = 'none'}
                >
                  <Download size={14} color="var(--text-sub)" />
                  <span>Unduh Template CSV</span>
                </button>
              </div>
            )}
          </div>

          {/* Save Button */}
          <button
            type="button"
            className="erp-btn erp-btn-primary"
            onClick={handleSaveAll}
            disabled={saving}
            style={{
              height: 34,
              padding: '0 20px',
              fontSize: 12.5,
              fontWeight: 600,
              display: 'inline-flex',
              alignItems: 'center',
              gap: 6,
              borderRadius: 4,
            }}
          >
            {saving ? <RefreshCw size={14} className="animate-spin" /> : <Save size={14} />}
            <span>{saving ? 'Menyimpan...' : 'Save'}</span>
          </button>

          {/* Close Button */}
          <button
            type="button"
            className="erp-btn"
            onClick={() => router.push('/hotel/configuration/property-info')}
            style={{
              height: 34,
              padding: '0 18px',
              fontSize: 12.5,
              fontWeight: 600,
              background: 'var(--surface-hover, #f1f5f9)',
              border: '1px solid var(--border-strong, #cbd5e1)',
              borderRadius: 4,
              color: 'var(--text-main, #0f172a)'
            }}
          >
            Close
          </button>
        </div>
      </footer>

      {/* ── BULK RATE MODAL (Pop-up on Bulk Rate Click) ── */}
      {showBulkModal && (
        <div className="erp-overlay" onClick={() => setShowBulkModal(false)}>
          <div className="erp-modal" style={{ maxWidth: 440 }} onClick={e => e.stopPropagation()}>
            <div className="erp-modal-header" style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
              <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                <Percent size={18} color="var(--brand, #2563eb)" />
                <h3 style={{ margin: 0, fontSize: 15, fontWeight: 700 }}>
                  Bulk Rate Update ({activeTab === 'WEEKDAY' ? 'Weekday' : 'Weekend'})
                </h3>
              </div>
              <button
                type="button"
                className="erp-modal-close"
                onClick={() => setShowBulkModal(false)}
                title="Tutup Modal"
              >
                <X size={16} />
              </button>
            </div>

            <div className="erp-modal-body" style={{ display: 'flex', flexDirection: 'column', gap: 14 }}>
              <p style={{ margin: 0, fontSize: 12, color: 'var(--text-sub)' }}>
                Perbarui nilai tarif secara massal ke seluruh baris kamar atau baris yang sedang dipilih.
              </p>

              {/* Direction & Type */}
              <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 10 }}>
                <div className="erp-field">
                  <label className="erp-label">Arah Penyesuaian</label>
                  <select
                    className="erp-select"
                    value={bulkDirection}
                    onChange={e => setBulkDirection(e.target.value as any)}
                  >
                    <option value="increase">Naikkan (+)</option>
                    <option value="decrease">Turunkan (-)</option>
                  </select>
                </div>

                <div className="erp-field">
                  <label className="erp-label">Metode Penyesuaian</label>
                  <select
                    className="erp-select"
                    value={bulkAdjustmentType}
                    onChange={e => setBulkAdjustmentType(e.target.value as any)}
                  >
                    <option value="percent">Persentase (%)</option>
                    <option value="nominal">Nominal Satuan</option>
                  </select>
                </div>
              </div>

              {/* Value */}
              <div className="erp-field">
                <label className="erp-label">
                  {bulkAdjustmentType === 'percent' ? 'Nilai Persentase (%)' : 'Nilai Nominal'}
                </label>
                <input
                  type="number"
                  step="0.01"
                  className="erp-input"
                  value={bulkValue}
                  onChange={e => setBulkValue(parseFloat(e.target.value) || 0)}
                  placeholder={bulkAdjustmentType === 'percent' ? 'Contoh: 10' : 'Contoh: 25.0000'}
                />
              </div>

              {/* Target Field */}
              <div className="erp-field">
                <label className="erp-label">Kolom Sasaran</label>
                <select
                  className="erp-select"
                  value={bulkTargetField}
                  onChange={e => setBulkTargetField(e.target.value as any)}
                >
                  <option value="all">Semua Kolom (Tariff, Adult, Child)</option>
                  <option value="tariff">Harga Kamar (Tariff) Saja</option>
                  <option value="extra_adult">Extra Adult Saja</option>
                  <option value="extra_child">Extra Child Saja</option>
                </select>
              </div>

              {/* Scope */}
              <div className="erp-field">
                <label className="erp-label">Lingkup Penerapan</label>
                <select
                  className="erp-select"
                  value={bulkScope}
                  onChange={e => setBulkScope(e.target.value as any)}
                >
                  <option value="all">Seluruh Baris Grid ({currentTariffs.length} kombinasi)</option>
                  <option value="filtered">Hanya Baris Hasil Filter ({filteredTariffs.length} kombinasi)</option>
                  <option value="selected" disabled={!selectedRowKey}>
                    Hanya Baris Terpilih {selectedRowKey ? '' : '(Klik salah satu baris terlebih dahulu)'}
                  </option>
                </select>
              </div>
            </div>

            <div className="erp-modal-footer">
              <button
                type="button"
                className="erp-btn erp-btn-secondary"
                onClick={() => setShowBulkModal(false)}
              >
                Batal
              </button>
              <button
                type="button"
                className="erp-btn erp-btn-primary"
                onClick={handleApplyBulk}
              >
                Terapkan Bulk Rate
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

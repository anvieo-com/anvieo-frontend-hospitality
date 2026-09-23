'use client';

import React, { useState, useEffect, useCallback, useMemo } from 'react';
import { useRouter } from 'next/navigation';
import {
  Calendar, Plus, Edit2, Trash2, RotateCcw, Search, CheckCircle2,
  AlertCircle, X, Globe, DollarSign, Shuffle, Save
} from 'lucide-react';
import { dataApi as api } from '@/lib/dataApi';

interface SeasonItem {
  id: string;
  tenant_id?: string;
  alias?: string | null;
  name: string;
  season_type_id?: string | null;
  season_type_name?: string | null;
  season_type_color?: string | null;
  source_type?: string | null;
  business_source_id?: string | null;
  business_source_name?: string | null;
  start_date?: string | null;
  end_date?: string | null;
  expiry_date?: string | null;
  from_day_month?: string | null;
  to_day_month?: string | null;
  rate_multiplier?: number | null;
  flat_surcharge?: number | null;
  description?: string | null;
  is_active?: boolean;
}

interface SeasonTypeOption {
  id: string;
  code: string;
  name: string;
  color_code?: string | null;
}

interface BusinessSourceOption {
  id: string;
  code?: string;
  alias?: string;
  name: string;
}

const INITIAL_FORM = {
  alias: '',
  name: '',
  season_type_id: '',
  source_type: '',
  business_source_id: '',
  start_date: '',
  end_date: '',
  expiry_date: '',
  from_day_month: '',
  to_day_month: '',
  rate_multiplier: 1.0,
  flat_surcharge: 0,
  description: '',
  is_active: true
};

export default function SeasonsPage() {
  const router = useRouter();

  // Data States
  const [seasonsData, setSeasonsData] = useState<SeasonItem[]>([]);
  const [seasonTypesData, setSeasonTypesData] = useState<SeasonTypeOption[]>([]);
  const [businessSourcesData, setBusinessSourcesData] = useState<BusinessSourceOption[]>([]);
  const [selectedSeasonId, setSelectedSeasonId] = useState<string | null>(null);
  const [isSeasonLoading, setIsSeasonLoading] = useState<boolean>(true);
  const [isSeasonSaving, setIsSeasonSaving] = useState<boolean>(false);

  // Filter States
  const [seasonSourceTypeFilter, setSeasonSourceTypeFilter] = useState<string>('Select');
  const [seasonSourceFilter, setSeasonSourceFilter] = useState<string>('--N/A--');
  const [seasonTypeFilter, setSeasonTypeFilter] = useState<string>('Select Season Type');
  const [seasonSearchQuery, setSeasonSearchQuery] = useState<string>('');
  const [seasonShowInactive, setSeasonShowInactive] = useState<boolean>(true);

  // Drawer / Form State
  const [isSeasonModalOpen, setIsSeasonModalOpen] = useState<boolean>(false);
  const [seasonEditId, setSeasonEditId] = useState<string | null>(null);
  const [seasonForm, setSeasonForm] = useState(INITIAL_FORM);

  // Delete Confirmation Modal State
  const [deleteTarget, setDeleteTarget] = useState<SeasonItem | null>(null);
  const [deleting, setDeleting] = useState<boolean>(false);

  // Toast Notification State
  const [toast, setToast] = useState<{ show: boolean; msg: string; ok: boolean }>({
    show: false,
    msg: '',
    ok: true
  });

  const notify = (msg: string, ok = true) => {
    setToast({ show: true, msg, ok });
    setTimeout(() => {
      setToast(prev => ({ ...prev, show: false }));
    }, 4000);
  };

  // Date Display Helpers
  const formatDisplayDate = (dStr?: string | null) => {
    if (!dStr) return '--N/A--';
    try {
      const parts = dStr.split('-');
      if (parts.length === 3) {
        const yyyy = parts[0];
        const mm = parseInt(parts[1], 10);
        const dd = parseInt(parts[2], 10);
        return `${mm}/${dd}/${yyyy}`;
      }
      const d = new Date(dStr);
      if (isNaN(d.getTime())) return dStr;
      return `${d.getMonth() + 1}/${d.getDate()}/${d.getFullYear()}`;
    } catch {
      return dStr;
    }
  };

  const computeDayMonth = (dStr?: string) => {
    if (!dStr) return '';
    try {
      const parts = dStr.split('-');
      const months = ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December'];
      if (parts.length === 3) {
        const dd = parseInt(parts[2], 10);
        const mm = parseInt(parts[1], 10) - 1;
        return `${dd} - ${months[mm] || ''}`;
      }
      const d = new Date(dStr);
      if (isNaN(d.getTime())) return '';
      return `${d.getDate()} - ${months[d.getMonth()] || ''}`;
    } catch {
      return '';
    }
  };

  const MONTH_OPTIONS = [
    { value: 'January', label: 'Januari' },
    { value: 'February', label: 'Februari' },
    { value: 'March', label: 'Maret' },
    { value: 'April', label: 'April' },
    { value: 'May', label: 'Mei' },
    { value: 'June', label: 'Juni' },
    { value: 'July', label: 'Juli' },
    { value: 'August', label: 'Agustus' },
    { value: 'September', label: 'September' },
    { value: 'October', label: 'Oktober' },
    { value: 'November', label: 'November' },
    { value: 'December', label: 'Desember' },
  ];

  const parseDayMonth = (dmStr?: string | null) => {
    if (!dmStr || dmStr === '--N/A--') return { day: '', month: '' };
    const parts = dmStr.trim().split(/[-\s/]+/).filter(Boolean);
    if (parts.length >= 2) {
      const d = parseInt(parts[0], 10);
      const day = !isNaN(d) && d >= 1 && d <= 31 ? String(d) : '';
      const mStr = parts.slice(1).join(' ').toLowerCase();
      const found = MONTH_OPTIONS.find(m => 
        m.value.toLowerCase() === mStr || 
        m.label.toLowerCase() === mStr ||
        m.value.toLowerCase().startsWith(mStr.slice(0, 3)) ||
        m.label.toLowerCase().startsWith(mStr.slice(0, 3))
      );
      return { day, month: found ? found.value : '' };
    } else if (parts.length === 1) {
      const d = parseInt(parts[0], 10);
      if (!isNaN(d) && d >= 1 && d <= 31) return { day: String(d), month: '' };
    }
    return { day: '', month: '' };
  };

  const handleDayMonthChange = (
    field: 'from_day_month' | 'to_day_month',
    part: 'day' | 'month',
    val: string
  ) => {
    const current = parseDayMonth(seasonForm[field]);
    const newDay = part === 'day' ? val : current.day;
    const newMonth = part === 'month' ? val : current.month;

    if (!newDay && !newMonth) {
      setSeasonForm(prev => ({ ...prev, [field]: '' }));
    } else {
      const dayStr = newDay || '1';
      const monthStr = newMonth || 'January';
      setSeasonForm(prev => ({ ...prev, [field]: `${dayStr} - ${monthStr}` }));
    }
  };

  // Fetch Seasons
  const fetchSeasons = useCallback(async () => {
    setIsSeasonLoading(true);
    try {
      const params = new URLSearchParams();
      if (seasonSourceTypeFilter && seasonSourceTypeFilter !== 'Select' && seasonSourceTypeFilter !== 'all') {
        params.set('source_type', seasonSourceTypeFilter);
      }
      if (seasonSourceFilter && seasonSourceFilter !== '--N/A--' && seasonSourceFilter !== 'all') {
        params.set('business_source_id', seasonSourceFilter);
      }
      if (seasonTypeFilter && seasonTypeFilter !== 'Select Season Type' && seasonTypeFilter !== 'all') {
        params.set('season_type_id', seasonTypeFilter);
      }
      if (seasonSearchQuery.trim()) {
        params.set('search', seasonSearchQuery.trim());
      }

      const q = params.toString() ? `?${params.toString()}` : '';
      const res = await api.get(`/hotel-config/seasons${q}`);
      if (res) {
        const list: SeasonItem[] = res.seasons || [];
        setSeasonsData(list);
        setSeasonTypesData(res.season_types || []);
        setBusinessSourcesData(res.business_sources || []);

        if (list.length > 0) {
          setSelectedSeasonId(prev => (list.some(s => s.id === prev) ? prev : list[0].id));
        } else {
          setSelectedSeasonId(null);
        }
      }
    } catch (e: any) {
      console.error('Error fetching seasons:', e);
      notify(e?.message || 'Gagal memuat data seasons', false);
    } finally {
      setIsSeasonLoading(false);
    }
  }, [seasonSourceTypeFilter, seasonSourceFilter, seasonTypeFilter, seasonSearchQuery]);

  useEffect(() => {
    fetchSeasons();
  }, [fetchSeasons]);

  // Filtered list based on active/inactive toggle
  const filteredSeasons = useMemo(() => {
    return seasonsData.filter(s => {
      if (!seasonShowInactive && s.is_active === false) return false;
      return true;
    });
  }, [seasonsData, seasonShowInactive]);

  const activeSelectedItem = useMemo(() => {
    return seasonsData.find(s => s.id === selectedSeasonId) || null;
  }, [seasonsData, selectedSeasonId]);

  // Active & Inactive counts
  const countActive = useMemo(() => seasonsData.filter(s => s.is_active !== false).length, [seasonsData]);
  const countInactive = useMemo(() => seasonsData.filter(s => s.is_active === false).length, [seasonsData]);

  // Form Handlers
  const handleOpenNewSeason = () => {
    setSeasonEditId(null);
    const today = new Date().toISOString().split('T')[0];
    setSeasonForm({
      alias: '',
      name: '',
      season_type_id: seasonTypesData[0]?.id || '',
      source_type: '',
      business_source_id: '',
      start_date: today,
      end_date: '',
      expiry_date: '',
      from_day_month: computeDayMonth(today),
      to_day_month: '',
      rate_multiplier: 1.0,
      flat_surcharge: 0,
      description: '',
      is_active: true
    });
    setIsSeasonModalOpen(true);
  };

  const handleOpenEditSeason = (item?: SeasonItem) => {
    const target = item || seasonsData.find(s => s.id === selectedSeasonId);
    if (!target) {
      notify('Pilih baris season terlebih dahulu', false);
      return;
    }
    setSeasonEditId(target.id);
    setSeasonForm({
      alias: target.alias || '',
      name: target.name || '',
      season_type_id: target.season_type_id || '',
      source_type: target.source_type !== '--N/A--' ? (target.source_type || '') : '',
      business_source_id: target.business_source_id !== '--N/A--' ? (target.business_source_id || '') : '',
      start_date: target.start_date || '',
      end_date: target.end_date || '',
      expiry_date: target.expiry_date || '',
      from_day_month: target.from_day_month !== '--N/A--' ? (target.from_day_month || '') : '',
      to_day_month: target.to_day_month !== '--N/A--' ? (target.to_day_month || '') : '',
      rate_multiplier: target.rate_multiplier ?? 1.0,
      flat_surcharge: target.flat_surcharge ?? 0,
      description: target.description || '',
      is_active: target.is_active ?? true
    });
    setIsSeasonModalOpen(true);
  };

  const handleSaveSeason = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!seasonForm.name.trim()) {
      notify('Nama season wajib diisi', false);
      return;
    }
    if (!seasonForm.start_date) {
      notify('Tanggal Mulai wajib diisi', false);
      return;
    }

    setIsSeasonSaving(true);
    try {
      const payload: any = {
        alias: seasonForm.alias ? seasonForm.alias.trim().toUpperCase() : null,
        name: seasonForm.name.trim(),
        season_type_id: seasonForm.season_type_id || null,
        source_type: seasonForm.source_type || null,
        business_source_id: seasonForm.business_source_id || null,
        start_date: seasonForm.start_date,
        end_date: seasonForm.end_date || null,
        expiry_date: seasonForm.expiry_date || null,
        from_day_month: seasonForm.from_day_month || computeDayMonth(seasonForm.start_date) || null,
        to_day_month: seasonForm.to_day_month || (seasonForm.end_date ? computeDayMonth(seasonForm.end_date) : null),
        rate_multiplier: Number(seasonForm.rate_multiplier) || 1.0,
        flat_surcharge: Number(seasonForm.flat_surcharge) || 0,
        description: seasonForm.description || null,
        is_active: seasonForm.is_active
      };

      if (seasonEditId) {
        await api.put(`/hotel-config/seasons/${seasonEditId}`, payload);
        notify('Data season berhasil diperbarui!');
      } else {
        const res = await api.post('/hotel-config/seasons', payload);
        notify('Season baru berhasil ditambahkan!');
        if (res?.id) {
          setSelectedSeasonId(res.id);
        }
      }

      setIsSeasonModalOpen(false);
      fetchSeasons();
    } catch (e: any) {
      console.error(e);
      notify(e?.message || 'Gagal menyimpan season', false);
    } finally {
      setIsSeasonSaving(false);
    }
  };

  const handleDeleteConfirm = async () => {
    if (!deleteTarget) return;
    setDeleting(true);
    try {
      await api.delete(`/hotel-config/seasons/${deleteTarget.id}`);
      notify(`Season "${deleteTarget.name}" berhasil dihapus.`);
      setDeleteTarget(null);
      fetchSeasons();
    } catch (e: any) {
      console.error(e);
      notify(e?.message || 'Gagal menghapus season', false);
    } finally {
      setDeleting(false);
    }
  };

  const handleSeedSampleSeasons = async () => {
    try {
      await api.post('/hotel-config/seasons/seed-samples', {});
      notify('Sampel season (XMAS, NEWYR, WNTR) berhasil ditambahkan!');
      fetchSeasons();
    } catch (e: any) {
      console.error(e);
      notify('Gagal memuat sampel season', false);
    }
  };

  // Keyboard navigation
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if (isSeasonModalOpen || deleteTarget) return;
      const targetTag = (e.target as HTMLElement)?.tagName;
      if (targetTag === 'INPUT' || targetTag === 'TEXTAREA' || targetTag === 'SELECT') return;

      if (e.key === 'ArrowDown') {
        e.preventDefault();
        const currentIndex = filteredSeasons.findIndex(s => s.id === selectedSeasonId);
        if (currentIndex < filteredSeasons.length - 1) {
          setSelectedSeasonId(filteredSeasons[currentIndex + 1].id);
        }
      } else if (e.key === 'ArrowUp') {
        e.preventDefault();
        const currentIndex = filteredSeasons.findIndex(s => s.id === selectedSeasonId);
        if (currentIndex > 0) {
          setSelectedSeasonId(filteredSeasons[currentIndex - 1].id);
        }
      } else if (e.key === 'Enter' && activeSelectedItem) {
        e.preventDefault();
        handleOpenEditSeason(activeSelectedItem);
      }
    };

    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [filteredSeasons, selectedSeasonId, isSeasonModalOpen, deleteTarget, activeSelectedItem]);

  // Check if data exists for conditional Seed button
  const hasData = seasonsData.length > 0;

  return (
    <div className="erp-page" style={{ minHeight: '100vh', display: 'flex', flexDirection: 'column', background: 'var(--bg-app, var(--bg, #f8fafc))' }}>
      
      {/* ── TOAST NOTIFICATION ── */}
      {toast.show && (
        <div
          className={`erp-toast ${toast.ok ? 'success' : 'error'}`}
          style={{
            position: 'fixed',
            top: 20,
            right: 20,
            zIndex: 99999,
            display: 'flex',
            alignItems: 'center',
            gap: 8,
            padding: '10px 16px',
            borderRadius: 8,
            boxShadow: '0 4px 12px rgba(0,0,0,0.15)',
            background: toast.ok ? 'var(--surface, #ffffff)' : '#fef2f2',
            color: toast.ok ? 'var(--text-main, #0f172a)' : '#b91c1c',
            border: toast.ok ? '1px solid var(--border, #e2e8f0)' : '1px solid #fecaca',
            fontSize: 13,
            fontWeight: 500
          }}
        >
          {toast.ok ? <CheckCircle2 size={16} color="var(--brand, #2563eb)" /> : <AlertCircle size={16} color="#ef4444" />}
          <span>{toast.msg}</span>
        </div>
      )}

      {/* ── TOPBAR (Sticky at top, 64px) ── */}
      <header className="erp-topbar" style={{
        padding: '12px 20px',
        borderBottom: '1px solid var(--border, #e2e8f0)',
        background: 'var(--surface, #ffffff)',
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'space-between',
        position: 'sticky',
        top: 0,
        zIndex: 30,
        flexShrink: 0
      }}>
        {/* Left: Icon + Title */}
        <div style={{ display: 'flex', alignItems: 'center', gap: 12 }}>
          <div style={{
            width: 38,
            height: 38,
            borderRadius: 8,
            background: 'rgba(59, 130, 246, 0.1)',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            color: '#3b82f6',
            flexShrink: 0
          }}>
            <Calendar size={20} />
          </div>
          <div>
            <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
              <span style={{ fontSize: 16, fontWeight: 700, color: 'var(--text-main, #0f172a)' }}>Master Data &middot; Seasons</span>
              <span className="chip chip-info" style={{ fontSize: 10, fontWeight: 700, padding: '2px 8px', borderRadius: 5 }}>
                Tarif &amp; Pajak
              </span>
            </div>
            <div style={{ fontSize: 11.5, color: 'var(--text-sub, #64748b)', marginTop: 1 }}>
              Periode musim &amp; penyesuaian tarif kamar
            </div>
          </div>
        </div>

        {/* Right: Actions */}
        <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
          {/* Seed Contoh: HANYA MUNCUL JIKA DATA KOSONG */}
          {!hasData && (
            <button
              type="button"
              className="erp-btn"
              onClick={handleSeedSampleSeasons}
              title="Seed Contoh Data Legacy Hotel (XMAS, NEWYR, WNTR)"
              style={{ display: 'inline-flex', alignItems: 'center', gap: 6, fontSize: 12, height: 34 }}
            >
              <Shuffle size={13} />
              <span>Seed Contoh</span>
            </button>
          )}

          {/* Tambah Season */}
          <button
            type="button"
            className="erp-btn erp-btn-primary"
            onClick={handleOpenNewSeason}
            style={{ display: 'inline-flex', alignItems: 'center', gap: 6, height: 34, padding: '0 14px', fontSize: 12.5, fontWeight: 600 }}
            title="Tambah Konfigurasi Season Baru"
          >
            <Plus size={14} />
            <span>Tambah Season</span>
          </button>

          {/* Refresh */}
          <button
            type="button"
            className="erp-btn-icon"
            onClick={fetchSeasons}
            title="Muat Ulang Data Season (Refresh)"
            style={{ width: 34, height: 34, borderRadius: 6, border: '1px solid var(--border, #e2e8f0)', color: 'var(--text-main, #0f172a)', display: 'inline-flex', alignItems: 'center', justifyContent: 'center' }}
          >
            <RotateCcw size={14} className={isSeasonLoading ? 'animate-spin' : ''} />
          </button>
        </div>
      </header>

      {/* ── MAIN CONTENT AREA (Flush Zero Gap PMS Standard) ── */}
      <main style={{ display: 'flex', flexDirection: 'column', flex: 1, minHeight: 0, overflow: 'hidden' }}>
        
        {/* ── A. AREA SEARCH & FILTER CRITERIA ── */}
        <div style={{
          padding: '10px 16px',
          borderBottom: '1px solid var(--border, #e2e8f0)',
          background: 'var(--surface, #ffffff)',
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'space-between',
          gap: 12,
          flexWrap: 'wrap',
          flexShrink: 0
        }}>
          {/* Dropdown Filters */}
          <div style={{ display: 'flex', alignItems: 'center', gap: 12, flexWrap: 'wrap' }}>
            {/* Source Type */}
            <div style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
              <label style={{ fontSize: 11.5, fontWeight: 700, color: 'var(--text-sub, #475569)', whiteSpace: 'nowrap' }}>
                Source Type:
              </label>
              <select
                className="erp-select"
                value={seasonSourceTypeFilter}
                onChange={e => setSeasonSourceTypeFilter(e.target.value)}
                style={{ height: 32, minWidth: 135, fontSize: 12 }}
              >
                <option value="Select">Semua Saluran</option>
                <option value="direct">Direct Guest</option>
                <option value="ota">Online Travel Agent (OTA)</option>
                <option value="corporate">Corporate / B2B</option>
                <option value="agent">Travel Agent</option>
                <option value="government">Government</option>
              </select>
            </div>

            {/* Business Source */}
            <div style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
              <label style={{ fontSize: 11.5, fontWeight: 700, color: 'var(--text-sub, #475569)', whiteSpace: 'nowrap' }}>
                Source:
              </label>
              <select
                className="erp-select"
                value={seasonSourceFilter}
                onChange={e => setSeasonSourceFilter(e.target.value)}
                style={{ height: 32, minWidth: 140, fontSize: 12 }}
              >
                <option value="--N/A--">-- Semua Sumber --</option>
                {businessSourcesData.map(bs => (
                  <option key={bs.id} value={bs.id}>
                    {bs.name} {bs.code || bs.alias ? `(${bs.code || bs.alias})` : ''}
                  </option>
                ))}
              </select>
            </div>

            {/* Season Type */}
            <div style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
              <label style={{ fontSize: 11.5, fontWeight: 700, color: 'var(--text-sub, #475569)', whiteSpace: 'nowrap' }}>
                Season Type:
              </label>
              <select
                className="erp-select"
                value={seasonTypeFilter}
                onChange={e => setSeasonTypeFilter(e.target.value)}
                style={{ height: 32, minWidth: 145, fontSize: 12 }}
              >
                <option value="Select Season Type">Semua Tipe Musim</option>
                {seasonTypesData.map(st => (
                  <option key={st.id} value={st.id}>
                    {st.name} ({st.code})
                  </option>
                ))}
              </select>
            </div>
          </div>

          {/* Text Search & Quick Toggles */}
          <div style={{ display: 'flex', alignItems: 'center', gap: 8, flexWrap: 'wrap' }}>
            <div style={{ position: 'relative', width: 210 }}>
              <Search size={13} style={{ position: 'absolute', left: 9, top: '50%', transform: 'translateY(-50%)', color: 'var(--text-faint, #94a3b8)' }} />
              <input
                type="text"
                className="erp-input"
                placeholder="Cari Alias / Nama..."
                value={seasonSearchQuery}
                onChange={e => setSeasonSearchQuery(e.target.value)}
                onKeyDown={e => { if (e.key === 'Enter') fetchSeasons(); }}
                style={{ height: 32, paddingLeft: 28, fontSize: 12 }}
              />
            </div>

            {/* Toggle Nonaktif */}
            <label style={{
              display: 'inline-flex',
              alignItems: 'center',
              gap: 6,
              fontSize: 12,
              fontWeight: 600,
              color: 'var(--text-main, #0f172a)',
              cursor: 'pointer',
              userSelect: 'none',
              padding: '0 10px',
              height: 32,
              borderRadius: 6,
              background: seasonShowInactive ? 'rgba(37, 99, 235, 0.08)' : 'transparent',
              border: seasonShowInactive ? '1px solid var(--brand, #2563eb)' : '1px solid var(--border, #e2e8f0)'
            }}>
              <input
                type="checkbox"
                checked={seasonShowInactive}
                onChange={e => setSeasonShowInactive(e.target.checked)}
                style={{ width: 14, height: 14, accentColor: 'var(--brand, #2563eb)', cursor: 'pointer' }}
              />
              <span>Tampilkan Nonaktif</span>
            </label>

            {/* Cari */}
            <button
              type="button"
              className="erp-btn"
              onClick={fetchSeasons}
              title="Terapkan Filter"
              style={{ height: 32, padding: '0 12px', display: 'inline-flex', alignItems: 'center', gap: 6, fontSize: 12 }}
            >
              <Search size={13} color="var(--brand, #2563eb)" />
              <span>Cari</span>
            </button>

            {/* Reset Filter */}
            <button
              type="button"
              className="erp-btn-icon"
              onClick={() => {
                setSeasonSourceTypeFilter('Select');
                setSeasonSourceFilter('--N/A--');
                setSeasonTypeFilter('Select Season Type');
                setSeasonSearchQuery('');
                setTimeout(() => fetchSeasons(), 50);
              }}
              title="Reset Filter"
              style={{ width: 32, height: 32, borderRadius: 6, border: '1px solid var(--border, #e2e8f0)' }}
            >
              <RotateCcw size={13} className={isSeasonLoading ? 'animate-spin' : ''} />
            </button>
          </div>
        </div>

        {/* ── B. DATA TABLE GRID (Flush Zero-Gap, Sticky Thead) ── */}
        <div className="erp-table-scroll" style={{ flex: 1, minHeight: 0, overflow: 'auto', background: 'var(--surface, #ffffff)' }}>
          <table className="erp-table" style={{ width: '100%', borderCollapse: 'collapse', fontSize: 12 }}>
            <thead>
              <tr style={{ background: 'var(--surface-hover, #f1f5f9)', position: 'sticky', top: 0, zIndex: 20, borderBottom: '1px solid var(--border, #e2e8f0)' }}>
                <th style={{ width: 85, textAlign: 'left', padding: '10px 12px', fontWeight: 700, color: 'var(--text-sub, #475569)' }}>Alias</th>
                <th style={{ minWidth: 160, textAlign: 'left', padding: '10px 12px', fontWeight: 700, color: 'var(--text-sub, #475569)' }}>Nama Musim</th>
                <th style={{ width: 125, textAlign: 'left', padding: '10px 12px', fontWeight: 700, color: 'var(--text-sub, #475569)' }}>Dari (Hari-Bulan)</th>
                <th style={{ width: 125, textAlign: 'left', padding: '10px 12px', fontWeight: 700, color: 'var(--text-sub, #475569)' }}>Sampai</th>
                <th style={{ width: 105, textAlign: 'left', padding: '10px 12px', fontWeight: 700, color: 'var(--text-sub, #475569)' }}>Tanggal Mulai</th>
                <th style={{ width: 105, textAlign: 'left', padding: '10px 12px', fontWeight: 700, color: 'var(--text-sub, #475569)' }}>Kedaluwarsa</th>
                <th style={{ width: 130, textAlign: 'left', padding: '10px 12px', fontWeight: 700, color: 'var(--text-sub, #475569)' }}>Pengali / Surcharge</th>
                <th style={{ width: 130, textAlign: 'left', padding: '10px 12px', fontWeight: 700, color: 'var(--text-sub, #475569)' }}>Tipe Musim</th>
                <th style={{ width: 90, textAlign: 'center', padding: '10px 12px', fontWeight: 700, color: 'var(--text-sub, #475569)' }}>Status</th>
                <th style={{ width: 90, textAlign: 'center', padding: '10px 12px', fontWeight: 700, color: 'var(--text-sub, #475569)' }}>Aksi</th>
              </tr>
            </thead>
            <tbody>
              {isSeasonLoading && seasonsData.length === 0 ? (
                <tr>
                  <td colSpan={10} style={{ textAlign: 'center', padding: 50, color: 'var(--text-sub, #64748b)' }}>
                    <RotateCcw size={22} className="animate-spin" style={{ margin: '0 auto 10px', display: 'block', color: 'var(--brand, #2563eb)' }} />
                    <span>Memuat master data seasons...</span>
                  </td>
                </tr>
              ) : filteredSeasons.length === 0 ? (
                <tr>
                  <td colSpan={10} style={{ textAlign: 'center', padding: 60, color: 'var(--text-sub, #64748b)' }}>
                    <Calendar size={38} style={{ margin: '0 auto 12px', opacity: 0.35, display: 'block' }} />
                    <div style={{ fontWeight: 700, fontSize: 14, marginBottom: 4, color: 'var(--text-main, #0f172a)' }}>
                      Tidak Ada Data Periode Musim
                    </div>
                    <div style={{ fontSize: 12, marginBottom: 16 }}>
                      {seasonsData.length === 0
                        ? 'Belum ada konfigurasi season yang tersimpan dalam sistem.'
                        : 'Tidak ada season yang sesuai dengan kriteria filter yang dipilih.'}
                    </div>
                    <div style={{ display: 'flex', gap: 10, justifyContent: 'center' }}>
                      {/* Seed button hanya muncul jika benar-benar belum ada data di database */}
                      {!hasData && (
                        <button
                          type="button"
                          className="erp-btn erp-btn-primary"
                          onClick={handleSeedSampleSeasons}
                          style={{ fontSize: 12, height: 34 }}
                        >
                          <Shuffle size={13} />
                          <span>Seed Contoh Musim (XMAS, NEWYR, WNTR)</span>
                        </button>
                      )}
                      <button
                        type="button"
                        className="erp-btn"
                        onClick={handleOpenNewSeason}
                        style={{ fontSize: 12, height: 34 }}
                      >
                        <Plus size={13} />
                        <span>+ Tambah Season Baru</span>
                      </button>
                    </div>
                  </td>
                </tr>
              ) : (
                filteredSeasons.map(s => {
                  const isSelected = s.id === selectedSeasonId;
                  return (
                    <tr
                      key={s.id}
                      onClick={() => setSelectedSeasonId(s.id)}
                      onDoubleClick={() => handleOpenEditSeason(s)}
                      style={{
                        cursor: 'pointer',
                        background: isSelected
                          ? 'rgba(37, 99, 235, 0.12)'
                          : 'transparent',
                        borderBottom: '1px solid var(--border, #e2e8f0)',
                        transition: 'background 0.12s'
                      }}
                      onMouseEnter={e => {
                        if (!isSelected) e.currentTarget.style.background = 'var(--surface-hover, #f1f5f9)';
                      }}
                      onMouseLeave={e => {
                        if (!isSelected) e.currentTarget.style.background = 'transparent';
                      }}
                    >
                      {/* Alias */}
                      <td style={{ padding: '8px 12px', fontWeight: 700, fontFamily: 'monospace', color: isSelected ? 'var(--brand, #2563eb)' : 'var(--text-main, #0f172a)' }}>
                        <span style={{
                          padding: '2px 6px',
                          borderRadius: 4,
                          background: 'var(--surface-hover, #f1f5f9)',
                          border: '1px solid var(--border, #e2e8f0)',
                          fontSize: 11.5
                        }}>
                          {s.alias || '--'}
                        </span>
                      </td>

                      {/* Name */}
                      <td style={{ padding: '8px 12px', fontWeight: 600, color: 'var(--text-main, #0f172a)' }}>
                        <div>{s.name}</div>
                        {s.description && (
                          <div style={{ fontSize: 11, color: 'var(--text-faint, #94a3b8)', marginTop: 1 }}>
                            {s.description}
                          </div>
                        )}
                      </td>

                      {/* From */}
                      <td style={{ padding: '8px 12px', color: 'var(--text-main, #0f172a)', whiteSpace: 'nowrap' }}>
                        {s.from_day_month || computeDayMonth(s.start_date || '') || '--N/A--'}
                      </td>

                      {/* To */}
                      <td style={{ padding: '8px 12px', color: 'var(--text-main, #0f172a)', whiteSpace: 'nowrap' }}>
                        {s.to_day_month || (s.end_date ? computeDayMonth(s.end_date) : '--N/A--')}
                      </td>

                      {/* Start Date */}
                      <td style={{ padding: '8px 12px', fontFamily: 'monospace', color: 'var(--text-sub, #475569)', whiteSpace: 'nowrap', fontSize: 11.5 }}>
                        {formatDisplayDate(s.start_date)}
                      </td>

                      {/* Expiry Date */}
                      <td style={{ padding: '8px 12px', fontFamily: 'monospace', color: s.expiry_date ? 'var(--text-sub, #475569)' : 'var(--text-faint, #94a3b8)', whiteSpace: 'nowrap', fontSize: 11.5 }}>
                        {formatDisplayDate(s.expiry_date)}
                      </td>

                      {/* Multiplier / Surcharge */}
                      <td style={{ padding: '8px 12px', whiteSpace: 'nowrap' }}>
                        <div style={{ fontWeight: 600, color: 'var(--text-main, #0f172a)' }}>
                          {s.rate_multiplier ? `${s.rate_multiplier}x` : '1.0x'}
                        </div>
                        {Number(s.flat_surcharge) > 0 && (
                          <div style={{ fontSize: 11, color: 'var(--text-sub, #64748b)' }}>
                            +Rp {Number(s.flat_surcharge).toLocaleString('id-ID')}
                          </div>
                        )}
                      </td>

                      {/* Season Type */}
                      <td style={{ padding: '8px 12px' }}>
                        <span
                          className="chip"
                          style={{
                            background: `${s.season_type_color || '#3b82f6'}18`,
                            color: s.season_type_color || '#3b82f6',
                            borderColor: `${s.season_type_color || '#3b82f6'}40`,
                            fontWeight: 600,
                            fontSize: 11,
                            padding: '2px 8px',
                            borderRadius: 4
                          }}
                        >
                          {s.season_type_name || 'Normal'}
                        </span>
                      </td>

                      {/* Status Aktif */}
                      <td style={{ padding: '8px 12px', textAlign: 'center' }}>
                        {s.is_active !== false ? (
                          <span className="chip chip-success" style={{ fontSize: 11, padding: '2px 8px', borderRadius: 4 }}>Aktif</span>
                        ) : (
                          <span className="chip chip-secondary" style={{ fontSize: 11, padding: '2px 8px', borderRadius: 4 }}>Nonaktif</span>
                        )}
                      </td>

                      {/* Aksi */}
                      <td style={{ padding: '8px 12px', textAlign: 'center' }}>
                        <div style={{ display: 'inline-flex', alignItems: 'center', gap: 4 }}>
                          <button
                            type="button"
                            className="erp-btn-icon"
                            onClick={e => {
                              e.stopPropagation();
                              handleOpenEditSeason(s);
                            }}
                            title="Edit Season"
                            style={{ width: 28, height: 28, borderRadius: 6, color: 'var(--brand, #2563eb)', border: '1px solid var(--border, #e2e8f0)' }}
                          >
                            <Edit2 size={13} />
                          </button>
                          <button
                            type="button"
                            className="erp-btn-icon"
                            onClick={e => {
                              e.stopPropagation();
                              setDeleteTarget(s);
                            }}
                            title="Hapus Season"
                            style={{ width: 28, height: 28, borderRadius: 6, color: '#ef4444', border: '1px solid rgba(239, 68, 68, 0.25)' }}
                          >
                            <Trash2 size={13} />
                          </button>
                        </div>
                      </td>
                    </tr>
                  );
                })
              )}
            </tbody>
          </table>
        </div>

        {/* ── C. STICKY FOOTER STATUS BAR (Flush Bottom) ── */}
        <div className="erp-status-footer" style={{
          height: 38,
          borderTop: '1px solid var(--border, #e2e8f0)',
          background: 'var(--surface, #ffffff)',
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'space-between',
          padding: '0 16px',
          fontSize: 12,
          color: 'var(--text-sub, #475569)',
          flexShrink: 0
        }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: 14 }}>
            <span>Total Musim: <strong>{seasonsData.length}</strong></span>
            <span>&bull;</span>
            <span style={{ color: '#10b981' }}>Aktif: <strong>{countActive}</strong></span>
            <span>&bull;</span>
            <span style={{ color: 'var(--text-faint, #94a3b8)' }}>Nonaktif: <strong>{countInactive}</strong></span>
            {activeSelectedItem && (
              <>
                <span>&bull;</span>
                <span style={{ color: 'var(--brand, #2563eb)' }}>
                  Terpilih: <strong>{activeSelectedItem.name}</strong> ({activeSelectedItem.alias || '--'})
                </span>
              </>
            )}
          </div>
          <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
            <span style={{ fontSize: 11, color: 'var(--text-faint, #94a3b8)' }}>
              Gunakan panah &uarr; &darr; untuk navigasi, Enter untuk mengedit
            </span>
            <button
              type="button"
              className="erp-btn erp-btn-primary"
              onClick={handleOpenNewSeason}
              style={{ height: 28, fontSize: 11.5, padding: '0 10px', display: 'inline-flex', alignItems: 'center', gap: 4 }}
            >
              <Plus size={12} />
              <span>+ Tambah Season</span>
            </button>
          </div>
        </div>

      </main>

      {/* ── MODAL: TAMBAH / EDIT SEASON (2 Column Groups, Centered Modal) ── */}
      {isSeasonModalOpen && (
        <div
          className="erp-drawer-overlay"
          style={{ alignItems: 'center', justifyContent: 'center', zIndex: 9999 }}
          onClick={() => setIsSeasonModalOpen(false)}
        >
          <div
            className="erp-modal"
            style={{
              width: '100%',
              maxWidth: 740,
              borderRadius: 12,
              display: 'flex',
              flexDirection: 'column',
              maxHeight: '90vh',
              overflow: 'hidden',
              boxShadow: '0 25px 50px -12px rgba(0, 0, 0, 0.35)',
              background: 'var(--surface, #ffffff)',
              border: '1px solid var(--border, #e2e8f0)',
              zIndex: 10000
            }}
            onClick={e => e.stopPropagation()}
          >
            {/* Modal Header (Matching Season Types & Anvieo standard) */}
            <div className="erp-modal-header" style={{
              padding: '12px 20px',
              borderBottom: '1px solid var(--border, #e2e8f0)',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'space-between',
              background: 'var(--surface, #ffffff)',
              flexShrink: 0
            }}>
              <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
                <div style={{
                  width: 34,
                  height: 34,
                  borderRadius: 7,
                  background: 'rgba(59, 130, 246, 0.1)',
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                  color: 'var(--brand, #2563eb)',
                  flexShrink: 0
                }}>
                  <Calendar size={18} />
                </div>
                <div>
                  <h2 style={{ fontSize: 15, fontWeight: 800, margin: 0, color: 'var(--text-main, #0f172a)', lineHeight: 1.2 }}>
                    {seasonEditId ? 'Perbarui Data Season' : 'Tambah Season Baru'}
                  </h2>
                  <p style={{ fontSize: 11.5, color: 'var(--text-sub, #64748b)', margin: 0, marginTop: 2, lineHeight: 1.2 }}>
                    Konfigurasi periode kalender musim dan penyesuaian tarif kamar
                  </p>
                </div>
              </div>

              {/* Status Toggle + Close in Header */}
              <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
                <label style={{
                  display: 'inline-flex',
                  alignItems: 'center',
                  gap: 6,
                  fontSize: 12,
                  fontWeight: 700,
                  color: seasonForm.is_active === false ? '#dc2626' : 'var(--text-main, #0f172a)',
                  cursor: 'pointer',
                  userSelect: 'none',
                  background: seasonForm.is_active === false ? 'rgba(239, 68, 68, 0.1)' : 'var(--surface-hover, #f1f5f9)',
                  padding: '4px 10px',
                  borderRadius: 6,
                  border: seasonForm.is_active === false ? '1px solid rgba(239, 68, 68, 0.3)' : '1px solid var(--border, #e2e8f0)',
                  transition: 'all 0.15s ease'
                }}>
                  <input
                    type="checkbox"
                    checked={seasonForm.is_active !== false}
                    onChange={e => setSeasonForm({ ...seasonForm, is_active: e.target.checked })}
                    style={{ width: 14, height: 14, accentColor: 'var(--brand, #2563eb)', cursor: 'pointer' }}
                  />
                  <span>{seasonForm.is_active !== false ? 'Aktif' : 'Nonaktif'}</span>
                </label>

                <button
                  type="button"
                  className="erp-modal-close"
                  onClick={() => setIsSeasonModalOpen(false)}
                  title="Tutup Formulir"
                  style={{
                    width: 28,
                    height: 28,
                    borderRadius: 6,
                    border: '1px solid var(--border, #e2e8f0)',
                    display: 'inline-flex',
                    alignItems: 'center',
                    justifyContent: 'center',
                    background: 'var(--surface, #ffffff)',
                    color: 'var(--text-main, #0f172a)',
                    cursor: 'pointer'
                  }}
                >
                  <X size={15} />
                </button>
              </div>
            </div>

            {/* Modal Body with 2 Column Groups */}
            <form onSubmit={handleSaveSeason} style={{ display: 'flex', flexDirection: 'column', flex: 1, minHeight: 0, margin: 0 }}>
              <div className="erp-modal-body erp-scroll" style={{
                padding: '16px 20px',
                display: 'flex',
                flexDirection: 'column',
                gap: 12,
                overflowY: 'auto',
                flex: 1
              }}>
                {/* 2 Kolom Group Berdampingan */}
                <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 14 }}>
                  
                  {/* ── GROUP 1: IDENTITAS & SALURAN ── */}
                  <div style={{
                    background: 'var(--surface-hover, #f8fafc)',
                    border: '1px solid var(--border, #e2e8f0)',
                    borderRadius: 8,
                    padding: '12px 14px',
                    display: 'flex',
                    flexDirection: 'column',
                    gap: 10
                  }}>
                    <div style={{
                      fontSize: 11,
                      fontWeight: 700,
                      color: 'var(--text-sub, #475569)',
                      textTransform: 'uppercase',
                      letterSpacing: '0.04em',
                      display: 'flex',
                      alignItems: 'center',
                      gap: 6
                    }}>
                      <Calendar size={13} color="var(--brand, #2563eb)" />
                      <span>Identitas &amp; Saluran Bisnis</span>
                    </div>

                    {/* Alias & Tipe Musim */}
                    <div style={{ display: 'grid', gridTemplateColumns: '110px 1fr', gap: 8 }}>
                      <div className="erp-field">
                        <label className="erp-label" style={{ fontSize: 11, fontWeight: 600, color: 'var(--text-sub, #475569)', marginBottom: 3 }}>
                          Alias / Kode *
                        </label>
                        <input
                          type="text"
                          className="erp-input"
                          placeholder="XMAS"
                          maxLength={10}
                          value={seasonForm.alias}
                          onChange={e => setSeasonForm({ ...seasonForm, alias: e.target.value.toUpperCase() })}
                          required
                          style={{ height: 32, fontSize: 12, textTransform: 'uppercase', fontFamily: 'monospace', fontWeight: 700 }}
                        />
                      </div>

                      <div className="erp-field">
                        <label className="erp-label" style={{ fontSize: 11, fontWeight: 600, color: 'var(--text-sub, #475569)', marginBottom: 3 }}>
                          Tipe Musim *
                        </label>
                        <select
                          className="erp-select"
                          value={seasonForm.season_type_id}
                          onChange={e => setSeasonForm({ ...seasonForm, season_type_id: e.target.value })}
                          required
                          style={{ height: 32, fontSize: 12 }}
                        >
                          <option value="">-- Pilih Tipe Musim --</option>
                          {seasonTypesData.map(st => (
                            <option key={st.id} value={st.id}>
                              {st.name} ({st.code})
                            </option>
                          ))}
                        </select>
                      </div>
                    </div>

                    {/* Nama Musim */}
                    <div className="erp-field">
                      <label className="erp-label" style={{ fontSize: 11, fontWeight: 600, color: 'var(--text-sub, #475569)', marginBottom: 3 }}>
                        Nama Lengkap Musim *
                      </label>
                      <input
                        type="text"
                        className="erp-input"
                        placeholder="Contoh: Christmas Holiday Season"
                        value={seasonForm.name}
                        onChange={e => setSeasonForm({ ...seasonForm, name: e.target.value })}
                        required
                        style={{ height: 32, fontSize: 12 }}
                      />
                    </div>

                    {/* Source Type */}
                    <div className="erp-field">
                      <label className="erp-label" style={{ fontSize: 11, fontWeight: 600, color: 'var(--text-sub, #475569)', marginBottom: 3 }}>
                        Source Type (Saluran Penjualan)
                      </label>
                      <select
                        className="erp-select"
                        value={seasonForm.source_type}
                        onChange={e => setSeasonForm({ ...seasonForm, source_type: e.target.value })}
                        style={{ height: 32, fontSize: 12 }}
                      >
                        <option value="">Semua Saluran (Berlaku Umum)</option>
                        <option value="direct">Direct Guest</option>
                        <option value="ota">Online Travel Agent (OTA)</option>
                        <option value="corporate">Corporate / B2B</option>
                        <option value="agent">Travel Agent</option>
                        <option value="government">Government</option>
                      </select>
                    </div>

                    {/* Specific Business Source */}
                    <div className="erp-field">
                      <label className="erp-label" style={{ fontSize: 11, fontWeight: 600, color: 'var(--text-sub, #475569)', marginBottom: 3 }}>
                        Specific Business Source
                      </label>
                      <select
                        className="erp-select"
                        value={seasonForm.business_source_id}
                        onChange={e => setSeasonForm({ ...seasonForm, business_source_id: e.target.value })}
                        style={{ height: 32, fontSize: 12 }}
                      >
                        <option value="">-- Semua Sumber Bisnis --</option>
                        {businessSourcesData.map(bs => (
                          <option key={bs.id} value={bs.id}>
                            {bs.name} {bs.code || bs.alias ? `(${bs.code || bs.alias})` : ''}
                          </option>
                        ))}
                      </select>
                    </div>

                  </div>

                  {/* ── GROUP 2: PERIODE & TARIF ── */}
                  <div style={{
                    background: 'var(--surface-hover, #f8fafc)',
                    border: '1px solid var(--border, #e2e8f0)',
                    borderRadius: 8,
                    padding: '12px 14px',
                    display: 'flex',
                    flexDirection: 'column',
                    gap: 10
                  }}>
                    <div style={{
                      fontSize: 11,
                      fontWeight: 700,
                      color: 'var(--text-sub, #475569)',
                      textTransform: 'uppercase',
                      letterSpacing: '0.04em',
                      display: 'flex',
                      alignItems: 'center',
                      gap: 6
                    }}>
                      <DollarSign size={13} color="var(--brand, #2563eb)" />
                      <span>Periode Kalender &amp; Tarif</span>
                    </div>

                    {/* Tanggal Mulai & Tanggal Selesai */}
                    <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 8 }}>
                      <div className="erp-field">
                        <label className="erp-label" style={{ fontSize: 11, fontWeight: 600, color: 'var(--text-sub, #475569)', marginBottom: 3 }}>
                          Tanggal Mulai *
                        </label>
                        <input
                          type="date"
                          className="erp-input"
                          value={seasonForm.start_date}
                          onChange={e => {
                            const val = e.target.value;
                            setSeasonForm({
                              ...seasonForm,
                              start_date: val,
                              from_day_month: computeDayMonth(val)
                            });
                          }}
                          required
                          style={{ height: 32, fontSize: 12 }}
                        />
                      </div>

                      <div className="erp-field">
                        <label className="erp-label" style={{ fontSize: 11, fontWeight: 600, color: 'var(--text-sub, #475569)', marginBottom: 3 }}>
                          Tanggal Selesai
                        </label>
                        <input
                          type="date"
                          className="erp-input"
                          value={seasonForm.end_date}
                          onChange={e => {
                            const val = e.target.value;
                            setSeasonForm({
                              ...seasonForm,
                              end_date: val,
                              to_day_month: computeDayMonth(val)
                            });
                          }}
                          style={{ height: 32, fontSize: 12 }}
                        />
                      </div>
                    </div>

                    {/* Dari (Hari-Bulan) & Sampai (Hari-Bulan) */}
                    <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 10 }}>
                      {/* Dari (Hari-Bulan) */}
                      <div className="erp-field">
                        <label className="erp-label" style={{ fontSize: 11, fontWeight: 600, color: 'var(--text-sub, #475569)', marginBottom: 3 }}>
                          Dari (Hari-Bulan)
                        </label>
                        <div style={{ display: 'flex', gap: 6 }}>
                          <select
                            className="erp-select"
                            value={parseDayMonth(seasonForm.from_day_month).day}
                            onChange={e => handleDayMonthChange('from_day_month', 'day', e.target.value)}
                            style={{ height: 32, fontSize: 12, width: 70, flexShrink: 0 }}
                            title="Pilih Tanggal / Hari"
                          >
                            <option value="">Tgl</option>
                            {Array.from({ length: 31 }, (_, i) => i + 1).map(d => (
                              <option key={d} value={String(d)}>{d}</option>
                            ))}
                          </select>
                          <select
                            className="erp-select"
                            value={parseDayMonth(seasonForm.from_day_month).month}
                            onChange={e => handleDayMonthChange('from_day_month', 'month', e.target.value)}
                            style={{ height: 32, fontSize: 12, flex: 1 }}
                            title="Pilih Bulan"
                          >
                            <option value="">-- Pilih Bulan --</option>
                            {MONTH_OPTIONS.map(m => (
                              <option key={m.value} value={m.value}>{m.label} ({m.value})</option>
                            ))}
                          </select>
                        </div>
                      </div>

                      {/* Sampai (Hari-Bulan) */}
                      <div className="erp-field">
                        <label className="erp-label" style={{ fontSize: 11, fontWeight: 600, color: 'var(--text-sub, #475569)', marginBottom: 3 }}>
                          Sampai (Hari-Bulan)
                        </label>
                        <div style={{ display: 'flex', gap: 6 }}>
                          <select
                            className="erp-select"
                            value={parseDayMonth(seasonForm.to_day_month).day}
                            onChange={e => handleDayMonthChange('to_day_month', 'day', e.target.value)}
                            style={{ height: 32, fontSize: 12, width: 70, flexShrink: 0 }}
                            title="Pilih Tanggal / Hari"
                          >
                            <option value="">Tgl</option>
                            {Array.from({ length: 31 }, (_, i) => i + 1).map(d => (
                              <option key={d} value={String(d)}>{d}</option>
                            ))}
                          </select>
                          <select
                            className="erp-select"
                            value={parseDayMonth(seasonForm.to_day_month).month}
                            onChange={e => handleDayMonthChange('to_day_month', 'month', e.target.value)}
                            style={{ height: 32, fontSize: 12, flex: 1 }}
                            title="Pilih Bulan"
                          >
                            <option value="">-- Pilih Bulan --</option>
                            {MONTH_OPTIONS.map(m => (
                              <option key={m.value} value={m.value}>{m.label} ({m.value})</option>
                            ))}
                          </select>
                        </div>
                      </div>
                    </div>

                    {/* Tanggal Kedaluwarsa */}
                    <div className="erp-field">
                      <label className="erp-label" style={{ fontSize: 11, fontWeight: 600, color: 'var(--text-sub, #475569)', marginBottom: 3 }}>
                        Tanggal Kedaluwarsa Aturan
                      </label>
                      <input
                        type="date"
                        className="erp-input"
                        value={seasonForm.expiry_date}
                        onChange={e => setSeasonForm({ ...seasonForm, expiry_date: e.target.value })}
                        style={{ height: 32, fontSize: 12 }}
                      />
                    </div>

                    {/* Multiplier & Surcharge */}
                    <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 8 }}>
                      <div className="erp-field">
                        <label className="erp-label" style={{ fontSize: 11, fontWeight: 600, color: 'var(--text-sub, #475569)', marginBottom: 3 }}>
                          Multiplier Tarif (x)
                        </label>
                        <input
                          type="number"
                          step="0.05"
                          min="0.1"
                          max="10.0"
                          className="erp-input"
                          placeholder="1.0"
                          value={seasonForm.rate_multiplier}
                          onChange={e => setSeasonForm({ ...seasonForm, rate_multiplier: parseFloat(e.target.value) || 1.0 })}
                          style={{ height: 32, fontSize: 12 }}
                        />
                      </div>

                      <div className="erp-field">
                        <label className="erp-label" style={{ fontSize: 11, fontWeight: 600, color: 'var(--text-sub, #475569)', marginBottom: 3 }}>
                          Flat Surcharge (+Rp)
                        </label>
                        <input
                          type="number"
                          step="5000"
                          min="0"
                          className="erp-input"
                          placeholder="0"
                          value={seasonForm.flat_surcharge}
                          onChange={e => setSeasonForm({ ...seasonForm, flat_surcharge: parseFloat(e.target.value) || 0 })}
                          style={{ height: 32, fontSize: 12 }}
                        />
                      </div>
                    </div>

                  </div>
                </div>

                {/* Seksi Keterangan Operasional (Bawah Full-Width) */}
                <div className="erp-field" style={{ marginTop: 2 }}>
                  <label className="erp-label" style={{ fontSize: 11, fontWeight: 600, color: 'var(--text-sub, #475569)', marginBottom: 3 }}>
                    Keterangan / Catatan Operasional
                  </label>
                  <input
                    type="text"
                    className="erp-input"
                    placeholder="Catatan tambahan untuk tim reservasi dan front desk..."
                    value={seasonForm.description}
                    onChange={e => setSeasonForm({ ...seasonForm, description: e.target.value })}
                    style={{ height: 32, fontSize: 12 }}
                  />
                </div>

              </div>

              {/* Modal Footer */}
              <div className="erp-modal-footer" style={{
                padding: '12px 20px',
                borderTop: '1px solid var(--border, #e2e8f0)',
                display: 'flex',
                justifyContent: 'flex-end',
                alignItems: 'center',
                gap: 10,
                background: 'var(--surface, #ffffff)',
                flexShrink: 0
              }}>
                <button
                  type="button"
                  className="erp-btn"
                  onClick={() => setIsSeasonModalOpen(false)}
                  disabled={isSeasonSaving}
                  style={{ height: 32, fontSize: 12, padding: '0 14px' }}
                >
                  Batal
                </button>
                <button
                  type="submit"
                  disabled={isSeasonSaving}
                  className="erp-btn erp-btn-primary"
                  style={{ height: 32, fontSize: 12, padding: '0 16px', display: 'inline-flex', alignItems: 'center', gap: 6, fontWeight: 600 }}
                >
                  <Save size={14} />
                  <span>{isSeasonSaving ? 'Menyimpan...' : (seasonEditId ? 'Perbarui Season' : 'Simpan Season Baru')}</span>
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* ── MODAL KONFIRMASI HAPUS DATA ── */}
      {deleteTarget && (
        <div className="erp-drawer-overlay" onClick={() => setDeleteTarget(null)} style={{ zIndex: 99999 }}>
          <div
            className="erp-modal"
            style={{
              width: 420,
              maxWidth: '90vw',
              background: 'var(--surface, #ffffff)',
              borderRadius: 10,
              padding: '20px',
              border: '1px solid var(--border, #e2e8f0)',
              boxShadow: '0 8px 30px rgba(0, 0, 0, 0.2)'
            }}
            onClick={e => e.stopPropagation()}
          >
            <div style={{ display: 'flex', alignItems: 'flex-start', gap: 12, marginBottom: 16 }}>
              <div style={{
                width: 36,
                height: 36,
                borderRadius: '50%',
                background: 'rgba(239, 68, 68, 0.1)',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                color: '#ef4444',
                flexShrink: 0
              }}>
                <Trash2 size={18} />
              </div>
              <div>
                <h4 style={{ margin: '0 0 4px', fontSize: 15, fontWeight: 700, color: 'var(--text-main, #0f172a)' }}>
                  Hapus Konfigurasi Season
                </h4>
                <p style={{ margin: 0, fontSize: 12.5, color: 'var(--text-sub, #64748b)', lineHeight: 1.5 }}>
                  Apakah Anda yakin ingin menghapus season <strong>&ldquo;{deleteTarget.name}&rdquo;</strong> ({deleteTarget.alias || '--'})? Tindakan ini tidak dapat dibatalkan.
                </p>
              </div>
            </div>

            <div style={{ display: 'flex', justifyContent: 'flex-end', gap: 10 }}>
              <button
                type="button"
                className="erp-btn"
                onClick={() => setDeleteTarget(null)}
                style={{ height: 32, fontSize: 12, padding: '0 14px' }}
              >
                Batal
              </button>
              <button
                type="button"
                className="erp-btn erp-btn-danger"
                disabled={deleting}
                onClick={handleDeleteConfirm}
                style={{ height: 32, fontSize: 12, padding: '0 16px', background: '#ef4444', color: '#ffffff', border: 'none' }}
              >
                {deleting ? 'Menghapus...' : 'Ya, Hapus'}
              </button>
            </div>
          </div>
        </div>
      )}

    </div>
  );
}

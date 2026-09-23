'use client';

import React, { useState, useEffect, useCallback, useMemo } from 'react';
import {
  Calendar, Plus, Edit2, Trash2, RefreshCw, Search,
  CheckCircle, AlertCircle, X, Check, Globe, Download,
  Sliders, Flag, Radio, Shield, Save, RotateCcw
} from 'lucide-react';
import Link from 'next/link';
import {
  holidayMasterService,
  NationalHolidayItem,
  SeasonLevel,
  SEED_HOLIDAYS_2026
} from '@/lib/holidayMasterService';

export default function NationalHolidaysPage() {
  // ── State ──────────────────────────────────────────────────
  const [holidays, setHolidays] = useState<NationalHolidayItem[]>([]);
  const [loading, setLoading] = useState<boolean>(true);
  const [search, setSearch] = useState<string>('');
  const [selectedYear, setSelectedYear] = useState<string>('2026');
  const [filterSeason, setFilterSeason] = useState<string>('all');

  // Form / Drawer state
  const [isDrawerOpen, setIsDrawerOpen] = useState<boolean>(false);
  const [editingItem, setEditingItem] = useState<NationalHolidayItem | null>(null);
  const [form, setForm] = useState<Partial<NationalHolidayItem>>({
    date: '2026-01-01',
    title: '',
    category: 'national_holiday',
    season_level: 'high',
    description: '',
    is_active: true,
  });

  // API Sync Modal State
  const [isApiModalOpen, setIsApiModalOpen] = useState<boolean>(false);
  const [apiYear, setApiYear] = useState<number>(2026);
  const [apiFetching, setApiFetching] = useState<boolean>(false);
  const [apiPreviewList, setApiPreviewList] = useState<NationalHolidayItem[] | null>(null);
  const [apiError, setApiError] = useState<string | null>(null);
  const [apiMode, setApiMode] = useState<'merge' | 'replace'>('merge');

  // Toast
  const [toast, setToast] = useState<{ msg: string; ok: boolean } | null>(null);
  const notify = (msg: string, ok = true) => {
    setToast({ msg, ok });
    setTimeout(() => setToast(null), 3500);
  };

  // ── Load Data ──────────────────────────────────────────────
  const loadData = useCallback(() => {
    setLoading(true);
    try {
      const list = holidayMasterService.getHolidays();
      setHolidays(list);
    } catch (e: any) {
      notify('Gagal memuat data libur nasional: ' + e.message, false);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadData();
    const unsubscribe = holidayMasterService.subscribe((updated) => {
      setHolidays(updated);
    });
    return unsubscribe;
  }, [loadData]);

  // Available Years
  const availableYears = useMemo(() => {
    const years = new Set<string>(['2025', '2026', '2027']);
    holidays.forEach((h) => {
      if (h.date) {
        years.add(h.date.slice(0, 4));
      }
    });
    return Array.from(years).sort();
  }, [holidays]);

  // ── Filtered Holidays ──────────────────────────────────────
  const filteredHolidays = useMemo(() => {
    return holidays.filter((h) => {
      if (selectedYear !== 'all' && !h.date.startsWith(selectedYear)) {
        return false;
      }
      if (filterSeason !== 'all' && h.season_level !== filterSeason) {
        return false;
      }
      if (!search.trim()) return true;
      const q = search.toLowerCase();
      return (
        h.title.toLowerCase().includes(q) ||
        (h.description || '').toLowerCase().includes(q) ||
        h.date.includes(q)
      );
    });
  }, [holidays, selectedYear, filterSeason, search]);

  // Summary Metrics
  const stats = useMemo(() => {
    const list = selectedYear === 'all' ? holidays : holidays.filter((h) => h.date.startsWith(selectedYear));
    const high = list.filter((h) => h.season_level === 'high').length;
    const medium = list.filter((h) => h.season_level === 'medium').length;
    const normal = list.filter((h) => h.season_level === 'normal').length;
    return { total: list.length, high, medium, normal };
  }, [holidays, selectedYear]);

  // ── CRUD Handlers ──────────────────────────────────────────
  const handleOpenCreate = () => {
    setEditingItem(null);
    setForm({
      date: `${selectedYear !== 'all' ? selectedYear : '2026'}-01-01`,
      title: '',
      category: 'national_holiday',
      season_level: 'high',
      description: '',
      is_active: true,
    });
    setIsDrawerOpen(true);
  };

  const handleOpenEdit = (item: NationalHolidayItem) => {
    setEditingItem(item);
    setForm({ ...item });
    setIsDrawerOpen(true);
  };

  const handleSaveForm = (e: React.FormEvent) => {
    e.preventDefault();
    if (!form.date || !form.title?.trim()) {
      notify('Tanggal dan Nama Libur wajib diisi', false);
      return;
    }

    try {
      holidayMasterService.upsertHoliday({
        id: editingItem?.id,
        date: form.date,
        title: form.title.trim(),
        category: form.category || 'national_holiday',
        season_level: (form.season_level as SeasonLevel) || 'high',
        description: form.description?.trim() || '',
        is_active: form.is_active ?? true,
        source: editingItem ? editingItem.source : 'manual',
      });
      notify(editingItem ? 'Data libur berhasil diperbarui' : 'Hari libur baru berhasil ditambahkan');
      setIsDrawerOpen(false);
    } catch (err: any) {
      notify('Gagal menyimpan data: ' + err.message, false);
    }
  };

  const handleDelete = (item: NationalHolidayItem) => {
    if (!confirm(`Hapus hari libur "${item.title}" (${item.date})?`)) return;
    try {
      holidayMasterService.deleteHoliday(item.id);
      notify(`Hari libur "${item.title}" telah dihapus.`);
    } catch (err: any) {
      notify('Gagal menghapus data: ' + err.message, false);
    }
  };

  const handleToggleActive = (item: NationalHolidayItem) => {
    try {
      holidayMasterService.upsertHoliday({
        ...item,
        is_active: !item.is_active,
      });
      notify(`Status "${item.title}" diubah menjadi ${!item.is_active ? 'Aktif' : 'Non-Aktif'}`);
    } catch (err: any) {
      notify('Gagal mengubah status: ' + err.message, false);
    }
  };

  const handleResetToSeed = () => {
    if (!confirm('Kembalikan seluruh data ke Seed Resmi Libur Nasional 2026? Perubahan kustom Anda akan direset.')) return;
    holidayMasterService.resetToSeed();
    notify('Data berhasil direset ke Seed Resmi 2026.');
  };

  // ── API Sync Handlers ──────────────────────────────────────
  const handleOpenApiModal = () => {
    setApiYear(Number(selectedYear !== 'all' ? selectedYear : '2026'));
    setApiPreviewList(null);
    setApiError(null);
    setIsApiModalOpen(true);
  };

  const handleFetchFromApi = async () => {
    setApiFetching(true);
    setApiError(null);
    try {
      const data = await holidayMasterService.fetchFromPublicApi(apiYear);
      setApiPreviewList(data);
      notify(`Berhasil menemukan ${data.length} hari libur nasional untuk tahun ${apiYear}`);
    } catch (err: any) {
      setApiError(err.message || 'Terjadi kesalahan saat memanggil API Libur Nasional.');
    } finally {
      setApiFetching(false);
    }
  };

  const handleApplyApiData = () => {
    if (!apiPreviewList || apiPreviewList.length === 0) return;

    try {
      let current = [...holidayMasterService.getHolidays()];
      if (apiMode === 'replace') {
        // Remove all items for this year, then insert new
        current = current.filter((h) => !h.date.startsWith(String(apiYear)));
      }

      apiPreviewList.forEach((incoming) => {
        const existingIdx = current.findIndex((c) => c.date === incoming.date);
        if (existingIdx >= 0) {
          current[existingIdx] = {
            ...current[existingIdx],
            title: incoming.title,
            category: incoming.category,
            season_level: incoming.season_level,
            source: 'api_sync',
            updated_at: new Date().toISOString(),
          };
        } else {
          current.push(incoming);
        }
      });

      current.sort((a, b) => a.date.localeCompare(b.date));
      holidayMasterService.saveHolidays(current);
      notify(`Sukses menyimpan ${apiPreviewList.length} hari libur dari API untuk tahun ${apiYear}!`);
      setIsApiModalOpen(false);
    } catch (err: any) {
      notify('Gagal menyimpan hasil sinkronisasi API: ' + err.message, false);
    }
  };

  // ── Format Helper ──────────────────────────────────────────
  const formatDayName = (dateStr: string) => {
    try {
      const d = new Date(dateStr + 'T00:00:00');
      return d.toLocaleDateString('id-ID', { weekday: 'long' });
    } catch {
      return '-';
    }
  };

  const formatDateDisplay = (dateStr: string) => {
    try {
      const d = new Date(dateStr + 'T00:00:00');
      return d.toLocaleDateString('id-ID', { day: 'numeric', month: 'short', year: 'numeric' });
    } catch {
      return dateStr;
    }
  };

  return (
    <div className="erp-page" style={{ padding: 16 }}>
      {/* ── TOPBAR HEADER ────────────────────────────────────── */}
      <header className="erp-topbar" style={{ marginBottom: 16 }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: 12 }}>
          <div style={{
            width: 38,
            height: 38,
            borderRadius: 8,
            background: 'rgba(234, 88, 12, 0.12)',
            border: '1px solid rgba(234, 88, 12, 0.3)',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            color: '#ea580c',
            flexShrink: 0,
          }}>
            <Calendar size={20} />
          </div>
          <div>
            <div className="erp-topbar-title" style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
              <span>Master Libur Nasional &amp; Event</span>
              <span style={{ fontSize: 11, fontWeight: 600, color: 'var(--text-faint)', fontFamily: 'monospace' }}>
                Source / Season
              </span>
            </div>
            <div className="erp-topbar-sub">
              Hotel Configuration &middot; Klasifikasi Season Front Office (Merah: High Season, Oranye: Sedang, Biru: Normal) &middot; {filteredHolidays.length} terdaftar
            </div>
          </div>
        </div>

        <div style={{ display: 'flex', alignItems: 'center', gap: 8, flexWrap: 'wrap' }}>
          <button
            type="button"
            className="erp-btn"
            onClick={handleResetToSeed}
            title="Reset ke Seed Resmi 2026"
            style={{ display: 'inline-flex', alignItems: 'center', gap: 6, height: 32, fontSize: 11.5 }}
          >
            <RotateCcw size={13} />
            <span>Reset Seed 2026</span>
          </button>

          <button
            type="button"
            className="erp-btn"
            onClick={handleOpenApiModal}
            title="Tarik Data Libur Nasional Otomatis dari API Publik"
            style={{ display: 'inline-flex', alignItems: 'center', gap: 6, height: 32, fontSize: 11.5, borderColor: '#3b82f6', color: '#2563eb' }}
          >
            <Download size={13} />
            <span>Tarik Data API</span>
          </button>

          <button
            type="button"
            className="erp-btn erp-btn-primary"
            onClick={handleOpenCreate}
            title="Tambah Hari Libur / Event Manual"
            style={{ display: 'inline-flex', alignItems: 'center', gap: 6, height: 32, fontSize: 11.5, fontWeight: 600 }}
          >
            <Plus size={14} />
            <span>Tambah Libur Manual</span>
          </button>
        </div>
      </header>

      {/* ── TOAST ALERT ──────────────────────────────────────── */}
      {toast && (
        <div style={{
          position: 'fixed',
          top: 20,
          right: 20,
          zIndex: 99999,
          display: 'flex',
          alignItems: 'center',
          gap: 10,
          padding: '10px 18px',
          borderRadius: 8,
          background: toast.ok ? '#10b981' : '#ef4444',
          color: '#fff',
          fontWeight: 600,
          fontSize: 12.5,
          boxShadow: '0 6px 18px rgba(0,0,0,0.2)',
        }}>
          {toast.ok ? <CheckCircle size={16} /> : <AlertCircle size={16} />}
          <span>{toast.msg}</span>
        </div>
      )}

      {/* ── KPI METRICS CARDS ────────────────────────────────── */}
      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(200px, 1fr))', gap: 12, marginBottom: 14 }}>
        <div className="erp-card" style={{ padding: '12px 16px', display: 'flex', alignItems: 'center', gap: 12 }}>
          <div style={{ width: 34, height: 34, borderRadius: 8, background: 'rgba(59, 130, 246, 0.12)', color: '#2563eb', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
            <Calendar size={18} />
          </div>
          <div>
            <div style={{ fontSize: 11, color: 'var(--text-sub)', fontWeight: 600 }}>Total Hari Libur ({selectedYear})</div>
            <div style={{ fontSize: 18, fontWeight: 800, color: 'var(--text-main)' }}>{stats.total} Tanggal</div>
          </div>
        </div>

        <div className="erp-card" style={{ padding: '12px 16px', display: 'flex', alignItems: 'center', gap: 12 }}>
          <div style={{ width: 34, height: 34, borderRadius: 8, background: 'rgba(239, 68, 68, 0.12)', color: '#ef4444', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
            <Flag size={18} fill="currentColor" />
          </div>
          <div>
            <div style={{ fontSize: 11, color: '#ef4444', fontWeight: 700 }}>High Season (Merah + Radar)</div>
            <div style={{ fontSize: 18, fontWeight: 800, color: '#ef4444' }}>{stats.high} Hari</div>
          </div>
        </div>

        <div className="erp-card" style={{ padding: '12px 16px', display: 'flex', alignItems: 'center', gap: 12 }}>
          <div style={{ width: 34, height: 34, borderRadius: 8, background: 'rgba(234, 88, 12, 0.12)', color: '#ea580c', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
            <Flag size={18} fill="currentColor" />
          </div>
          <div>
            <div style={{ fontSize: 11, color: '#ea580c', fontWeight: 700 }}>Sedang (Oranye)</div>
            <div style={{ fontSize: 18, fontWeight: 800, color: '#ea580c' }}>{stats.medium} Hari</div>
          </div>
        </div>

        <div className="erp-card" style={{ padding: '12px 16px', display: 'flex', alignItems: 'center', gap: 12 }}>
          <div style={{ width: 34, height: 34, borderRadius: 8, background: 'rgba(37, 99, 235, 0.12)', color: '#2563eb', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
            <Flag size={18} fill="currentColor" />
          </div>
          <div>
            <div style={{ fontSize: 11, color: '#2563eb', fontWeight: 700 }}>Normal Season (Biru)</div>
            <div style={{ fontSize: 18, fontWeight: 800, color: '#2563eb' }}>{stats.normal} Hari</div>
          </div>
        </div>
      </div>

      {/* ── FILTER & SEARCH TOOLBAR ──────────────────────────── */}
      <div className="erp-card" style={{ padding: '10px 14px', marginBottom: 12, display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 12, flexWrap: 'wrap' }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: 8, flexWrap: 'wrap' }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
            <span style={{ fontSize: 11, fontWeight: 700, color: 'var(--text-sub)' }}>Tahun:</span>
            <select
              className="erp-select"
              value={selectedYear}
              onChange={(e) => setSelectedYear(e.target.value)}
              style={{ height: 30, fontSize: 11.5, fontWeight: 700, minWidth: 90 }}
            >
              <option value="all">Semua Tahun</option>
              {availableYears.map((yr) => (
                <option key={yr} value={yr}>{yr}</option>
              ))}
            </select>
          </div>

          <div style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
            <span style={{ fontSize: 11, fontWeight: 700, color: 'var(--text-sub)' }}>Season:</span>
            <select
              className="erp-select"
              value={filterSeason}
              onChange={(e) => setFilterSeason(e.target.value)}
              style={{ height: 30, fontSize: 11.5, minWidth: 140 }}
            >
              <option value="all">Semua Season</option>
              <option value="high">High Season (Merah)</option>
              <option value="medium">Sedang (Oranye)</option>
              <option value="normal">Normal (Biru)</option>
            </select>
          </div>
        </div>

        <div style={{ display: 'flex', alignItems: 'center', gap: 6, position: 'relative', width: 260 }}>
          <Search size={13} style={{ position: 'absolute', left: 9, color: 'var(--text-sub)', pointerEvents: 'none' }} />
          <input
            type="text"
            className="erp-input"
            placeholder="Cari hari libur / event..."
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            style={{ paddingLeft: 28, height: 30, fontSize: 11.5, width: '100%' }}
          />
          {search && (
            <button
              type="button"
              onClick={() => setSearch('')}
              style={{ position: 'absolute', right: 8, background: 'transparent', border: 'none', cursor: 'pointer', color: 'var(--text-sub)' }}
            >
              <X size={12} />
            </button>
          )}
        </div>
      </div>

      {/* ── TABLE LIST ───────────────────────────────────────── */}
      <div className="erp-card" style={{ padding: 0, overflow: 'hidden' }}>
        <div style={{ overflowX: 'auto' }}>
          <table className="erp-table" style={{ width: '100%', borderCollapse: 'collapse' }}>
            <thead>
              <tr style={{ background: 'var(--surface-hover)' }}>
                <th style={{ width: 120, padding: '10px 12px', fontSize: 11 }}>Tanggal</th>
                <th style={{ width: 100, padding: '10px 12px', fontSize: 11 }}>Hari</th>
                <th style={{ padding: '10px 12px', fontSize: 11 }}>Nama Hari Libur &amp; Event</th>
                <th style={{ width: 140, padding: '10px 12px', fontSize: 11 }}>Jenis</th>
                <th style={{ width: 160, padding: '10px 12px', fontSize: 11 }}>Penanda Season (FO)</th>
                <th style={{ padding: '10px 12px', fontSize: 11 }}>Catatan / Kebijakan Operasional</th>
                <th style={{ width: 80, padding: '10px 12px', fontSize: 11, textAlign: 'center' }}>Status</th>
                <th style={{ width: 90, padding: '10px 12px', fontSize: 11, textAlign: 'center' }}>Aksi</th>
              </tr>
            </thead>
            <tbody>
              {filteredHolidays.length === 0 ? (
                <tr>
                  <td colSpan={8} style={{ textAlign: 'center', padding: '40px 20px', color: 'var(--text-sub)' }}>
                    Tidak ada data hari libur yang cocok dengan filter.
                  </td>
                </tr>
              ) : (
                filteredHolidays.map((item) => {
                  const isHigh = item.season_level === 'high';
                  const isMedium = item.season_level === 'medium';
                  const isNormal = item.season_level === 'normal';

                  return (
                    <tr key={item.id} style={{ borderBottom: '1px solid var(--border)', opacity: item.is_active ? 1 : 0.6 }}>
                      {/* Tanggal */}
                      <td style={{ padding: '9px 12px', fontSize: 11.5, fontWeight: 700, fontFamily: 'monospace' }}>
                        {item.date}
                      </td>

                      {/* Hari */}
                      <td style={{ padding: '9px 12px', fontSize: 11.5, color: 'var(--text-sub)', fontWeight: 600 }}>
                        {formatDayName(item.date)}
                      </td>

                      {/* Nama Libur */}
                      <td style={{ padding: '9px 12px' }}>
                        <div style={{ fontSize: 12, fontWeight: 700, color: 'var(--text-main)' }}>{item.title}</div>
                        <div style={{ fontSize: 10, color: 'var(--text-sub)', marginTop: 2 }}>
                          {formatDateDisplay(item.date)}
                          {item.source === 'api_sync' && <span style={{ marginLeft: 6, color: '#3b82f6', fontWeight: 600 }}>[API Sync]</span>}
                        </div>
                      </td>

                      {/* Jenis */}
                      <td style={{ padding: '9px 12px' }}>
                        {item.category === 'national_holiday' ? (
                          <span style={{ fontSize: 10.5, fontWeight: 700, background: 'rgba(239, 68, 68, 0.1)', color: '#dc2626', padding: '2px 8px', borderRadius: 4 }}>
                            Libur Nasional
                          </span>
                        ) : item.category === 'joint_leave' ? (
                          <span style={{ fontSize: 10.5, fontWeight: 700, background: 'rgba(245, 158, 11, 0.1)', color: '#d97706', padding: '2px 8px', borderRadius: 4 }}>
                            Cuti Bersama
                          </span>
                        ) : (
                          <span style={{ fontSize: 10.5, fontWeight: 700, background: 'rgba(59, 130, 246, 0.1)', color: '#2563eb', padding: '2px 8px', borderRadius: 4 }}>
                            Event Khusus
                          </span>
                        )}
                      </td>

                      {/* Penanda Season FO */}
                      <td style={{ padding: '9px 12px' }}>
                        {isHigh && (
                          <span style={{
                            display: 'inline-flex',
                            alignItems: 'center',
                            gap: 5,
                            fontSize: 10.5,
                            fontWeight: 800,
                            background: '#ef4444',
                            color: '#ffffff',
                            padding: '2px 8px',
                            borderRadius: 12,
                            boxShadow: '0 0 0 2px rgba(239, 68, 68, 0.25)',
                          }}>
                            <Flag size={9} fill="#ffffff" />
                            <span>HIGH SEASON (Merah)</span>
                          </span>
                        )}
                        {isMedium && (
                          <span style={{
                            display: 'inline-flex',
                            alignItems: 'center',
                            gap: 5,
                            fontSize: 10.5,
                            fontWeight: 800,
                            background: '#ea580c',
                            color: '#ffffff',
                            padding: '2px 8px',
                            borderRadius: 12,
                          }}>
                            <Flag size={9} fill="#ffffff" />
                            <span>SEDANG (Oranye)</span>
                          </span>
                        )}
                        {isNormal && (
                          <span style={{
                            display: 'inline-flex',
                            alignItems: 'center',
                            gap: 5,
                            fontSize: 10.5,
                            fontWeight: 800,
                            background: '#2563eb',
                            color: '#ffffff',
                            padding: '2px 8px',
                            borderRadius: 12,
                          }}>
                            <Flag size={9} fill="#ffffff" />
                            <span>NORMAL (Biru)</span>
                          </span>
                        )}
                      </td>

                      {/* Catatan Surcharge FO */}
                      <td style={{ padding: '9px 12px', fontSize: 11, color: 'var(--text-sub)' }}>
                        {item.description || '-'}
                      </td>

                      {/* Status */}
                      <td style={{ padding: '9px 12px', textAlign: 'center' }}>
                        <button
                          type="button"
                          onClick={() => handleToggleActive(item)}
                          title={item.is_active ? 'Nonaktifkan' : 'Aktifkan'}
                          style={{
                            border: 'none',
                            background: 'transparent',
                            cursor: 'pointer',
                            fontSize: 10.5,
                            fontWeight: 700,
                            color: item.is_active ? '#10b981' : 'var(--text-muted)',
                          }}
                        >
                          {item.is_active ? '● Aktif' : '○ Non-Aktif'}
                        </button>
                      </td>

                      {/* Aksi */}
                      <td style={{ padding: '9px 12px', textAlign: 'center' }}>
                        <div style={{ display: 'inline-flex', alignItems: 'center', gap: 4 }}>
                          <button
                            type="button"
                            className="erp-btn"
                            onClick={() => handleOpenEdit(item)}
                            title="Edit Data"
                            style={{ height: 26, width: 26, padding: 0, display: 'inline-flex', alignItems: 'center', justifyContent: 'center' }}
                          >
                            <Edit2 size={12} />
                          </button>
                          <button
                            type="button"
                            className="erp-btn"
                            onClick={() => handleDelete(item)}
                            title="Hapus Data"
                            style={{ height: 26, width: 26, padding: 0, display: 'inline-flex', alignItems: 'center', justifyContent: 'center', color: '#ef4444' }}
                          >
                            <Trash2 size={12} />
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
      </div>

      {/* ── MODAL FORM TAMBAH / EDIT MANUAL ───────────────────── */}
      {isDrawerOpen && (
        <div style={{
          position: 'fixed',
          inset: 0,
          background: 'rgba(0,0,0,0.5)',
          backdropFilter: 'blur(3px)',
          zIndex: 99999,
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'center',
          padding: 16,
        }}>
          <div className="erp-card" style={{ width: 500, maxWidth: '100%', padding: 0, overflow: 'hidden', boxShadow: '0 12px 36px rgba(0,0,0,0.35)' }}>
            <div style={{ padding: '14px 18px', background: 'var(--surface-hover)', borderBottom: '1px solid var(--border)', display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
              <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                <Flag size={16} color="#ea580c" />
                <span style={{ fontSize: 13, fontWeight: 800 }}>
                  {editingItem ? 'Edit Hari Libur / Event' : 'Tambah Hari Libur / Event Baru'}
                </span>
              </div>
              <button
                type="button"
                onClick={() => setIsDrawerOpen(false)}
                style={{ background: 'transparent', border: 'none', cursor: 'pointer', color: 'var(--text-sub)' }}
              >
                <X size={16} />
              </button>
            </div>

            <form onSubmit={handleSaveForm} style={{ padding: 18, display: 'flex', flexDirection: 'column', gap: 12 }}>
              <div>
                <label style={{ display: 'block', fontSize: 11, fontWeight: 700, marginBottom: 4, color: 'var(--text-sub)' }}>
                  Tanggal Hari Libur (YYYY-MM-DD) <span style={{ color: '#ef4444' }}>*</span>
                </label>
                <input
                  type="date"
                  className="erp-input"
                  required
                  value={form.date || ''}
                  onChange={(e) => setForm({ ...form, date: e.target.value })}
                  style={{ width: '100%', height: 32, fontSize: 12 }}
                />
              </div>

              <div>
                <label style={{ display: 'block', fontSize: 11, fontWeight: 700, marginBottom: 4, color: 'var(--text-sub)' }}>
                  Nama Hari Libur / Event <span style={{ color: '#ef4444' }}>*</span>
                </label>
                <input
                  type="text"
                  className="erp-input"
                  required
                  placeholder="Contoh: Hari Raya Idul Fitri 1447 H"
                  value={form.title || ''}
                  onChange={(e) => setForm({ ...form, title: e.target.value })}
                  style={{ width: '100%', height: 32, fontSize: 12 }}
                />
              </div>

              <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 10 }}>
                <div>
                  <label style={{ display: 'block', fontSize: 11, fontWeight: 700, marginBottom: 4, color: 'var(--text-sub)' }}>
                    Jenis Libur
                  </label>
                  <select
                    className="erp-select"
                    value={form.category || 'national_holiday'}
                    onChange={(e: any) => setForm({ ...form, category: e.target.value })}
                    style={{ width: '100%', height: 32, fontSize: 11.5 }}
                  >
                    <option value="national_holiday">Libur Nasional Resmi</option>
                    <option value="joint_leave">Cuti Bersama</option>
                    <option value="local_event">Event Lokal / Festival</option>
                  </select>
                </div>

                <div>
                  <label style={{ display: 'block', fontSize: 11, fontWeight: 700, marginBottom: 4, color: 'var(--text-sub)' }}>
                    Penanda Season FO
                  </label>
                  <select
                    className="erp-select"
                    value={form.season_level || 'high'}
                    onChange={(e: any) => setForm({ ...form, season_level: e.target.value })}
                    style={{ width: '100%', height: 32, fontSize: 11.5, fontWeight: 700 }}
                  >
                    <option value="high">High Season (Merah + Radar)</option>
                    <option value="medium">Sedang (Oranye)</option>
                    <option value="normal">Normal (Biru)</option>
                  </select>
                </div>
              </div>

              <div>
                <label style={{ display: 'block', fontSize: 11, fontWeight: 700, marginBottom: 4, color: 'var(--text-sub)' }}>
                  Catatan / Kebijakan Front Office &amp; Surcharge
                </label>
                <textarea
                  className="erp-input"
                  rows={2}
                  placeholder="Contoh: Surcharge tarif +20%, Min Stay 2 malam, Puncak okupansi"
                  value={form.description || ''}
                  onChange={(e) => setForm({ ...form, description: e.target.value })}
                  style={{ width: '100%', fontSize: 11.5, padding: 8, resize: 'vertical' }}
                />
              </div>

              <div style={{ display: 'flex', alignItems: 'center', gap: 8, marginTop: 4 }}>
                <input
                  type="checkbox"
                  id="chk-is-active"
                  checked={form.is_active ?? true}
                  onChange={(e) => setForm({ ...form, is_active: e.target.checked })}
                />
                <label htmlFor="chk-is-active" style={{ fontSize: 11.5, fontWeight: 600, cursor: 'pointer' }}>
                  Aktifkan di Kalender Stay View
                </label>
              </div>

              <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'flex-end', gap: 8, marginTop: 12, borderTop: '1px solid var(--border)', paddingTop: 12 }}>
                <button
                  type="button"
                  className="erp-btn"
                  onClick={() => setIsDrawerOpen(false)}
                >
                  Batal
                </button>
                <button
                  type="submit"
                  className="erp-btn erp-btn-primary"
                  style={{ display: 'inline-flex', alignItems: 'center', gap: 6 }}
                >
                  <Save size={13} />
                  <span>Simpan</span>
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* ── MODAL TARIK DATA DARI API PUBLIK ─────────────────── */}
      {isApiModalOpen && (
        <div style={{
          position: 'fixed',
          inset: 0,
          background: 'rgba(0,0,0,0.55)',
          backdropFilter: 'blur(3px)',
          zIndex: 99999,
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'center',
          padding: 16,
        }}>
          <div className="erp-card" style={{ width: 680, maxWidth: '100%', maxHeight: '90vh', padding: 0, display: 'flex', flexDirection: 'column', boxShadow: '0 16px 40px rgba(0,0,0,0.4)' }}>
            <div style={{ padding: '14px 18px', background: 'var(--surface-hover)', borderBottom: '1px solid var(--border)', display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
              <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                <Globe size={18} color="#2563eb" />
                <div>
                  <div style={{ fontSize: 13, fontWeight: 800 }}>Tarik Hari Libur Nasional dari API Indonesia</div>
                  <div style={{ fontSize: 10.5, color: 'var(--text-sub)' }}>Endpoint resmi terverifikasi: api-hari-libur.vercel.app</div>
                </div>
              </div>
              <button
                type="button"
                onClick={() => setIsApiModalOpen(false)}
                style={{ background: 'transparent', border: 'none', cursor: 'pointer', color: 'var(--text-sub)' }}
              >
                <X size={16} />
              </button>
            </div>

            <div style={{ padding: 18, overflowY: 'auto', flex: 1, display: 'flex', flexDirection: 'column', gap: 14 }}>
              <div style={{ display: 'flex', alignItems: 'center', gap: 10, background: 'var(--bg)', padding: '10px 14px', borderRadius: 8, border: '1px solid var(--border)' }}>
                <span style={{ fontSize: 11.5, fontWeight: 700 }}>Tahun:</span>
                <select
                  className="erp-select"
                  value={apiYear}
                  onChange={(e) => setApiYear(Number(e.target.value))}
                  style={{ height: 32, fontSize: 12, fontWeight: 700, width: 110 }}
                >
                  <option value={2025}>2025</option>
                  <option value={2026}>2026</option>
                  <option value={2027}>2027</option>
                  <option value={2028}>2028</option>
                </select>

                <button
                  type="button"
                  className="erp-btn erp-btn-primary"
                  onClick={handleFetchFromApi}
                  disabled={apiFetching}
                  style={{ display: 'inline-flex', alignItems: 'center', gap: 6, height: 32, fontSize: 12, marginLeft: 'auto' }}
                >
                  <RefreshCw size={13} className={apiFetching ? 'erp-spin' : ''} />
                  <span>{apiFetching ? 'Mengambil Data...' : 'Panggil API'}</span>
                </button>
              </div>

              {apiError && (
                <div style={{ padding: '10px 14px', borderRadius: 6, background: 'rgba(239, 68, 68, 0.1)', color: '#ef4444', fontSize: 11.5, display: 'flex', alignItems: 'center', gap: 8 }}>
                  <AlertCircle size={15} />
                  <span>{apiError}</span>
                </div>
              )}

              {apiPreviewList && (
                <div>
                  <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: 8 }}>
                    <span style={{ fontSize: 11.5, fontWeight: 800 }}>Ditemukan {apiPreviewList.length} Hari Libur ({apiYear})</span>
                    <div style={{ display: 'flex', alignItems: 'center', gap: 8, fontSize: 11 }}>
                      <label style={{ display: 'flex', alignItems: 'center', gap: 4, cursor: 'pointer' }}>
                        <input
                          type="radio"
                          name="api-mode"
                          checked={apiMode === 'merge'}
                          onChange={() => setApiMode('merge')}
                        />
                        <span>Gabungkan (Update/Tambah)</span>
                      </label>
                      <label style={{ display: 'flex', alignItems: 'center', gap: 4, cursor: 'pointer' }}>
                        <input
                          type="radio"
                          name="api-mode"
                          checked={apiMode === 'replace'}
                          onChange={() => setApiMode('replace')}
                        />
                        <span>Ganti Semua Tahun {apiYear}</span>
                      </label>
                    </div>
                  </div>

                  <div style={{ maxHeight: 260, overflowY: 'auto', border: '1px solid var(--border)', borderRadius: 6 }}>
                    <table style={{ width: '100%', borderCollapse: 'collapse', fontSize: 11 }}>
                      <thead>
                        <tr style={{ background: 'var(--surface-hover)', borderBottom: '1px solid var(--border)' }}>
                          <th style={{ padding: '6px 10px', textAlign: 'left', width: 95 }}>Tanggal</th>
                          <th style={{ padding: '6px 10px', textAlign: 'left' }}>Nama Hari Libur</th>
                          <th style={{ padding: '6px 10px', textAlign: 'left', width: 110 }}>Jenis</th>
                          <th style={{ padding: '6px 10px', textAlign: 'left', width: 110 }}>Season Otomatis</th>
                        </tr>
                      </thead>
                      <tbody>
                        {apiPreviewList.map((item, idx) => (
                          <tr key={idx} style={{ borderBottom: '1px solid var(--border)' }}>
                            <td style={{ padding: '6px 10px', fontFamily: 'monospace', fontWeight: 600 }}>{item.date}</td>
                            <td style={{ padding: '6px 10px', fontWeight: 600 }}>{item.title}</td>
                            <td style={{ padding: '6px 10px' }}>
                              {item.category === 'joint_leave' ? 'Cuti Bersama' : 'Libur Nasional'}
                            </td>
                            <td style={{ padding: '6px 10px', fontWeight: 700 }}>
                              <span style={{
                                color: item.season_level === 'high' ? '#ef4444' : item.season_level === 'medium' ? '#ea580c' : '#2563eb'
                              }}>
                                {item.season_level === 'high' ? 'High (Merah)' : item.season_level === 'medium' ? 'Sedang (Oranye)' : 'Normal (Biru)'}
                              </span>
                            </td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                </div>
              )}
            </div>

            <div style={{ padding: '12px 18px', background: 'var(--surface-hover)', borderTop: '1px solid var(--border)', display: 'flex', alignItems: 'center', justifyContent: 'flex-end', gap: 8 }}>
              <button
                type="button"
                className="erp-btn"
                onClick={() => setIsApiModalOpen(false)}
              >
                Tutup
              </button>
              {apiPreviewList && apiPreviewList.length > 0 && (
                <button
                  type="button"
                  className="erp-btn erp-btn-primary"
                  onClick={handleApplyApiData}
                  style={{ display: 'inline-flex', alignItems: 'center', gap: 6 }}
                >
                  <Check size={14} />
                  <span>Terapkan {apiPreviewList.length} Hari Libur ke Sistem</span>
                </button>
              )}
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

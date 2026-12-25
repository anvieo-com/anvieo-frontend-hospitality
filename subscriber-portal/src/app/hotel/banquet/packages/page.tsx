'use client';

import React, { useState, useEffect } from 'react';
import {
  Package, Palette, Plus, Search, RefreshCw, CheckCircle,
  AlertCircle, Edit, Trash2, X, Check, DollarSign, ListChecks
} from 'lucide-react';
import { api } from '@/lib/api';
import LoadingOverlay from '@/components/LoadingOverlay';

interface BanquetPackage {
  id: string;
  package_code: string;
  package_name: string;
  package_type: string;
  rate_per_person: number;
  fixed_total_rate: number;
  min_pax: number;
  max_pax: number;
  inclusions: string[];
  is_active: boolean;
}

interface BanquetTheme {
  id: string;
  alias: string;
  theme_name: string;
  theme_type: string;
  description?: string;
  base_price: number;
  is_active: boolean;
}

export default function BanquetPackagesPage() {
  const [loading, setLoading] = useState(true);
  const [activeTab, setActiveTab] = useState<'packages' | 'themes'>('packages');
  const [packages, setPackages] = useState<BanquetPackage[]>([]);
  const [themes, setThemes] = useState<BanquetTheme[]>([]);
  const [search, setSearch] = useState('');
  const [toast, setToast] = useState<{ ok: boolean; msg: string } | null>(null);

  // 95% Right Slider Drawer state
  const [isDrawerOpen, setIsDrawerOpen] = useState(false);
  const [drawerMode, setDrawerMode] = useState<'create' | 'edit'>('create');
  const [editingId, setEditingId] = useState<string | null>(null);

  // Package Form State
  const [pkgForm, setPkgForm] = useState({
    package_code: '',
    package_name: '',
    package_type: 'meeting',
    rate_per_person: 350000,
    fixed_total_rate: 0,
    min_pax: 20,
    max_pax: 500,
    inclusions: ['Buffet Lunch', '2x Coffee Break', 'Standard AV & Sound', 'Stationery'],
    is_active: true
  });
  const [newInclusion, setNewInclusion] = useState('');

  // Theme Form State
  const [themeForm, setThemeForm] = useState({
    alias: '',
    theme_name: '',
    theme_type: 'corporate',
    description: '',
    base_price: 5000000,
    is_active: true
  });

  const notify = (msg: string, ok = true) => {
    setToast({ ok, msg });
    setTimeout(() => setToast(null), 4000);
  };

  const loadData = async () => {
    setLoading(true);
    try {
      const [pRes, tRes] = await Promise.all([
        api.get('/hotel/banquet/packages'),
        api.get('/hotel/banquet/themes'),
      ]);
      setPackages(pRes || []);
      setThemes(tRes || []);
    } catch (err: any) {
      notify(err.message || 'Gagal memuat paket dan tema', false);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadData();
  }, []);

  const openCreateDrawer = () => {
    setDrawerMode('create');
    setEditingId(null);
    if (activeTab === 'packages') {
      setPkgForm({
        package_code: '',
        package_name: '',
        package_type: 'meeting',
        rate_per_person: 350000,
        fixed_total_rate: 0,
        min_pax: 20,
        max_pax: 500,
        inclusions: ['Buffet Lunch', '2x Coffee Break', 'Standard AV & Sound', 'Stationery'],
        is_active: true
      });
    } else {
      setThemeForm({
        alias: '',
        theme_name: '',
        theme_type: 'corporate',
        description: '',
        base_price: 5000000,
        is_active: true
      });
    }
    setIsDrawerOpen(true);
  };

  const openEditPackage = (p: BanquetPackage) => {
    setDrawerMode('edit');
    setEditingId(p.id);
    setPkgForm({
      package_code: p.package_code,
      package_name: p.package_name,
      package_type: p.package_type,
      rate_per_person: Number(p.rate_per_person),
      fixed_total_rate: Number(p.fixed_total_rate),
      min_pax: p.min_pax,
      max_pax: p.max_pax,
      inclusions: Array.isArray(p.inclusions) ? p.inclusions : [],
      is_active: p.is_active
    });
    setIsDrawerOpen(true);
  };

  const openEditTheme = (t: BanquetTheme) => {
    setDrawerMode('edit');
    setEditingId(t.id);
    setThemeForm({
      alias: t.alias,
      theme_name: t.theme_name,
      theme_type: t.theme_type,
      description: t.description || '',
      base_price: Number(t.base_price),
      is_active: t.is_active
    });
    setIsDrawerOpen(true);
  };

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      if (activeTab === 'packages') {
        if (!pkgForm.package_code || !pkgForm.package_name) {
          notify('Kode dan nama paket wajib diisi', false);
          return;
        }
        if (drawerMode === 'create') {
          await api.post('/hotel/banquet/packages', pkgForm);
          notify('Paket banquet berhasil ditambahkan!');
        } else if (editingId) {
          await api.put(`/hotel/banquet/packages/${editingId}`, pkgForm);
          notify('Perubahan paket banquet berhasil disimpan!');
        }
      } else {
        if (!themeForm.alias || !themeForm.theme_name) {
          notify('Alias dan nama tema wajib diisi', false);
          return;
        }
        if (drawerMode === 'create') {
          await api.post('/hotel/banquet/themes', themeForm);
          notify('Tema dekorasi berhasil ditambahkan!');
        } else if (editingId) {
          await api.put(`/hotel/banquet/themes/${editingId}`, themeForm);
          notify('Perubahan tema dekorasi berhasil disimpan!');
        }
      }
      setIsDrawerOpen(false);
      loadData();
    } catch (err: any) {
      notify(err.message || 'Gagal menyimpan data', false);
    }
  };

  const handleDeletePackage = async (id: string, name: string) => {
    if (!window.confirm(`Yakin ingin menghapus paket "${name}"?`)) return;
    try {
      await api.delete(`/hotel/banquet/packages/${id}`);
      notify(`Paket "${name}" berhasil dihapus`);
      loadData();
    } catch (err: any) {
      notify(err.message || 'Gagal menghapus paket', false);
    }
  };

  const handleDeleteTheme = async (id: string, name: string) => {
    if (!window.confirm(`Yakin ingin menghapus tema "${name}"?`)) return;
    try {
      await api.delete(`/hotel/banquet/themes/${id}`);
      notify(`Tema "${name}" berhasil dihapus`);
      loadData();
    } catch (err: any) {
      notify(err.message || 'Gagal menghapus tema', false);
    }
  };

  return (
    <div className="erp-page">
      {loading && <LoadingOverlay />}

      {/* Topbar */}
      <div className="erp-topbar">
        <div>
          <div className="erp-topbar-title" style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
            <Package size={18} color="var(--brand)" />
            <span>Packages &amp; Themes Master</span>
          </div>
          <div className="erp-topbar-sub">
            Hotel &middot; Banquet &amp; Events &middot; Master paket meeting/wedding, fasilitas inklusi, dan tema dekorasi
          </div>
        </div>
        <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
          <button className="erp-btn" onClick={loadData} title="Refresh Data">
            <RefreshCw size={14} />
            <span>Refresh</span>
          </button>
          <button className="erp-btn erp-btn-primary" onClick={openCreateDrawer}>
            <Plus size={14} />
            <span>{activeTab === 'packages' ? 'Tambah Paket Baru' : 'Tambah Tema Baru'}</span>
          </button>
        </div>
      </div>

      <div className="erp-scroll">

        {toast && (
          <div
            className={`erp-toast ${toast.ok ? 'success' : 'error'}`}
            style={{
              marginBottom: 16,
              display: 'flex',
              alignItems: 'center',
              gap: 8,
              padding: '10px 16px',
              borderRadius: 8,
              background: toast.ok ? '#10b981' : '#ef4444',
              color: '#fff',
              fontWeight: 600,
              fontSize: 13,
            }}
          >
            {toast.ok ? <CheckCircle size={16} /> : <AlertCircle size={16} />}
            <span>{toast.msg}</span>
          </div>
        )}

        {/* Tab switch */}
        <div style={{ display: 'flex', gap: 8, marginBottom: 14 }}>
          <button
            className={`erp-btn ${activeTab === 'packages' ? 'erp-btn-primary' : ''}`}
            onClick={() => setActiveTab('packages')}
          >
            <Package size={15} />
            <span>Paket Banquet ({packages.length})</span>
          </button>
          <button
            className={`erp-btn ${activeTab === 'themes' ? 'erp-btn-primary' : ''}`}
            onClick={() => setActiveTab('themes')}
          >
            <Palette size={15} />
            <span>Tema Dekorasi ({themes.length})</span>
          </button>
        </div>

        {activeTab === 'packages' ? (
          /* PACKAGES LIST */
          <div className="erp-card">
            <div className="erp-table-responsive">
              <table className="erp-table">
                <thead>
                  <tr>
                    <th>Kode &amp; Nama Paket</th>
                    <th>Tipe Paket</th>
                    <th style={{ textAlign: 'right' }}>Tarif / Orang</th>
                    <th style={{ textAlign: 'center' }}>Batas Pax</th>
                    <th>Fasilitas &amp; Inklusi</th>
                    <th style={{ textAlign: 'center' }}>Status</th>
                    <th style={{ textAlign: 'center', width: 60 }}>Aksi</th>
                  </tr>
                </thead>
                <tbody>
                  {packages.map(p => (
                    <tr key={p.id}>
                      <td>
                        <div style={{ fontWeight: 700, color: 'var(--brand, #2563eb)' }}>{p.package_name}</div>
                        <div style={{ fontSize: 11, color: '#64748b' }}>Kode: {p.package_code}</div>
                      </td>
                      <td style={{ textTransform: 'capitalize' }}>{p.package_type}</td>
                      <td style={{ textAlign: 'right', fontWeight: 700 }}>
                        Rp {Number(p.rate_per_person).toLocaleString('id-ID')}
                      </td>
                      <td style={{ textAlign: 'center' }}>
                        <span className="chip chip-neutral" style={{ fontSize: 11 }}>
                          {p.min_pax} - {p.max_pax} Pax
                        </span>
                      </td>
                      <td>
                        <div style={{ display: 'flex', gap: 4, flexWrap: 'wrap', maxWidth: 380 }}>
                          {(p.inclusions || []).map((inc, i) => (
                            <span key={i} className="chip chip-primary" style={{ fontSize: 10 }}>
                              {inc}
                            </span>
                          ))}
                        </div>
                      </td>
                      <td style={{ textAlign: 'center' }}>
                        <span className={`chip ${p.is_active ? 'chip-success' : 'chip-danger'}`}>
                          {p.is_active ? 'AKTIF' : 'NONAKTIF'}
                        </span>
                      </td>
                      <td style={{ textAlign: 'center' }}>
                        <div style={{ display: 'inline-flex', alignItems: 'center', gap: 6 }}>
                          <button
                            className="erp-btn-icon"
                            onClick={() => openEditPackage(p)}
                            title="Edit Paket"
                          >
                            <Edit size={13} />
                          </button>
                          <button
                            className="erp-btn-icon erp-btn-icon-danger"
                            onClick={() => handleDeletePackage(p.id, p.package_name)}
                            title="Hapus Paket"
                          >
                            <Trash2 size={13} />
                          </button>
                        </div>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        ) : (
          /* THEMES LIST */
          <div className="erp-card">
            <div className="erp-table-responsive">
              <table className="erp-table">
                <thead>
                  <tr>
                    <th>Alias &amp; Nama Tema</th>
                    <th>Tipe Tema</th>
                    <th>Deskripsi</th>
                    <th style={{ textAlign: 'right' }}>Tarif Dasar Dekorasi</th>
                    <th style={{ textAlign: 'center' }}>Status</th>
                    <th style={{ textAlign: 'center', width: 60 }}>Aksi</th>
                  </tr>
                </thead>
                <tbody>
                  {themes.map(t => (
                    <tr key={t.id}>
                      <td>
                        <div style={{ fontWeight: 700, color: 'var(--brand, #2563eb)' }}>{t.theme_name}</div>
                        <div style={{ fontSize: 11, color: '#64748b' }}>Alias: {t.alias}</div>
                      </td>
                      <td style={{ textTransform: 'capitalize' }}>{t.theme_type}</td>
                      <td>{t.description || '-'}</td>
                      <td style={{ textAlign: 'right', fontWeight: 700 }}>
                        Rp {Number(t.base_price).toLocaleString('id-ID')}
                      </td>
                      <td style={{ textAlign: 'center' }}>
                        <span className={`chip ${t.is_active ? 'chip-success' : 'chip-danger'}`}>
                          {t.is_active ? 'AKTIF' : 'NONAKTIF'}
                        </span>
                      </td>
                      <td style={{ textAlign: 'center' }}>
                        <div style={{ display: 'inline-flex', alignItems: 'center', gap: 6 }}>
                          <button
                            className="erp-btn-icon"
                            onClick={() => openEditTheme(t)}
                            title="Edit Tema"
                          >
                            <Edit size={13} />
                          </button>
                          <button
                            className="erp-btn-icon erp-btn-icon-danger"
                            onClick={() => handleDeleteTheme(t.id, t.theme_name)}
                            title="Hapus Tema"
                          >
                            <Trash2 size={13} />
                          </button>
                        </div>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        )}
      </div>

      {/* 95% RIGHT SLIDER DRAWER FOR CREATE & EDIT */}
      {isDrawerOpen && (
        <div className="erp-drawer-overlay" onClick={() => setIsDrawerOpen(false)}>
          <div
            className="erp-drawer"
            style={{ width: '95vw', maxWidth: '1000px' }}
            onClick={e => e.stopPropagation()}
          >
            <div className="erp-drawer-header">
              <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
                <div style={{ padding: 8, borderRadius: 8, background: 'rgba(37,99,235,0.1)', color: '#2563eb' }}>
                  {activeTab === 'packages' ? <Package size={20} /> : <Palette size={20} />}
                </div>
                <div>
                  <h2 style={{ fontSize: 16, fontWeight: 800, margin: 0 }}>
                    {drawerMode === 'create'
                      ? activeTab === 'packages'
                        ? 'Tambah Paket Banquet Baru'
                        : 'Tambah Tema Dekorasi Baru'
                      : activeTab === 'packages'
                      ? `Edit Paket: ${pkgForm.package_name}`
                      : `Edit Tema: ${themeForm.theme_name}`}
                  </h2>
                  <p style={{ fontSize: 11, color: 'var(--text-secondary, #64748b)', margin: 0 }}>
                    Konfigurasi Standar Master Banquet Anvieo PMS
                  </p>
                </div>
              </div>
              <button className="erp-drawer-close" onClick={() => setIsDrawerOpen(false)} title="Tutup Slider">
                <X size={18} />
              </button>
            </div>

            <div className="erp-drawer-body" style={{ overflowY: 'auto', padding: 20 }}>
              <form onSubmit={handleSave}>
                {activeTab === 'packages' ? (
                  /* PACKAGE FORM */
                  <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 16 }}>
                    <div className="erp-field">
                      <label className="erp-label">Kode Paket *</label>
                      <input
                        type="text"
                        className="erp-input"
                        placeholder="contoh: PKG-FULLDAY"
                        value={pkgForm.package_code}
                        onChange={e => setPkgForm({ ...pkgForm, package_code: e.target.value })}
                        required
                      />
                    </div>
                    <div className="erp-field">
                      <label className="erp-label">Tipe Paket</label>
                      <select
                        className="erp-select"
                        value={pkgForm.package_type}
                        onChange={e => setPkgForm({ ...pkgForm, package_type: e.target.value })}
                      >
                        <option value="meeting">Meeting Package</option>
                        <option value="wedding">Wedding Package</option>
                        <option value="birthday">Birthday / Gathering</option>
                        <option value="exhibition">Exhibition / Expo</option>
                      </select>
                    </div>
                    <div className="erp-field" style={{ gridColumn: 'span 2' }}>
                      <label className="erp-label">Nama Paket Banquet *</label>
                      <input
                        type="text"
                        className="erp-input"
                        placeholder="contoh: Full Day Corporate Meeting Package"
                        value={pkgForm.package_name}
                        onChange={e => setPkgForm({ ...pkgForm, package_name: e.target.value })}
                        required
                      />
                    </div>
                    <div className="erp-field">
                      <label className="erp-label">Tarif Per Orang / Pax (Rp) *</label>
                      <input
                        type="number"
                        className="erp-input"
                        value={pkgForm.rate_per_person}
                        onChange={e => setPkgForm({ ...pkgForm, rate_per_person: Number(e.target.value) })}
                        required
                      />
                    </div>
                    <div className="erp-field">
                      <label className="erp-label">Minimal Pax Undangan</label>
                      <input
                        type="number"
                        className="erp-input"
                        value={pkgForm.min_pax}
                        onChange={e => setPkgForm({ ...pkgForm, min_pax: Number(e.target.value) })}
                      />
                    </div>
                    <div className="erp-field" style={{ gridColumn: 'span 2' }}>
                      <label className="erp-label">Daftar Fasilitas &amp; Inklusi Paket</label>
                      <div style={{ display: 'flex', gap: 8, marginBottom: 8 }}>
                        <input
                          type="text"
                          className="erp-input"
                          placeholder="Tambah fasilitas (contoh: Sound System 5000W)"
                          value={newInclusion}
                          onChange={e => setNewInclusion(e.target.value)}
                        />
                        <button
                          type="button"
                          className="erp-btn"
                          onClick={() => {
                            if (newInclusion.trim()) {
                              setPkgForm({ ...pkgForm, inclusions: [...pkgForm.inclusions, newInclusion.trim()] });
                              setNewInclusion('');
                            }
                          }}
                        >
                          Tambah
                        </button>
                      </div>
                      <div style={{ display: 'flex', gap: 6, flexWrap: 'wrap' }}>
                        {pkgForm.inclusions.map((inc, i) => (
                          <span
                            key={i}
                            className="chip chip-primary"
                            style={{ display: 'inline-flex', alignItems: 'center', gap: 4 }}
                          >
                            <span>{inc}</span>
                            <X
                              size={12}
                              style={{ cursor: 'pointer' }}
                              onClick={() =>
                                setPkgForm({
                                  ...pkgForm,
                                  inclusions: pkgForm.inclusions.filter((_, idx) => idx !== i)
                                })
                              }
                            />
                          </span>
                        ))}
                      </div>
                    </div>
                  </div>
                ) : (
                  /* THEME FORM */
                  <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 16 }}>
                    <div className="erp-field">
                      <label className="erp-label">Alias Tema *</label>
                      <input
                        type="text"
                        className="erp-input"
                        placeholder="contoh: ROYAL-GOLD"
                        value={themeForm.alias}
                        onChange={e => setThemeForm({ ...themeForm, alias: e.target.value })}
                        required
                      />
                    </div>
                    <div className="erp-field">
                      <label className="erp-label">Tipe Tema</label>
                      <select
                        className="erp-select"
                        value={themeForm.theme_type}
                        onChange={e => setThemeForm({ ...themeForm, theme_type: e.target.value })}
                      >
                        <option value="corporate">Corporate / Formal</option>
                        <option value="wedding">Wedding Elegance</option>
                        <option value="birthday">Birthday Party</option>
                        <option value="traditional">Traditional Culture</option>
                      </select>
                    </div>
                    <div className="erp-field" style={{ gridColumn: 'span 2' }}>
                      <label className="erp-label">Nama Tema Dekorasi *</label>
                      <input
                        type="text"
                        className="erp-input"
                        placeholder="contoh: Royal Javanese Heritage Wedding Theme"
                        value={themeForm.theme_name}
                        onChange={e => setThemeForm({ ...themeForm, theme_name: e.target.value })}
                        required
                      />
                    </div>
                    <div className="erp-field" style={{ gridColumn: 'span 2' }}>
                      <label className="erp-label">Tarif Dasar Dekorasi (Rp)</label>
                      <input
                        type="number"
                        className="erp-input"
                        value={themeForm.base_price}
                        onChange={e => setThemeForm({ ...themeForm, base_price: Number(e.target.value) })}
                      />
                    </div>
                    <div className="erp-field" style={{ gridColumn: 'span 2' }}>
                      <label className="erp-label">Deskripsi &amp; Nuansa Warna</label>
                      <textarea
                        className="erp-input"
                        rows={3}
                        placeholder="Deskripsi panggung pelaminan, pencahayaan ambiance, bunga segar..."
                        value={themeForm.description}
                        onChange={e => setThemeForm({ ...themeForm, description: e.target.value })}
                      />
                    </div>
                  </div>
                )}

                <div style={{ display: 'flex', gap: 10, marginTop: 24 }}>
                  <button
                    type="button"
                    className="erp-btn"
                    style={{ flex: 1 }}
                    onClick={() => setIsDrawerOpen(false)}
                  >
                    Batal
                  </button>
                  <button
                    type="submit"
                    className="erp-btn erp-btn-primary"
                    style={{ flex: 1.5, justifyContent: 'center' }}
                  >
                    <Check size={16} />
                    <span>Simpan Master</span>
                  </button>
                </div>
              </form>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

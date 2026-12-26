'use client';

import React, { useState, useEffect, useMemo } from 'react';
import {
  Tag, Plus, RefreshCw, Search, Edit2, Trash2, CheckCircle, AlertCircle,
  Eye, X, Save, Layers, DollarSign, Filter
} from 'lucide-react';
import { api } from '@/lib/api';
import LoadingOverlay from '@/components/LoadingOverlay';

interface LaundryService {
  id: string;
  alias: string;
  name: string;
}

interface LaundryCategory {
  id: string;
  category_name: string;
}

interface ItemRate {
  service_id: string;
  service_name: string;
  service_alias: string;
  cost_to_guest: number;
  cost_to_hotel: number;
}

interface LaundryItem {
  id: string;
  code: string;
  alias?: string;
  item_name: string;
  category_id?: string;
  category_name: string;
  visibility: 'GUEST_LAUNDRY' | 'HOTEL_LAUNDRY' | 'BOTH';
  description?: string;
  is_active: boolean;
  weight_kg?: number | null;
  rates: ItemRate[];
}

export default function LaundryItemsPage() {
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [toast, setToast] = useState<{ ok: boolean; msg: string } | null>(null);

  const [items, setItems] = useState<LaundryItem[]>([]);
  const [services, setServices] = useState<LaundryService[]>([]);
  const [categories, setCategories] = useState<LaundryCategory[]>([]);

  const [search, setSearch] = useState('');
  const [visibilityFilter, setVisibilityFilter] = useState('');
  const [categoryFilter, setCategoryFilter] = useState('');

  // Modal create/edit
  const [showModal, setShowModal] = useState(false);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [viewItem, setViewItem] = useState<LaundryItem | null>(null);

  // Form
  const [formCode, setFormCode] = useState('');
  const [formAlias, setFormAlias] = useState('');
  const [formName, setFormName] = useState('');
  const [formCategoryId, setFormCategoryId] = useState('');
  const [formVisibility, setFormVisibility] = useState<'GUEST_LAUNDRY' | 'HOTEL_LAUNDRY' | 'BOTH'>('GUEST_LAUNDRY');
  const [formDesc, setFormDesc] = useState('');
  const [formWeight, setFormWeight] = useState('');
  const [formRates, setFormRates] = useState<Record<string, { guest: number; hotel: number }>>({});

  const notify = (msg: string, ok = true) => {
    setToast({ ok, msg });
    setTimeout(() => setToast(null), 4000);
  };

  const loadData = async () => {
    setLoading(true);
    try {
      const [itemsData, svcsData, catsData] = await Promise.all([
        api.get('/hotel/laundry/items'),
        api.get('/hotel/laundry/services'),
        api.get('/hotel/laundry/categories')
      ]);
      setItems(itemsData || []);
      setServices(svcsData || []);
      setCategories(catsData || []);
    } catch (err: any) {
      console.error('Failed to load laundry items:', err);
      notify(err?.message || 'Gagal memuat katalog barang laundry.', false);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadData();
  }, []);

  const filtered = useMemo(() => {
    return items.filter(it => {
      const mSearch = search === '' ||
        it.item_name.toLowerCase().includes(search.toLowerCase()) ||
        it.code.toLowerCase().includes(search.toLowerCase()) ||
        (it.alias && it.alias.toLowerCase().includes(search.toLowerCase()));
      const mVis = visibilityFilter === '' || it.visibility === visibilityFilter || it.visibility === 'BOTH';
      const mCat = categoryFilter === '' || it.category_id === categoryFilter;
      return mSearch && mVis && mCat;
    });
  }, [items, search, visibilityFilter, categoryFilter]);

  const handleOpenCreate = () => {
    setEditingId(null);
    setFormCode(`LND-${Math.floor(100 + Math.random() * 900)}`);
    setFormAlias('');
    setFormName('');
    setFormCategoryId(categories[0]?.id || '');
    setFormVisibility('GUEST_LAUNDRY');
    setFormDesc('');
    setFormWeight('');

    // Prepopulate rates dict for all available services
    const initialRates: Record<string, { guest: number; hotel: number }> = {};
    services.forEach(s => {
      initialRates[s.id] = { guest: 35000, hotel: 10000 };
    });
    setFormRates(initialRates);
    setShowModal(true);
  };

  const handleOpenEdit = (it: LaundryItem) => {
    setEditingId(it.id);
    setFormCode(it.code);
    setFormAlias(it.alias || '');
    setFormName(it.item_name);
    setFormCategoryId(it.category_id || '');
    setFormVisibility(it.visibility);
    setFormDesc(it.description || '');
    setFormWeight(it.weight_kg ? String(it.weight_kg) : '');

    const currentRates: Record<string, { guest: number; hotel: number }> = {};
    services.forEach(s => {
      const found = it.rates.find(r => r.service_id === s.id);
      currentRates[s.id] = {
        guest: found ? found.cost_to_guest : 0,
        hotel: found ? found.cost_to_hotel : 0
      };
    });
    setFormRates(currentRates);
    setShowModal(true);
  };

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!formCode.trim() || !formName.trim()) {
      notify('Kode dan Nama Barang wajib diisi.', false);
      return;
    }

    setSaving(true);
    try {
      const ratesList = Object.entries(formRates).map(([sId, r]) => ({
        service_id: sId,
        cost_to_guest: r.guest,
        cost_to_hotel: r.hotel
      }));

      const payload = {
        category_id: formCategoryId || null,
        code: formCode.trim().toUpperCase(),
        alias: formAlias.trim().toUpperCase() || null,
        item_name: formName.trim(),
        visibility: formVisibility,
        description: formDesc.trim() || null,
        is_active: true,
        weight_kg: Number(formWeight) > 0 ? Number(formWeight) : null,
        rates: ratesList
      };

      if (editingId) {
        await api.put(`/hotel/laundry/items/${editingId}`, payload);
        notify('Barang laundry berhasil diperbarui.');
      } else {
        await api.post('/hotel/laundry/items', payload);
        notify('Barang laundry berhasil ditambahkan.');
      }
      setShowModal(false);
      loadData();
    } catch (err: any) {
      console.error('Save item error:', err);
      notify(err?.message || 'Gagal menyimpan barang laundry.', false);
    } finally {
      setSaving(false);
    }
  };

  const handleDelete = async (id: string, name: string) => {
    if (!confirm(`Hapus barang laundry "${name}"? Seluruh matriks tarif juga akan dihapus.`)) return;
    try {
      await api.delete(`/hotel/laundry/items/${id}`);
      notify('Barang laundry berhasil dihapus.');
      loadData();
    } catch (err: any) {
      notify(err?.message || 'Gagal menghapus barang.', false);
    }
  };

  return (
    <div className="erp-page">
      <LoadingOverlay loading={loading} text="Memuat katalog barang laundry..." />

      {toast && (
        <div
          className={`erp-toast ${toast.ok ? 'success' : 'error'}`}
          style={{
            position: 'fixed',
            top: 24,
            right: 24,
            zIndex: 99999,
            display: 'flex',
            alignItems: 'center',
            gap: 8,
            padding: '10px 16px',
            borderRadius: 8,
            background: toast.ok ? '#10b981' : '#ef4444',
            color: '#fff',
            fontWeight: 600,
            fontSize: 13,
            boxShadow: '0 4px 12px rgba(0,0,0,0.15)',
          }}
        >
          {toast.ok ? <CheckCircle size={16} /> : <AlertCircle size={16} />}
          <span>{toast.msg}</span>
        </div>
      )}

      {/* Top Bar */}
      <div className="erp-topbar">
        <div>
          <div className="erp-topbar-title" style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
            <Tag size={18} color="var(--brand, #2563eb)" />
            <span>Katalog Barang &amp; Matriks Tarif Ganda (Laundry Items &amp; Dual Pricing)</span>
          </div>
          <div className="erp-topbar-sub">
            Master Data &middot; Laundry &middot; Pengaturan Tarif Jual ke Tamu (Cost to Guest) &amp; Biaya Pokok Hotel (Cost to Hotel)
          </div>
        </div>
        <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
          <button className="erp-btn" onClick={loadData} title="Refresh">
            <RefreshCw size={14} /> Refresh
          </button>
          <button className="erp-btn erp-btn-primary" onClick={handleOpenCreate} style={{ fontWeight: 700 }}>
            <Plus size={14} /> Tambah Barang Laundry
          </button>
        </div>
      </div>

      <div className="erp-scroll">
        {/* Filter Bar */}
        <div className="erp-card" style={{ padding: '12px 16px', marginBottom: 16, display: 'flex', gap: 12, alignItems: 'center', flexWrap: 'wrap' }}>
          <div style={{ flex: 1, position: 'relative', minWidth: 220 }}>
            <Search size={14} style={{ position: 'absolute', left: 12, top: '50%', transform: 'translateY(-50%)', color: 'var(--text-faint)' }} />
            <input
              className="erp-input"
              style={{ paddingLeft: 34, fontSize: 12 }}
              placeholder="Cari kode, alias, atau nama pakaian..."
              value={search}
              onChange={e => setSearch(e.target.value)}
            />
          </div>
          <select
            className="erp-select"
            style={{ width: 180 }}
            value={visibilityFilter}
            onChange={e => setVisibilityFilter(e.target.value)}
          >
            <option value="">Semua Peruntukan (Visibility)</option>
            <option value="GUEST_LAUNDRY">Guest Laundry Saja</option>
            <option value="HOTEL_LAUNDRY">Hotel Laundry Saja</option>
            <option value="BOTH">Kedua-duanya (Both)</option>
          </select>
          <select
            className="erp-select"
            style={{ width: 180 }}
            value={categoryFilter}
            onChange={e => setCategoryFilter(e.target.value)}
          >
            <option value="">Semua Kategori</option>
            {categories.map(c => (
              <option key={c.id} value={c.id}>{c.category_name}</option>
            ))}
          </select>
        </div>

        {/* Table */}
        <div className="erp-card">
          <div className="erp-card-header" style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
            <span style={{ fontWeight: 700, fontSize: 13 }}>Katalog Barang Laundry &amp; Matriks Tarif ({filtered.length} Barang)</span>
            <span style={{ fontSize: 11, color: 'var(--text-sub)' }}>
              Dual Pricing: <span style={{ color: '#10b981', fontWeight: 600 }}>Hijau = Tarif Tamu</span> &middot; <span style={{ color: '#f59e0b', fontWeight: 600 }}>Kuning = Biaya Hotel</span>
            </span>
          </div>

          <div style={{ overflowX: 'auto' }}>
            <table className="erp-table">
              <thead>
                <tr>
                  <th style={{ width: 120 }}>Kode &amp; Alias</th>
                  <th style={{ minWidth: 160 }}>Nama Barang &amp; Deskripsi</th>
                  <th style={{ width: 140 }}>Kategori</th>
                  <th style={{ width: 130, textAlign: 'center' }}>Visibilitas</th>
                  {/* Dynamic headers for services */}
                  {services.slice(0, 4).map(s => (
                    <th key={s.id} style={{ width: 150, textAlign: 'right' }}>
                      {s.name.split(' ')[0]} (Tamu / Hotel)
                    </th>
                  ))}
                  <th style={{ width: 140, textAlign: 'right', whiteSpace: 'nowrap' }}>Aksi</th>
                </tr>
              </thead>
              <tbody>
                {filtered.length === 0 ? (
                  <tr>
                    <td colSpan={5 + Math.min(services.length, 4)} style={{ textAlign: 'center', padding: 40, color: 'var(--text-faint)' }}>
                      Tidak ada barang laundry yang cocok dengan filter.
                    </td>
                  </tr>
                ) : (
                  filtered.map(item => (
                    <tr key={item.id}>
                      <td>
                        <div style={{ fontFamily: 'monospace', fontWeight: 700, color: 'var(--brand)' }}>
                          {item.code}
                        </div>
                        {item.alias && (
                          <span className="chip" style={{ fontSize: 9.5, padding: '0 4px', marginTop: 2 }}>
                            {item.alias}
                          </span>
                        )}
                      </td>
                      <td>
                        <div style={{ fontWeight: 600, fontSize: 12.5 }}>{item.item_name}</div>
                        {item.description && (
                          <div style={{ fontSize: 10.5, color: 'var(--text-sub)' }}>{item.description}</div>
                        )}
                      </td>
                      <td>
                        <span className="chip chip-info" style={{ fontSize: 10.5 }}>
                          {item.category_name}
                        </span>
                      </td>
                      <td style={{ textAlign: 'center' }}>
                        <span
                          className={`chip ${
                            item.visibility === 'GUEST_LAUNDRY'
                              ? 'chip-purple'
                              : item.visibility === 'HOTEL_LAUNDRY'
                              ? 'chip-warning'
                              : 'chip-success'
                          }`}
                          style={{ fontSize: 10 }}
                        >
                          {item.visibility === 'GUEST_LAUNDRY'
                            ? 'Guest'
                            : item.visibility === 'HOTEL_LAUNDRY'
                            ? 'Hotel Internal'
                            : 'Guest & Hotel'}
                        </span>
                      </td>

                      {/* Service rate columns */}
                      {services.slice(0, 4).map(s => {
                        const rate = item.rates.find(r => r.service_id === s.id);
                        return (
                          <td key={s.id} style={{ textAlign: 'right', fontSize: 11.5 }}>
                            {rate ? (
                              <div>
                                <div style={{ color: '#10b981', fontWeight: 700 }}>
                                  Rp {rate.cost_to_guest.toLocaleString('id-ID')}
                                </div>
                                <div style={{ color: '#f59e0b', fontSize: 10 }}>
                                  Rp {rate.cost_to_hotel.toLocaleString('id-ID')}
                                </div>
                              </div>
                            ) : (
                              <span style={{ color: 'var(--text-faint)' }}>-</span>
                            )}
                          </td>
                        );
                      })}

                      <td style={{ textAlign: 'right', whiteSpace: 'nowrap' }}>
                        <div style={{ display: 'inline-flex', alignItems: 'center', gap: 4 }}>
                          <button
                            className="erp-btn"
                            style={{ height: 24, padding: '0 6px', fontSize: 10.5, display: 'inline-flex', alignItems: 'center', gap: 3, whiteSpace: 'nowrap' }}
                            onClick={() => setViewItem(item)}
                            title="Lihat Detail (View)"
                          >
                            <Eye size={11} /> View
                          </button>
                          <button
                            className="erp-btn"
                            style={{ height: 24, padding: '0 6px', fontSize: 10.5, display: 'inline-flex', alignItems: 'center', gap: 3, whiteSpace: 'nowrap' }}
                            onClick={() => handleOpenEdit(item)}
                            title="Edit (Update)"
                          >
                            <Edit2 size={11} /> Edit
                          </button>
                          <button
                            className="erp-btn erp-btn-danger"
                            style={{ height: 24, padding: '0 6px', fontSize: 10.5, display: 'inline-flex', alignItems: 'center', gap: 3, whiteSpace: 'nowrap' }}
                            onClick={() => handleDelete(item.id, item.item_name)}
                            title="Hapus (Delete)"
                          >
                            <Trash2 size={11} />
                          </button>
                        </div>
                      </td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>
        </div>
      </div>

      {/* DRAWER VIEW DETAIL BARANG & TARIF (RIGHT SLIDER) */}
      {viewItem && (
        <div className="erp-drawer-overlay" onClick={() => setViewItem(null)} style={{ zIndex: 9999 }}>
          <div className="erp-drawer" style={{ width: '600px', maxWidth: '95vw' }} onClick={e => e.stopPropagation()}>
            <div className="erp-drawer-header">
              <div style={{ display: 'flex', alignItems: 'center', gap: 8, fontSize: 16, fontWeight: 700 }}>
                <Eye size={16} color="var(--brand)" />
                <span>Detail Barang Laundry: {viewItem.item_name}</span>
              </div>
              <button className="erp-drawer-close" onClick={() => setViewItem(null)} title="Tutup Slider">&times;</button>
            </div>
            <div className="erp-drawer-body" style={{ display: 'flex', flexDirection: 'column', gap: 14, overflowY: 'auto', padding: '20px', fontSize: 12 }}>
              <div style={{ padding: '12px 14px', background: 'var(--surface-hover)', borderRadius: 6, display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 10 }}>
                <div><span style={{ color: 'var(--text-muted)' }}>Kode:</span> <strong>{viewItem.code}</strong></div>
                <div><span style={{ color: 'var(--text-muted)' }}>Alias:</span> <strong>{viewItem.alias || '-'}</strong></div>
                <div><span style={{ color: 'var(--text-muted)' }}>Kategori:</span> <strong>{viewItem.category_name}</strong></div>
                <div><span style={{ color: 'var(--text-muted)' }}>Visibilitas:</span> <strong>{viewItem.visibility}</strong></div>
                <div><span style={{ color: 'var(--text-muted)' }}>Berat per potong:</span> <strong>{viewItem.weight_kg ? `${viewItem.weight_kg.toLocaleString('id-ID')} kg` : 'Belum diisi'}</strong></div>
                <div style={{ gridColumn: 'span 2' }}><span style={{ color: 'var(--text-muted)' }}>Deskripsi:</span> <div>{viewItem.description || '-'}</div></div>
              </div>

              <div>
                <span style={{ fontSize: 12.5, fontWeight: 700, color: 'var(--text-main)', display: 'block', marginBottom: 8 }}>
                  Matriks Tarif Layanan:
                </span>
                <div style={{ border: '1px solid var(--border)', borderRadius: 6, overflow: 'hidden' }}>
                  <table className="erp-table" style={{ fontSize: 11.5 }}>
                    <thead>
                      <tr>
                        <th>Layanan</th>
                        <th style={{ textAlign: 'right' }}>Tarif Tamu</th>
                        <th style={{ textAlign: 'right' }}>Biaya Hotel (HPP)</th>
                      </tr>
                    </thead>
                    <tbody>
                      {viewItem.rates.map(r => (
                        <tr key={r.service_id}>
                          <td><strong>{r.service_name}</strong></td>
                          <td style={{ textAlign: 'right', color: 'var(--brand)', fontWeight: 700 }}>
                            Rp {r.cost_to_guest.toLocaleString('id-ID')}
                          </td>
                          <td style={{ textAlign: 'right', color: 'var(--text-sub)' }}>
                            Rp {r.cost_to_hotel.toLocaleString('id-ID')}
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </div>
            </div>
            <div className="erp-drawer-footer" style={{ display: 'flex', justifyContent: 'flex-end', gap: 8 }}>
              <button
                type="button"
                className="erp-btn"
                onClick={() => {
                  handleOpenEdit(viewItem);
                  setViewItem(null);
                }}
              >
                <Edit2 size={13} /> Edit Barang &amp; Tarif
              </button>
              <button
                type="button"
                className="erp-btn erp-btn-secondary"
                onClick={() => setViewItem(null)}
              >
                Tutup
              </button>
            </div>
          </div>
        </div>
      )}

      {/* DRAWER CREATE / EDIT WITH DUAL PRICING MATRIX (RIGHT SLIDER) */}
      {showModal && (
        <div className="erp-drawer-overlay" onClick={() => setShowModal(false)} style={{ zIndex: 9999 }}>
          <div className="erp-drawer" style={{ width: '720px', maxWidth: '95vw' }} onClick={e => e.stopPropagation()}>
            <div className="erp-drawer-header">
              <div style={{ fontSize: 16, fontWeight: 700 }}>
                {editingId ? 'Edit Barang Laundry & Tarif Ganda' : 'Tambah Barang Laundry Baru'}
              </div>
              <button className="erp-drawer-close" onClick={() => setShowModal(false)} title="Tutup Slider">&times;</button>
            </div>
            <form onSubmit={handleSave} style={{ display: 'flex', flexDirection: 'column', flex: 1, minHeight: 0 }}>
              <div className="erp-drawer-body" style={{ overflowY: 'auto', padding: '20px' }}>
                <div className="erp-form-row">
                  <div className="erp-field">
                    <label className="erp-label">Kode Item *</label>
                    <input
                      className="erp-input"
                      value={formCode}
                      onChange={e => setFormCode(e.target.value)}
                      placeholder="Contoh: LND-MSH"
                      required
                    />
                  </div>
                  <div className="erp-field">
                    <label className="erp-label">Alias (Singkatan)</label>
                    <input
                      className="erp-input"
                      value={formAlias}
                      onChange={e => setFormAlias(e.target.value)}
                      placeholder="Contoh: MSH"
                    />
                  </div>
                </div>

                <div className="erp-field">
                  <label className="erp-label">Nama Barang Laundry *</label>
                  <input
                    className="erp-input"
                    value={formName}
                    onChange={e => setFormName(e.target.value)}
                    placeholder="Contoh: Kemeja Lengan Panjang"
                    required
                  />
                </div>

                <div className="erp-form-row">
                  <div className="erp-field">
                    <label className="erp-label">Kategori Pakaian / Linen</label>
                    <select
                      className="erp-select"
                      value={formCategoryId}
                      onChange={e => setFormCategoryId(e.target.value)}
                    >
                      <option value="">-- Tanpa Kategori --</option>
                      {categories.map(c => (
                        <option key={c.id} value={c.id}>{c.category_name}</option>
                      ))}
                    </select>
                  </div>
                  <div className="erp-field">
                    <label className="erp-label">Peruntukan (Visibility)</label>
                    <select
                      className="erp-select"
                      value={formVisibility}
                      onChange={e => setFormVisibility(e.target.value as any)}
                    >
                      <option value="GUEST_LAUNDRY">Guest Laundry Saja</option>
                      <option value="HOTEL_LAUNDRY">Hotel Laundry Saja</option>
                      <option value="BOTH">Keduanya (Guest &amp; Hotel)</option>
                    </select>
                  </div>
                </div>

                <div className="erp-field">
                  <label className="erp-label">Deskripsi / Perawatan Kain</label>
                  <input
                    className="erp-input"
                    value={formDesc}
                    onChange={e => setFormDesc(e.target.value)}
                    placeholder="Keterangan perlakuan khusus pencucian..."
                  />
                </div>

                <div className="erp-field">
                  <label className="erp-label" htmlFor="laundry-weight">Berat kering per potong (kg)</label>
                  <input
                    id="laundry-weight"
                    type="number"
                    min={0}
                    step="0.001"
                    className="erp-input"
                    value={formWeight}
                    onChange={e => setFormWeight(e.target.value)}
                    placeholder="Contoh: 0,25 untuk kemeja"
                  />
                  <div style={{ fontSize: 11.5, color: 'var(--text-sub)', marginTop: 4 }}>Dipakai untuk menghitung deterjen dan bahan lain yang takarannya per kg.</div>
                </div>

                {/* DUAL PRICING MATRIX BLOCK */}
                <div style={{ marginTop: 16, borderTop: '1px solid var(--border)', paddingTop: 14 }}>
                  <div style={{ fontWeight: 700, fontSize: 13, marginBottom: 10, display: 'flex', alignItems: 'center', gap: 6 }}>
                    <DollarSign size={15} color="var(--brand)" />
                    <span>Matriks Tarif Ganda (Dual Pricing Rates Matrix)</span>
                  </div>
                  <div style={{ fontSize: 11, color: 'var(--text-sub)', marginBottom: 10 }}>
                    Tentukan tarif jual ke tamu dan estimasi biaya pokok pencucian internal properti untuk setiap jasa.
                  </div>

                  <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
                    {services.map(s => {
                      const rate = formRates[s.id] || { guest: 0, hotel: 0 };
                      return (
                        <div
                          key={s.id}
                          style={{
                            padding: '10px 12px',
                            borderRadius: 6,
                            border: '1px solid var(--border)',
                            background: 'var(--surface-hover)',
                            display: 'grid',
                            gridTemplateColumns: '1.2fr 1fr 1fr',
                            gap: 10,
                            alignItems: 'center',
                          }}
                        >
                          <div style={{ fontWeight: 600, fontSize: 12 }}>
                            {s.name}
                            <div style={{ fontSize: 10, color: 'var(--text-sub)' }}>Alias: {s.alias}</div>
                          </div>
                          <div>
                            <label style={{ fontSize: 10, fontWeight: 700, color: '#10b981', display: 'block', marginBottom: 2 }}>
                              Tarif Tamu (Rp)
                            </label>
                            <input
                              type="number"
                              className="erp-input"
                              style={{ height: 28, fontSize: 12 }}
                              value={rate.guest}
                              onChange={e => {
                                const val = parseInt(e.target.value) || 0;
                                setFormRates(prev => ({
                                  ...prev,
                                  [s.id]: { ...rate, guest: val }
                                }));
                              }}
                            />
                          </div>
                          <div>
                            <label style={{ fontSize: 10, fontWeight: 700, color: '#f59e0b', display: 'block', marginBottom: 2 }}>
                              Biaya Hotel (Rp)
                            </label>
                            <input
                              type="number"
                              className="erp-input"
                              style={{ height: 28, fontSize: 12 }}
                              value={rate.hotel}
                              onChange={e => {
                                const val = parseInt(e.target.value) || 0;
                                setFormRates(prev => ({
                                  ...prev,
                                  [s.id]: { ...rate, hotel: val }
                                }));
                              }}
                            />
                          </div>
                        </div>
                      );
                    })}
                  </div>
                </div>
              </div>
              <div className="erp-drawer-footer">
                <button type="button" className="erp-btn" onClick={() => setShowModal(false)}>Batal</button>
                <button type="submit" className="erp-btn erp-btn-primary" disabled={saving}>
                  <Save size={14} /> {saving ? 'Menyimpan...' : 'Simpan Barang'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}

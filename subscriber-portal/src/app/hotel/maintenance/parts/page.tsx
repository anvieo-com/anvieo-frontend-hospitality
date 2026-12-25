'use client';

import React, { useState, useEffect } from 'react';
import {
  Wrench, Plus, Search, RefreshCw, CheckCircle, AlertCircle,
  Eye, Edit, Trash2, X, Check, DollarSign, Package
} from 'lucide-react';
import { api } from '@/lib/api';
import LoadingOverlay from '@/components/LoadingOverlay';

interface PartItem {
  id: string;
  item_id: string;
  parent_item_name?: string;
  part_alias: string;
  part_name: string;
  part_number?: string;
  unit_cost: number;
  description?: string;
  is_active: boolean;
}

interface AssetItem {
  id: string;
  name: string;
  alias: string;
}

export default function MaintenancePartsPage() {
  const [loading, setLoading] = useState(true);
  const [parts, setParts] = useState<PartItem[]>([]);
  const [items, setItems] = useState<AssetItem[]>([]);

  const [search, setSearch] = useState('');
  const [itemFilter, setItemFilter] = useState('');
  const [toast, setToast] = useState<{ ok: boolean; msg: string } | null>(null);

  // 95% Right Slider Drawer
  const [isDrawerOpen, setIsDrawerOpen] = useState(false);
  const [drawerMode, setDrawerMode] = useState<'create' | 'edit'>('create');
  const [editingId, setEditingId] = useState<string | null>(null);

  const [formData, setFormData] = useState({
    item_id: '',
    part_alias: '',
    part_name: '',
    part_number: '',
    unit_cost: 0,
    description: '',
    is_active: true
  });

  const notify = (msg: string, ok = true) => {
    setToast({ ok, msg });
    setTimeout(() => setToast(null), 4000);
  };

  const loadAll = async () => {
    setLoading(true);
    try {
      const [partData, itemData] = await Promise.all([
        api.get('/hotel/engineering/parts'),
        api.get('/hotel/engineering/items')
      ]);
      setParts(partData || []);
      setItems(itemData || []);
    } catch (err: any) {
      notify(err.message || 'Gagal memuat katalog suku cadang', false);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadAll();
  }, []);

  const openCreateDrawer = () => {
    setDrawerMode('create');
    setEditingId(null);
    setFormData({
      item_id: items[0]?.id || '',
      part_alias: '',
      part_name: '',
      part_number: '',
      unit_cost: 50000,
      description: '',
      is_active: true
    });
    setIsDrawerOpen(true);
  };

  const openEditDrawer = (part: PartItem) => {
    setDrawerMode('edit');
    setEditingId(part.id);
    setFormData({
      item_id: part.item_id,
      part_alias: part.part_alias,
      part_name: part.part_name,
      part_number: part.part_number || '',
      unit_cost: part.unit_cost || 0,
      description: part.description || '',
      is_active: part.is_active
    });
    setIsDrawerOpen(true);
  };

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!formData.item_id || !formData.part_alias || !formData.part_name) {
      notify('Induk aset, kode alias part, dan nama suku cadang wajib diisi', false);
      return;
    }

    try {
      if (drawerMode === 'create') {
        await api.post('/hotel/engineering/parts', formData);
        notify('Suku cadang baru berhasil didaftarkan ke katalog!');
      }
      setIsDrawerOpen(false);
      loadAll();
    } catch (err: any) {
      notify(err.message || 'Gagal menyimpan suku cadang', false);
    }
  };

  const handleDeletePart = async (part: PartItem) => {
    if (!confirm(`Hapus suku cadang "${part.part_name}" (${part.part_alias})?`)) return;
    try {
      await api.delete(`/hotel/engineering/parts/${part.id}`);
      notify(`Suku cadang "${part.part_name}" berhasil dihapus!`);
      loadAll();
    } catch (err: any) {
      notify(err.message || 'Gagal menghapus suku cadang', false);
    }
  };

  const filtered = parts.filter(p => {
    const q = search.trim().toLowerCase();
    const matchSearch =
      !q ||
      p.part_name.toLowerCase().includes(q) ||
      p.part_alias.toLowerCase().includes(q) ||
      (p.part_number || '').toLowerCase().includes(q) ||
      (p.parent_item_name || '').toLowerCase().includes(q);
    const matchItem = !itemFilter || p.item_id === itemFilter;
    return matchSearch && matchItem;
  });

  return (
    <div className="erp-page">
      {loading && <LoadingOverlay />}

      {/* Topbar */}
      <div className="erp-topbar">
        <div>
          <div className="erp-topbar-title" style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
            <Wrench size={18} color="var(--brand)" />
            <span>Katalog Suku Cadang &amp; Komponen Aset</span>
          </div>
          <div className="erp-topbar-sub">
            Hotel &middot; Engineering Parts Catalog &middot; Sub-komponen kompresor, remote, katup, selang drainase, &amp; estimasi biaya unit
          </div>
        </div>
        <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
          <button className="erp-btn" onClick={loadAll} title="Refresh Data">
            <RefreshCw size={14} />
            <span>Refresh</span>
          </button>
          <button className="erp-btn erp-btn-primary" onClick={openCreateDrawer}>
            <Plus size={14} />
            <span>Tambah Suku Cadang Baru</span>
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

        {/* Filter bar */}
        <div className="erp-card" style={{ marginBottom: 16, padding: '12px 16px' }}>
          <div style={{ display: 'flex', flexWrap: 'wrap', gap: 12, alignItems: 'center', justifyContent: 'space-between' }}>
            <div style={{ display: 'flex', gap: 10, flex: 1, minWidth: 280 }}>
              <div style={{ position: 'relative', flex: 1 }}>
                <Search size={15} style={{ position: 'absolute', left: 12, top: 11, color: '#94a3b8' }} />
                <input
                  type="text"
                  className="erp-input"
                  style={{ paddingLeft: 34 }}
                  placeholder="Cari suku cadang, part number, kode..."
                  value={search}
                  onChange={e => setSearch(e.target.value)}
                />
              </div>
              <select
                className="erp-select"
                style={{ width: 220 }}
                value={itemFilter}
                onChange={e => setItemFilter(e.target.value)}
              >
                <option value="">Semua Induk Aset</option>
                {items.map(it => (
                  <option key={it.id} value={it.id}>
                    {it.name}
                  </option>
                ))}
              </select>
            </div>
            <button className="erp-btn" onClick={loadAll} title="Refresh">
              <RefreshCw size={14} />
              <span>Refresh</span>
            </button>
          </div>
        </div>

        {/* PARTS TABLE */}
        <div className="erp-card">
          <div className="erp-table-responsive">
            <table className="erp-table">
              <thead>
                <tr>
                  <th>Kode &amp; Nama Suku Cadang</th>
                  <th>Induk Aset (Parent Item)</th>
                  <th>Nomor Part Pabrikan</th>
                  <th style={{ textAlign: 'right' }}>Estimasi Biaya Satuan</th>
                  <th>Deskripsi Spesifikasi</th>
                  <th style={{ textAlign: 'center' }}>Status</th>
                  <th style={{ textAlign: 'center' }}>Aksi</th>
                </tr>
              </thead>
              <tbody>
                {filtered.length === 0 ? (
                  <tr>
                    <td colSpan={7} style={{ textAlign: 'center', padding: '36px 0', color: '#64748b' }}>
                      Belum ada suku cadang terdaftar.
                    </td>
                  </tr>
                ) : (
                  filtered.map(p => (
                    <tr key={p.id}>
                      <td>
                        <div style={{ fontWeight: 800, color: 'var(--brand)' }}>{p.part_name}</div>
                        <div style={{ fontSize: 11, color: '#64748b' }}>Kode: {p.part_alias}</div>
                      </td>
                      <td>
                        <div style={{ fontWeight: 600, fontSize: 12 }}>{p.parent_item_name || '-'}</div>
                      </td>
                      <td>
                        <span className="chip chip-neutral" style={{ fontSize: 10.5 }}>
                          {p.part_number || '-'}
                        </span>
                      </td>
                      <td style={{ textAlign: 'right', fontWeight: 700, color: '#2563eb' }}>
                        Rp {Number(p.unit_cost).toLocaleString('id-ID')}
                      </td>
                      <td style={{ fontSize: 12 }}>{p.description || '-'}</td>
                      <td style={{ textAlign: 'center' }}>
                        <span className={`chip ${p.is_active ? 'chip-success' : 'chip-danger'}`}>
                          {p.is_active ? 'TERSEDIA' : 'NONAKTIF'}
                        </span>
                      </td>
                      <td style={{ textAlign: 'center' }}>
                        <button
                          className="erp-btn-icon erp-btn-icon-danger"
                          onClick={() => handleDeletePart(p)}
                          title="Hapus Suku Cadang"
                        >
                          <Trash2 size={13} />
                        </button>
                      </td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>
        </div>
      </div>

      {/* 95% RIGHT SLIDER DRAWER FOR CREATE PART */}
      {isDrawerOpen && (
        <div className="erp-drawer-overlay" onClick={() => setIsDrawerOpen(false)}>
          <div
            className="erp-drawer"
            style={{ width: '95vw', maxWidth: '640px' }}
            onClick={e => e.stopPropagation()}
          >
            <div className="erp-drawer-header">
              <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                <Wrench size={18} color="var(--brand)" />
                <span style={{ fontWeight: 800 }}>Registrasi Suku Cadang Komponen Baru</span>
              </div>
              <button className="erp-drawer-close" onClick={() => setIsDrawerOpen(false)}>
                <X size={18} />
              </button>
            </div>

            <form onSubmit={handleSave}>
              <div className="erp-drawer-body" style={{ display: 'flex', flexDirection: 'column', gap: 14 }}>
                <div className="erp-field">
                  <label className="erp-label">Peralatan Induk (Parent Asset) *</label>
                  <select
                    className="erp-select"
                    required
                    value={formData.item_id}
                    onChange={e => setFormData({ ...formData, item_id: e.target.value })}
                  >
                    <option value="">Pilih Aset</option>
                    {items.map(it => (
                      <option key={it.id} value={it.id}>
                        {it.name} ({it.alias})
                      </option>
                    ))}
                  </select>
                </div>

                <div className="erp-form-row">
                  <div className="erp-field" style={{ flex: 1 }}>
                    <label className="erp-label">Kode Alias Part *</label>
                    <input
                      type="text"
                      className="erp-input"
                      required
                      placeholder="Contoh: PART-COMP-15"
                      value={formData.part_alias}
                      onChange={e => setFormData({ ...formData, part_alias: e.target.value })}
                    />
                  </div>
                  <div className="erp-field" style={{ flex: 2 }}>
                    <label className="erp-label">Nama Komponen / Suku Cadang *</label>
                    <input
                      type="text"
                      className="erp-input"
                      required
                      placeholder="Contoh: Rotary Compressor 1.5PK"
                      value={formData.part_name}
                      onChange={e => setFormData({ ...formData, part_name: e.target.value })}
                    />
                  </div>
                </div>

                <div className="erp-form-row">
                  <div className="erp-field" style={{ flex: 1 }}>
                    <label className="erp-label">Nomor Seri Part Pabrikan</label>
                    <input
                      type="text"
                      className="erp-input"
                      placeholder="Contoh: RC-15-DK"
                      value={formData.part_number}
                      onChange={e => setFormData({ ...formData, part_number: e.target.value })}
                    />
                  </div>
                  <div className="erp-field" style={{ flex: 1 }}>
                    <label className="erp-label">Estimasi Harga Satuan (Rp) *</label>
                    <input
                      type="number"
                      className="erp-input"
                      required
                      value={formData.unit_cost}
                      onChange={e => setFormData({ ...formData, unit_cost: Number(e.target.value) })}
                    />
                  </div>
                </div>

                <div className="erp-field">
                  <label className="erp-label">Deskripsi &amp; Spesifikasi Suku Cadang</label>
                  <textarea
                    className="erp-input"
                    rows={2}
                    placeholder="Contoh: Kompresor inverter refrigerant R32 tegangan 220V..."
                    value={formData.description}
                    onChange={e => setFormData({ ...formData, description: e.target.value })}
                  />
                </div>
              </div>

              <div className="erp-drawer-footer">
                <button type="button" className="erp-btn" onClick={() => setIsDrawerOpen(false)}>
                  Batal
                </button>
                <button type="submit" className="erp-btn erp-btn-primary">
                  Simpan Suku Cadang
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}

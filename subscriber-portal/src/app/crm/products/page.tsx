'use client';

import React, { useState, useEffect, useCallback } from 'react';
import { api } from '@/lib/api';
import { useCrmPerm } from '@/components/CrmPermissionGate';
import LoadingOverlay from '@/components/LoadingOverlay';
import {
  Package,
  Plus,
  RefreshCw,
  Search,
  Filter,
  DollarSign,
  Tag,
  Building,
  Eye,
  EyeOff,
} from 'lucide-react';

const fmtIDR = (val?: number | string | null) => {
  if (val === null || val === undefined) return 'Rp 0';
  return new Intl.NumberFormat('id-ID', {
    style: 'currency',
    currency: 'IDR',
    minimumFractionDigits: 0,
    maximumFractionDigits: 0,
  }).format(Number(val));
};

export default function ProductsCatalogPage() {
  const { can, canManage, hasCode } = useCrmPerm('products');
  const canViewCost = hasCode('crm.products.view_cost');

  const [loading, setLoading] = useState(true);
  const [syncing, setSyncing] = useState(false);
  const [products, setProducts] = useState<any[]>([]);
  const [search, setSearch] = useState('');
  const [filterType, setFilterType] = useState('all');

  // Drawer
  const [showDrawer, setShowDrawer] = useState(false);
  const [saving, setSaving] = useState(false);
  const [formData, setFormData] = useState({
    sku: '',
    name: '',
    description: '',
    product_type: 'banquet_package',
    price: '500000',
    cost_price: '250000',
    is_active: true,
  });

  const [toast, setToast] = useState<{ msg: string; ok: boolean } | null>(null);
  const notify = (msg: string, ok = true) => {
    setToast({ msg, ok });
    setTimeout(() => setToast(null), 3500);
  };

  const fetchProducts = useCallback(async () => {
    setLoading(true);
    try {
      const res = await api.get('/crm/products');
      setProducts(res?.data || res?.items || res || []);
    } catch (err: any) {
      notify(err?.message || 'Gagal memuat katalog produk', false);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    fetchProducts();
  }, [fetchProducts]);

  const handleSyncHospitality = async () => {
    setSyncing(true);
    try {
      const res = await api.post('/crm/products/sync-hospitality');
      const syncedCount = res?.synced_items ?? res?.data?.synced_items ?? 'beberapa';
      notify(`Katalog berhasil disinkronkan (${syncedCount} item diimpor/diperbarui)`);
      fetchProducts();
    } catch (err: any) {
      notify(err?.message || 'Gagal menyinkronkan katalog operasional hotel', false);
    } finally {
      setSyncing(false);
    }
  };

  const handleCreateProduct = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true);
    try {
      await api.post('/crm/products', {
        ...formData,
        price: Number(formData.price),
        cost_price: formData.cost_price ? Number(formData.cost_price) : 0,
      });
      notify('Produk baru berhasil ditambahkan');
      setShowDrawer(false);
      fetchProducts();
    } catch (err: any) {
      notify(err?.message || 'Gagal menambahkan produk', false);
    } finally {
      setSaving(false);
    }
  };

  const filteredProducts = products.filter((p) => {
    if (filterType !== 'all' && p.product_type !== filterType) return false;
    if (search) {
      const q = search.toLowerCase();
      const matchName = p.name?.toLowerCase().includes(q);
      const matchSku = p.sku?.toLowerCase().includes(q);
      return matchName || matchSku;
    }
    return true;
  });

  return (
    <div className="erp-page">
      <LoadingOverlay loading={loading} text="Memuat Katalog Produk..." />
      {toast && (
        <div className={`erp-toast ${toast.ok ? 'success' : 'error'}`} style={{ position: 'fixed', top: 20, right: 20, zIndex: 9999 }}>
          {toast.msg}
        </div>
      )}

      {/* Topbar */}
      <div className="erp-topbar">
        <div>
          <div className="erp-topbar-title">Hospitality Products & Packages</div>
          <div className="erp-topbar-sub">
            Master katalog kamar, paket banquet, menu catering, serta sinkronisasi operasional
          </div>
        </div>
        <div style={{ display: 'flex', gap: 8 }}>
          {canManage && (
            <button
              type="button"
              className="erp-btn"
              onClick={handleSyncHospitality}
              disabled={syncing}
              style={{ display: 'inline-flex', alignItems: 'center', gap: 6 }}
            >
              <RefreshCw size={14} className={syncing ? 'animate-spin' : ''} />
              {syncing ? 'Menyinkronkan...' : 'Sinkron Katalog Hotel/Banquet/Resto'}
            </button>
          )}
          {canManage && (
            <button
              type="button"
              className="erp-btn erp-btn-primary"
              onClick={() => setShowDrawer(true)}
              style={{ display: 'inline-flex', alignItems: 'center', gap: 6 }}
            >
              <Plus size={14} /> Tambah Produk
            </button>
          )}
        </div>
      </div>

      <div className="erp-scroll">
        {/* Search & Filter */}
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 12, marginBottom: 16 }}>
          <div style={{ display: 'flex', gap: 8, alignItems: 'center' }}>
            <input
              className="erp-input"
              placeholder="Cari SKU atau nama produk..."
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              style={{ width: 260 }}
            />
            <select
              className="erp-select"
              value={filterType}
              onChange={(e) => setFilterType(e.target.value)}
            >
              <option value="all">Semua Kategori</option>
              <option value="room_rate">Room / Kamar Hotel</option>
              <option value="banquet_package">Paket Banquet / MICE</option>
              <option value="fnb_item">Menu Catering & Resto</option>
              <option value="general">Lainnya / Umum</option>
            </select>
          </div>
        </div>

        {/* Products Table */}
        <div className="erp-card" style={{ padding: 16 }}>
          <table className="erp-table">
            <thead>
              <tr>
                <th>SKU</th>
                <th>Nama Produk / Paket</th>
                <th>Kategori Tipe</th>
                <th style={{ textAlign: 'right' }}>Harga Jual</th>
                <th style={{ textAlign: 'right' }}>HPP / Cost Price</th>
                <th style={{ textAlign: 'center' }}>Status</th>
              </tr>
            </thead>
            <tbody>
              {filteredProducts.map((p) => (
                <tr key={p.id}>
                  <td style={{ fontWeight: 600, color: 'var(--text-sub)' }}>{p.sku}</td>
                  <td>
                    <div style={{ fontWeight: 600, color: 'var(--text-main)' }}>{p.name}</div>
                    {p.description && <div style={{ fontSize: 11, color: 'var(--text-faint)' }}>{p.description}</div>}
                  </td>
                  <td>
                    <span style={{ fontSize: 11, padding: '2px 8px', borderRadius: 4, background: 'var(--surface-hover)', textTransform: 'capitalize' }}>
                      {p.product_type?.replace(/_/g, ' ')}
                    </span>
                  </td>
                  <td style={{ textAlign: 'right', fontWeight: 700, color: '#16a34a' }}>
                    {fmtIDR(p.price)}
                  </td>
                  <td style={{ textAlign: 'right' }}>
                    {canViewCost ? (
                      <span style={{ color: 'var(--text-sub)' }}>{fmtIDR(p.cost_price)}</span>
                    ) : (
                      <span style={{ color: 'var(--text-faint)', letterSpacing: 2 }}>******</span>
                    )}
                  </td>
                  <td style={{ textAlign: 'center' }}>
                    <span
                      style={{
                        padding: '2px 8px',
                        borderRadius: 4,
                        fontSize: 11,
                        background: p.is_active ? '#dcfce7' : '#fee2e2',
                        color: p.is_active ? '#15803d' : '#dc2626',
                        fontWeight: 600,
                      }}
                    >
                      {p.is_active ? 'Aktif' : 'Non-aktif'}
                    </span>
                  </td>
                </tr>
              ))}
              {filteredProducts.length === 0 && !loading && (
                <tr>
                  <td colSpan={6} style={{ textAlign: 'center', padding: 32, color: 'var(--text-faint)' }}>
                    Tidak ada produk yang sesuai filter.
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      </div>

      {/* Drawer Tambah Produk */}
      {showDrawer && (
        <div className="erp-drawer-overlay" onClick={(e) => e.target === e.currentTarget && !saving && setShowDrawer(false)}>
          <div className="erp-drawer" style={{ width: 480 }}>
            <div className="erp-drawer-header">
              <div className="erp-drawer-title">Tambah Produk / Paket Baru</div>
              <button className="erp-btn-icon" onClick={() => setShowDrawer(false)} disabled={saving}>
                &times;
              </button>
            </div>
            <form onSubmit={handleCreateProduct}>
              <div className="erp-drawer-body" style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
                <div>
                  <label className="erp-label">SKU / Kode Produk *</label>
                  <input
                    className="erp-input"
                    placeholder="Contoh: BNQ-PKG-WEDDING"
                    value={formData.sku}
                    onChange={(e) => setFormData({ ...formData, sku: e.target.value })}
                    required
                  />
                </div>
                <div>
                  <label className="erp-label">Nama Produk / Paket *</label>
                  <input
                    className="erp-input"
                    placeholder="Paket Wedding Emerald 300 Pax"
                    value={formData.name}
                    onChange={(e) => setFormData({ ...formData, name: e.target.value })}
                    required
                  />
                </div>
                <div>
                  <label className="erp-label">Kategori Tipe</label>
                  <select
                    className="erp-select"
                    value={formData.product_type}
                    onChange={(e) => setFormData({ ...formData, product_type: e.target.value })}
                  >
                    <option value="banquet_package">Paket Banquet / MICE</option>
                    <option value="room_rate">Room / Kamar Hotel</option>
                    <option value="fnb_item">Menu Catering & Resto</option>
                    <option value="general">Umum / Lainnya</option>
                  </select>
                </div>
                <div>
                  <label className="erp-label">Harga Jual (IDR) *</label>
                  <input
                    type="number"
                    className="erp-input"
                    value={formData.price}
                    onChange={(e) => setFormData({ ...formData, price: e.target.value })}
                    required
                  />
                </div>
                {canViewCost && (
                  <div>
                    <label className="erp-label">HPP / Cost Price (IDR)</label>
                    <input
                      type="number"
                      className="erp-input"
                      value={formData.cost_price}
                      onChange={(e) => setFormData({ ...formData, cost_price: e.target.value })}
                    />
                  </div>
                )}
                <div>
                  <label className="erp-label">Deskripsi & Inklusi</label>
                  <textarea
                    className="erp-input"
                    rows={3}
                    placeholder="Fasilitas panggung, sound system 5000 watt, buffet 300 pax..."
                    value={formData.description}
                    onChange={(e) => setFormData({ ...formData, description: e.target.value })}
                  />
                </div>
              </div>
              <div className="erp-drawer-footer">
                <button type="button" className="erp-btn" onClick={() => setShowDrawer(false)} disabled={saving}>
                  Batal
                </button>
                <button type="submit" className="erp-btn erp-btn-primary" disabled={saving}>
                  {saving ? 'Menyimpan...' : 'Simpan Produk'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}

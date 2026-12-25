'use client';

import React, { useState, useEffect } from 'react';
import {
  FileText, Plus, Search, RefreshCw, CheckCircle, AlertCircle,
  Eye, X, Check, ArrowRight, ArrowLeftRight, Trash2, Box, Sparkles
} from 'lucide-react';
import { api } from '@/lib/api';
import LoadingOverlay from '@/components/LoadingOverlay';

interface MinibarItem {
  id: string;
  item_code: string;
  item_name: string;
  unit: string;
}

interface VoucherItem {
  id: string;
  item_id: string;
  item_code: string;
  item_name: string;
  quantity: number;
  unit: string;
}

interface MinibarVoucher {
  id: string;
  voucher_number: string;
  voucher_type: 'ISSUE' | 'RETURN';
  voucher_date: string;
  room_number: string;
  source_location: string;
  destination_location: string;
  status: string;
  notes?: string;
  created_by_user?: string;
  created_at: string;
}

export default function MinibarVouchersPage() {
  const [loading, setLoading] = useState(true);
  const [vouchers, setVouchers] = useState<MinibarVoucher[]>([]);
  const [items, setItems] = useState<MinibarItem[]>([]);
  const [search, setSearch] = useState('');
  const [typeFilter, setTypeFilter] = useState('');
  const [toast, setToast] = useState<{ ok: boolean; msg: string } | null>(null);

  // 95% Right Slider Drawer
  const [isDrawerOpen, setIsDrawerOpen] = useState(false);
  const [drawerMode, setDrawerMode] = useState<'create' | 'view'>('create');
  const [selectedVoucher, setSelectedVoucher] = useState<MinibarVoucher | null>(null);
  const [selectedVoucherItems, setSelectedVoucherItems] = useState<VoucherItem[]>([]);

  // Form State
  const [formData, setFormData] = useState({
    voucher_type: 'ISSUE',
    room_number: '101',
    source_location: 'Central Store',
    destination_location: 'Room Stock',
    notes: '',
    created_by_user: 'Store Keeper',
  });
  const [voucherItems, setVoucherItems] = useState<Array<{ item_id: string; quantity: number }>>([
    { item_id: '', quantity: 2 },
  ]);

  const notify = (msg: string, ok = true) => {
    setToast({ ok, msg });
    setTimeout(() => setToast(null), 4000);
  };

  const loadData = async () => {
    setLoading(true);
    try {
      const [vRes, iRes] = await Promise.all([
        api.get('/hotel/minibar/vouchers'),
        api.get('/hotel/minibar/items'),
      ]);
      setVouchers(vRes || []);
      setItems(iRes || []);
      if (iRes && iRes.length > 0 && !voucherItems[0].item_id) {
        setVoucherItems([{ item_id: iRes[0].id, quantity: 2 }]);
      }
    } catch (err: any) {
      notify(err.message || 'Gagal memuat voucher minibar', false);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadData();
  }, []);

  const openCreateDrawer = () => {
    setDrawerMode('create');
    setSelectedVoucher(null);
    setFormData({
      voucher_type: 'ISSUE',
      room_number: '101',
      source_location: 'Central Store',
      destination_location: 'Room Stock',
      notes: '',
      created_by_user: 'Store Keeper',
    });
    setVoucherItems(items.length > 0 ? [{ item_id: items[0].id, quantity: 2 }] : []);
    setIsDrawerOpen(true);
  };

  const openViewDrawer = async (v: MinibarVoucher) => {
    setSelectedVoucher(v);
    setDrawerMode('view');
    try {
      const detail = await api.get(`/hotel/minibar/vouchers/${v.id}`);
      setSelectedVoucherItems(detail?.items || []);
    } catch (err) {
      console.error(err);
    }
    setIsDrawerOpen(true);
  };

  const handleSaveVoucher = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!formData.room_number) {
      notify('Nomor kamar wajib diisi', false);
      return;
    }
    const validItems = voucherItems.filter(it => it.item_id && it.quantity > 0);
    if (validItems.length === 0) {
      notify('Minimal pilih 1 item barang minibar', false);
      return;
    }

    try {
      await api.post('/hotel/minibar/vouchers', {
        ...formData,
        items: validItems,
      });
      notify('Voucher mutasi stok minibar berhasil diterbitkan!');
      setIsDrawerOpen(false);
      loadData();
    } catch (err: any) {
      notify(err.message || 'Gagal menerbitkan voucher', false);
    }
  };

  const loadDefaultParItems = async (rNum: string) => {
    if (!rNum.trim()) {
      notify('Masukkan nomor kamar terlebih dahulu', false);
      return;
    }
    try {
      const defaultItems: any[] = await api.get(`/hotel/minibar/vouchers/default-items/${encodeURIComponent(rNum.trim())}`);
      if (defaultItems && defaultItems.length > 0) {
        setVoucherItems(defaultItems.map(it => ({
          item_id: it.item_id,
          quantity: it.quantity || 2,
        })));
        notify(`Berhasil memuat ${defaultItems.length} item par standar kamar ${rNum}`);
      } else {
        notify(`Tidak ada alokasi par standar khusus untuk kamar ${rNum}`, false);
      }
    } catch (err: any) {
      notify(err.message || 'Gagal memuat par standar kamar', false);
    }
  };

  const handleDeleteVoucher = async (v: MinibarVoucher) => {
    if (!confirm(`Hapus / Void voucher mutasi "${v.voucher_number}" (Kamar ${v.room_number})?`)) return;
    try {
      await api.delete(`/hotel/minibar/vouchers/${v.id}`);
      notify(`Voucher ${v.voucher_number} berhasil dihapus!`);
      loadData();
    } catch (err: any) {
      notify(err.message || 'Gagal menghapus voucher', false);
    }
  };

  const filtered = vouchers.filter(v => {
    const q = search.trim().toLowerCase();
    const matchSearch =
      !q ||
      (v.room_number || '').toLowerCase().includes(q) ||
      (v.voucher_number || '').toLowerCase().includes(q);
    const matchType = !typeFilter || v.voucher_type === typeFilter;
    return matchSearch && matchType;
  });

  return (
    <div className="erp-page">
      {loading && <LoadingOverlay />}

      {/* Topbar */}
      <div className="erp-topbar">
        <div>
          <div className="erp-topbar-title" style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
            <ArrowLeftRight size={18} color="var(--brand)" />
            <span>Minibar Stock Movement Vouchers</span>
          </div>
          <div className="erp-topbar-sub">
            Hotel &middot; Minibar Management &middot; Surat jalan pengeluaran &amp; pengembalian stok minibar (Gudang Utama vs Kamar)
          </div>
        </div>
        <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
          <button className="erp-btn" onClick={loadData} title="Refresh Data">
            <RefreshCw size={14} />
            <span>Refresh</span>
          </button>
          <button className="erp-btn erp-btn-primary" onClick={openCreateDrawer}>
            <Plus size={14} />
            <span>Terbitkan Voucher Mutasi</span>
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
            <div style={{ display: 'flex', gap: 10, flex: 1, minWidth: 260 }}>
              <div style={{ position: 'relative', flex: 1 }}>
                <Search size={15} style={{ position: 'absolute', left: 12, top: 11, color: '#94a3b8' }} />
                <input
                  type="text"
                  className="erp-input"
                  style={{ paddingLeft: 34 }}
                  placeholder="Cari voucher, kamar..."
                  value={search}
                  onChange={e => setSearch(e.target.value)}
                />
              </div>
              <select
                className="erp-select"
                style={{ width: 170 }}
                value={typeFilter}
                onChange={e => setTypeFilter(e.target.value)}
              >
                <option value="">Semua Tipe</option>
                <option value="ISSUE">ISSUE (Ke Kamar)</option>
                <option value="RETURN">RETURN (Kembali ke Gudang)</option>
              </select>
            </div>
            <button className="erp-btn" onClick={loadData} title="Refresh">
              <RefreshCw size={14} />
              <span>Refresh</span>
            </button>
          </div>
        </div>

        {/* VOUCHERS TABLE */}
        <div className="erp-card">
          <div className="erp-table-responsive">
            <table className="erp-table">
              <thead>
                <tr>
                  <th>No. Voucher</th>
                  <th>Tipe Mutasi</th>
                  <th>Kamar Target</th>
                  <th>Asal Lokasi</th>
                  <th>Tujuan Lokasi</th>
                  <th>Tanggal</th>
                  <th>Dibuat Oleh</th>
                  <th style={{ textAlign: 'center' }}>Aksi</th>
                </tr>
              </thead>
              <tbody>
                {filtered.length === 0 ? (
                  <tr>
                    <td colSpan={8} style={{ textAlign: 'center', padding: '40px 0', color: 'var(--text-secondary, #64748b)' }}>
                      Belum ada data voucher mutasi minibar.
                    </td>
                  </tr>
                ) : (
                  filtered.map(v => (
                    <tr key={v.id}>
                      <td style={{ fontWeight: 700, color: 'var(--brand, #2563eb)' }}>
                        {v.voucher_number}
                      </td>
                      <td>
                        <span className={`chip ${v.voucher_type === 'ISSUE' ? 'chip-primary' : 'chip-warning'}`}>
                          {v.voucher_type === 'ISSUE' ? 'PENGELUARAN (ISSUE)' : 'PENGEMBALIAN (RETURN)'}
                        </span>
                      </td>
                      <td style={{ fontWeight: 800 }}>Kamar {v.room_number}</td>
                      <td>{v.source_location}</td>
                      <td>{v.destination_location}</td>
                      <td>{v.voucher_date}</td>
                      <td>{v.created_by_user || 'Staff'}</td>
                      <td style={{ textAlign: 'center' }}>
                        <div style={{ display: 'inline-flex', gap: 6, justifyContent: 'center' }}>
                          <button
                            type="button"
                            className="erp-btn-icon"
                            onClick={() => openViewDrawer(v)}
                            title="Lihat Detail Voucher"
                          >
                            <Eye size={13} />
                          </button>
                          <button
                            type="button"
                            className="erp-btn-icon erp-btn-icon-danger"
                            onClick={() => handleDeleteVoucher(v)}
                            title="Hapus / Void Voucher Mutasi"
                          >
                            <Trash2 size={13} />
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

      {/* 95% RIGHT SLIDER DRAWER FOR CREATE & VIEW */}
      {isDrawerOpen && (
        <div className="erp-drawer-overlay" onClick={() => setIsDrawerOpen(false)}>
          <div
            className="erp-drawer"
            style={{ width: '95vw', maxWidth: '1050px' }}
            onClick={e => e.stopPropagation()}
          >
            <div className="erp-drawer-header">
              <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
                <div style={{ padding: 8, borderRadius: 8, background: 'rgba(37,99,235,0.1)', color: '#2563eb' }}>
                  <Box size={20} />
                </div>
                <div>
                  <h2 style={{ fontSize: 16, fontWeight: 800, margin: 0 }}>
                    {drawerMode === 'create'
                      ? 'Terbitkan Voucher Mutasi Minibar Baru'
                      : `Detail Voucher #${selectedVoucher?.voucher_number}`}
                  </h2>
                  <p style={{ fontSize: 11, color: 'var(--text-secondary, #64748b)', margin: 0 }}>
                    Surat Jalan Resmi Mutasi Stok Barang Minibar
                  </p>
                </div>
              </div>
              <button className="erp-drawer-close" onClick={() => setIsDrawerOpen(false)} title="Tutup Slider">
                <X size={18} />
              </button>
            </div>

            <div className="erp-drawer-body" style={{ overflowY: 'auto', padding: 20 }}>
              {drawerMode === 'view' && selectedVoucher ? (
                /* VIEW VOUCHER */
                <div style={{ display: 'flex', flexDirection: 'column', gap: 16 }}>
                  <div className="erp-card" style={{ padding: 20 }}>
                    <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 12, fontSize: 13, marginBottom: 16 }}>
                      <div><strong>No. Dokumen:</strong> {selectedVoucher.voucher_number}</div>
                      <div><strong>Tipe Mutasi:</strong> {selectedVoucher.voucher_type}</div>
                      <div><strong>Kamar Target:</strong> Kamar {selectedVoucher.room_number}</div>
                      <div><strong>Tanggal:</strong> {selectedVoucher.voucher_date}</div>
                      <div><strong>Asal:</strong> {selectedVoucher.source_location}</div>
                      <div><strong>Tujuan:</strong> {selectedVoucher.destination_location}</div>
                    </div>

                    <h4 style={{ fontSize: 14, fontWeight: 700, marginBottom: 8 }}>Rincian Barang Mutasi</h4>
                    <table className="erp-table">
                      <thead>
                        <tr>
                          <th>Item Minibar</th>
                          <th>Kode Barang</th>
                          <th style={{ textAlign: 'center' }}>Jumlah / Qty</th>
                          <th>Satuan</th>
                        </tr>
                      </thead>
                      <tbody>
                        {selectedVoucherItems.map(it => (
                          <tr key={it.id}>
                            <td style={{ fontWeight: 700 }}>{it.item_name}</td>
                            <td>{it.item_code}</td>
                            <td style={{ textAlign: 'center', fontWeight: 800 }}>{it.quantity}</td>
                            <td>{it.unit}</td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                </div>
              ) : (
                /* CREATE VOUCHER FORM */
                <form onSubmit={handleSaveVoucher}>
                  <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 16, marginBottom: 16 }}>
                    <div className="erp-field">
                      <label className="erp-label">Jenis Mutasi *</label>
                      <select
                        className="erp-select"
                        value={formData.voucher_type}
                        onChange={e => {
                          const vt = e.target.value;
                          setFormData({
                            ...formData,
                            voucher_type: vt,
                            source_location: vt === 'ISSUE' ? 'Central Store' : 'Room Stock',
                            destination_location: vt === 'ISSUE' ? 'Room Stock' : 'Central Store'
                          });
                        }}
                      >
                        <option value="ISSUE">ISSUE (Pengeluaran dari Gudang ke Kamar)</option>
                        <option value="RETURN">RETURN (Pengembalian Sisa Kamar ke Gudang)</option>
                      </select>
                    </div>
                    <div className="erp-field">
                      <label className="erp-label">Nomor Kamar *</label>
                      <input
                        type="text"
                        className="erp-input"
                        placeholder="contoh: 101, 204"
                        value={formData.room_number}
                        onChange={e => setFormData({ ...formData, room_number: e.target.value })}
                        required
                      />
                    </div>
                    <div className="erp-field">
                      <label className="erp-label">Lokasi Asal</label>
                      <input
                        type="text"
                        className="erp-input"
                        value={formData.source_location}
                        onChange={e => setFormData({ ...formData, source_location: e.target.value })}
                      />
                    </div>
                    <div className="erp-field">
                      <label className="erp-label">Lokasi Tujuan</label>
                      <input
                        type="text"
                        className="erp-input"
                        value={formData.destination_location}
                        onChange={e => setFormData({ ...formData, destination_location: e.target.value })}
                      />
                    </div>
                  </div>

                  {/* LINE ITEMS */}
                  <div className="erp-card" style={{ padding: 16, marginBottom: 16 }}>
                    <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 12, flexWrap: 'wrap', gap: 8 }}>
                      <h3 style={{ fontSize: 14, fontWeight: 700, margin: 0 }}>Daftar Barang Mutasi</h3>
                      <div style={{ display: 'flex', gap: 8 }}>
                        <button
                          type="button"
                          className="erp-btn erp-btn-sm"
                          style={{ background: 'rgba(37,99,235,0.08)', color: '#2563eb', border: '1px solid rgba(37,99,235,0.2)' }}
                          onClick={() => loadDefaultParItems(formData.room_number)}
                          title="Muat otomatis seluruh item par standar kamar ini"
                        >
                          <Sparkles size={13} />
                          <span>Muat Par Standar Kamar</span>
                        </button>
                        <button
                          type="button"
                          className="erp-btn erp-btn-sm"
                          onClick={() =>
                            setVoucherItems([...voucherItems, { item_id: items[0]?.id || '', quantity: 1 }])
                          }
                        >
                          <Plus size={13} />
                          <span>Tambah Baris Barang</span>
                        </button>
                      </div>
                    </div>

                    <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
                      {voucherItems.map((vi, idx) => (
                        <div
                          key={idx}
                          style={{
                            display: 'grid',
                            gridTemplateColumns: '2fr 1fr 30px',
                            gap: 12,
                            alignItems: 'center',
                            background: '#f8fafc',
                            padding: 8,
                            borderRadius: 6
                          }}
                        >
                          <select
                            className="erp-select"
                            value={vi.item_id}
                            onChange={e => {
                              const updated = [...voucherItems];
                              updated[idx].item_id = e.target.value;
                              setVoucherItems(updated);
                            }}
                          >
                            {items.map(it => (
                              <option key={it.id} value={it.id}>
                                {it.item_name} ({it.item_code}) - {it.unit}
                              </option>
                            ))}
                          </select>
                          <input
                            type="number"
                            className="erp-input"
                            min={1}
                            placeholder="Jumlah"
                            value={vi.quantity}
                            onChange={e => {
                              const updated = [...voucherItems];
                              updated[idx].quantity = Number(e.target.value);
                              setVoucherItems(updated);
                            }}
                          />
                          <button
                            type="button"
                            style={{ background: 'none', border: 'none', color: '#ef4444', cursor: 'pointer' }}
                            onClick={() => setVoucherItems(voucherItems.filter((_, i) => i !== idx))}
                          >
                            <X size={16} />
                          </button>
                        </div>
                      ))}
                    </div>
                  </div>

                  <div className="erp-field" style={{ marginBottom: 20 }}>
                    <label className="erp-label">Catatan Tambahan</label>
                    <textarea
                      className="erp-input"
                      rows={2}
                      placeholder="Catatan alasan mutasi atau staf penerima..."
                      value={formData.notes}
                      onChange={e => setFormData({ ...formData, notes: e.target.value })}
                    />
                  </div>

                  <div style={{ display: 'flex', gap: 10 }}>
                    <button type="button" className="erp-btn" style={{ flex: 1 }} onClick={() => setIsDrawerOpen(false)}>
                      Batal
                    </button>
                    <button type="submit" className="erp-btn erp-btn-primary" style={{ flex: 1.5, justifyContent: 'center' }}>
                      <Check size={16} />
                      <span>Terbitkan Voucher</span>
                    </button>
                  </div>
                </form>
              )}
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

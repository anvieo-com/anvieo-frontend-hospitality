'use client';

import React, { useState, useEffect } from 'react';
import {
  AlertTriangle, Plus, Search, RefreshCw, CheckCircle, AlertCircle,
  X, Check, DollarSign, Trash2
} from 'lucide-react';
import { api } from '@/lib/api';
import LoadingOverlay from '@/components/LoadingOverlay';

interface MinibarItem {
  id: string;
  item_code: string;
  item_name: string;
  cost_price: number;
}

interface MinibarBreakage {
  id: string;
  breakage_number: string;
  log_date: string;
  room_number: string;
  item_id: string;
  item_code: string;
  item_name: string;
  quantity: number;
  cost_price: number;
  total_loss_cost: number;
  reason: string;
  notes?: string;
  logged_by_user?: string;
}

export default function MinibarBreakagesPage() {
  const [loading, setLoading] = useState(true);
  const [breakages, setBreakages] = useState<MinibarBreakage[]>([]);
  const [items, setItems] = useState<MinibarItem[]>([]);
  const [search, setSearch] = useState('');
  const [reasonFilter, setReasonFilter] = useState('');
  const [toast, setToast] = useState<{ ok: boolean; msg: string } | null>(null);

  // 95% Right Slider Drawer
  const [isDrawerOpen, setIsDrawerOpen] = useState(false);
  const [formData, setFormData] = useState({
    room_number: '101',
    item_id: '',
    quantity: 1,
    reason: 'expired',
    notes: '',
    logged_by_user: 'Staff Minibar'
  });

  const notify = (msg: string, ok = true) => {
    setToast({ ok, msg });
    setTimeout(() => setToast(null), 4000);
  };

  const loadData = async () => {
    setLoading(true);
    try {
      const [bRes, iRes] = await Promise.all([
        api.get('/hotel/minibar/breakages'),
        api.get('/hotel/minibar/items'),
      ]);
      setBreakages(bRes || []);
      setItems(iRes || []);
      if (iRes && iRes.length > 0 && !formData.item_id) {
        setFormData(prev => ({ ...prev, item_id: iRes[0].id }));
      }
    } catch (err: any) {
      notify(err.message || 'Gagal memuat log barang rusak/expired', false);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadData();
  }, []);

  const openCreateDrawer = () => {
    setFormData({
      room_number: '101',
      item_id: items[0]?.id || '',
      quantity: 1,
      reason: 'expired',
      notes: '',
      logged_by_user: 'Staff Minibar'
    });
    setIsDrawerOpen(true);
  };

  const handleSaveBreakage = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!formData.room_number || !formData.item_id) {
      notify('Nomor kamar dan barang wajib dipilih', false);
      return;
    }

    try {
      await api.post('/hotel/minibar/breakages', formData);
      notify('Log barang rusak / kadaluarsa berhasil dicatat!');
      setIsDrawerOpen(false);
      loadData();
    } catch (err: any) {
      notify(err.message || 'Gagal mencatat barang rusak', false);
    }
  };

  const handleDeleteBreakage = async (b: MinibarBreakage) => {
    if (!confirm(`Hapus catatan barang rusak "${b.breakage_number}" (${b.item_name} - Kamar ${b.room_number})?`)) return;
    try {
      await api.delete(`/hotel/minibar/breakages/${b.id}`);
      notify(`Catatan barang rusak ${b.breakage_number} berhasil dihapus!`);
      loadData();
    } catch (err: any) {
      notify(err.message || 'Gagal menghapus catatan', false);
    }
  };

  const totalLoss = breakages.reduce((acc, b) => acc + Number(b.total_loss_cost || 0), 0);

  const filtered = breakages.filter(b => {
    const q = search.trim().toLowerCase();
    const matchSearch =
      !q ||
      (b.room_number || '').toLowerCase().includes(q) ||
      (b.breakage_number || '').toLowerCase().includes(q) ||
      (b.item_name || '').toLowerCase().includes(q);
    const matchReason = !reasonFilter || b.reason === reasonFilter;
    return matchSearch && matchReason;
  });

  return (
    <div className="erp-page">
      {loading && <LoadingOverlay />}

      {/* Topbar */}
      <div className="erp-topbar">
        <div>
          <div className="erp-topbar-title" style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
            <AlertTriangle size={18} color="var(--brand)" />
            <span>Damaged &amp; Expired Goods Registry</span>
          </div>
          <div className="erp-topbar-sub">
            Hotel &middot; Minibar Management &middot; Pencatatan barang minibar pecah, rusak segel, kadaluarsa, &amp; kerugian hotel
          </div>
        </div>
        <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
          <button className="erp-btn" onClick={loadData} title="Refresh Data">
            <RefreshCw size={14} />
            <span>Refresh</span>
          </button>
          <button className="erp-btn erp-btn-primary" onClick={openCreateDrawer}>
            <Plus size={14} />
            <span>Catat Barang Rusak / Expired</span>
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

        {/* SUMMARY CARD */}
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(240px, 1fr))', gap: 14, marginBottom: 16 }}>
          <div className="erp-card" style={{ padding: 16, display: 'flex', alignItems: 'center', gap: 12 }}>
            <div style={{ padding: 10, borderRadius: 10, background: 'rgba(239,68,68,0.1)', color: '#ef4444' }}>
              <AlertTriangle size={22} />
            </div>
            <div>
              <div style={{ fontSize: 11, color: 'var(--text-secondary, #64748b)', fontWeight: 600 }}>TOTAL INSIDEN KERUSAKAN</div>
              <div style={{ fontSize: 20, fontWeight: 800 }}>{breakages.length} Insiden</div>
            </div>
          </div>
          <div className="erp-card" style={{ padding: 16, display: 'flex', alignItems: 'center', gap: 12 }}>
            <div style={{ padding: 10, borderRadius: 10, background: 'rgba(245,158,11,0.1)', color: '#f59e0b' }}>
              <DollarSign size={22} />
            </div>
            <div>
              <div style={{ fontSize: 11, color: 'var(--text-secondary, #64748b)', fontWeight: 600 }}>ESTIMASI NILAI KERUGIAN (HPP)</div>
              <div style={{ fontSize: 20, fontWeight: 800, color: '#ef4444' }}>
                Rp {totalLoss.toLocaleString('id-ID')}
              </div>
            </div>
          </div>
        </div>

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
                  placeholder="Cari kamar, nomor laporan, nama barang..."
                  value={search}
                  onChange={e => setSearch(e.target.value)}
                />
              </div>
              <select
                className="erp-select"
                style={{ width: 170 }}
                value={reasonFilter}
                onChange={e => setReasonFilter(e.target.value)}
              >
                <option value="">Semua Alasan</option>
                <option value="expired">Expired / Kadaluarsa</option>
                <option value="broken_bottle">Botol Pecah</option>
                <option value="broken_seal">Segel Rusak</option>
                <option value="damaged_packaging">Kemasan Cacat</option>
                <option value="accident">Ketumpahan / Insiden</option>
              </select>
            </div>
            <button className="erp-btn" onClick={loadData} title="Refresh">
              <RefreshCw size={14} />
              <span>Refresh</span>
            </button>
          </div>
        </div>

        {/* BREAKAGES TABLE */}
        <div className="erp-card">
          <div className="erp-table-responsive">
            <table className="erp-table">
              <thead>
                <tr>
                  <th>No. Laporan</th>
                  <th>Kamar</th>
                  <th>Nama Barang</th>
                  <th style={{ textAlign: 'center' }}>Jumlah</th>
                  <th style={{ textAlign: 'right' }}>HPP / Satuan</th>
                  <th style={{ textAlign: 'right' }}>Total Beban Kerugian</th>
                  <th>Alasan Rusak</th>
                  <th>Dicatat Oleh</th>
                  <th style={{ textAlign: 'center' }}>Aksi</th>
                </tr>
              </thead>
              <tbody>
                {filtered.length === 0 ? (
                  <tr>
                    <td colSpan={9} style={{ textAlign: 'center', padding: '40px 0', color: 'var(--text-secondary, #64748b)' }}>
                      Belum ada data barang rusak atau kadaluarsa.
                    </td>
                  </tr>
                ) : (
                  filtered.map(b => (
                    <tr key={b.id}>
                      <td style={{ fontWeight: 700, color: 'var(--brand, #2563eb)' }}>
                        {b.breakage_number}
                        <div style={{ fontSize: 10, color: '#94a3b8', fontWeight: 400 }}>{b.log_date}</div>
                      </td>
                      <td style={{ fontWeight: 800 }}>Kamar {b.room_number}</td>
                      <td>
                        <div style={{ fontWeight: 700 }}>{b.item_name}</div>
                        <div style={{ fontSize: 11, color: '#64748b' }}>{b.item_code}</div>
                      </td>
                      <td style={{ textAlign: 'center', fontWeight: 700 }}>{b.quantity}</td>
                      <td style={{ textAlign: 'right' }}>Rp {Number(b.cost_price).toLocaleString('id-ID')}</td>
                      <td style={{ textAlign: 'right', fontWeight: 800, color: '#ef4444' }}>
                        Rp {Number(b.total_loss_cost).toLocaleString('id-ID')}
                      </td>
                      <td>
                        <span className="chip chip-danger" style={{ textTransform: 'capitalize', fontSize: 10.5 }}>
                          {b.reason.replace('_', ' ')}
                        </span>
                      </td>
                      <td>{b.logged_by_user || 'Staff'}</td>
                      <td style={{ textAlign: 'center' }}>
                        <button
                          type="button"
                          className="erp-btn-icon erp-btn-icon-danger"
                          onClick={() => handleDeleteBreakage(b)}
                          title="Hapus Catatan Kerusakan"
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

      {/* 95% RIGHT SLIDER DRAWER FOR CREATE */}
      {isDrawerOpen && (
        <div className="erp-drawer-overlay" onClick={() => setIsDrawerOpen(false)}>
          <div
            className="erp-drawer"
            style={{ width: '95vw', maxWidth: '800px' }}
            onClick={e => e.stopPropagation()}
          >
            <div className="erp-drawer-header">
              <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
                <div style={{ padding: 8, borderRadius: 8, background: 'rgba(239,68,68,0.1)', color: '#ef4444' }}>
                  <AlertTriangle size={20} />
                </div>
                <div>
                  <h2 style={{ fontSize: 16, fontWeight: 800, margin: 0 }}>
                    Catat Barang Minibar Pecah / Rusak / Kadaluarsa
                  </h2>
                  <p style={{ fontSize: 11, color: 'var(--text-secondary, #64748b)', margin: 0 }}>
                    Biaya kerusakan dicatat sebagai beban operasional hotel (tidak ditagihkan ke tamu)
                  </p>
                </div>
              </div>
              <button className="erp-drawer-close" onClick={() => setIsDrawerOpen(false)} title="Tutup Slider">
                <X size={18} />
              </button>
            </div>

            <div className="erp-drawer-body" style={{ overflowY: 'auto', padding: 20 }}>
              <form onSubmit={handleSaveBreakage}>
                <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 16, marginBottom: 16 }}>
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
                    <label className="erp-label">Petugas Pencatat</label>
                    <input
                      type="text"
                      className="erp-input"
                      value={formData.logged_by_user}
                      onChange={e => setFormData({ ...formData, logged_by_user: e.target.value })}
                    />
                  </div>
                  <div className="erp-field" style={{ gridColumn: 'span 2' }}>
                    <label className="erp-label">Pilih Item Minibar *</label>
                    <select
                      className="erp-select"
                      value={formData.item_id}
                      onChange={e => setFormData({ ...formData, item_id: e.target.value })}
                      required
                    >
                      {items.map(it => (
                        <option key={it.id} value={it.id}>
                          {it.item_name} ({it.item_code}) - HPP Rp {Number(it.cost_price).toLocaleString('id-ID')}
                        </option>
                      ))}
                    </select>
                  </div>
                  <div className="erp-field">
                    <label className="erp-label">Jumlah / Qty Rusak *</label>
                    <input
                      type="number"
                      className="erp-input"
                      min={1}
                      value={formData.quantity}
                      onChange={e => setFormData({ ...formData, quantity: Number(e.target.value) })}
                      required
                    />
                  </div>
                  <div className="erp-field">
                    <label className="erp-label">Alasan Kerusakan / Kadaluarsa</label>
                    <select
                      className="erp-select"
                      value={formData.reason}
                      onChange={e => setFormData({ ...formData, reason: e.target.value })}
                    >
                      <option value="expired">Expired / Melewati Masa Kadaluarsa</option>
                      <option value="broken_bottle">Botol Pecah / Retak</option>
                      <option value="broken_seal">Segel Terbuka / Rusak</option>
                      <option value="damaged_packaging">Kemasan Penyok / Cacat Pabrik</option>
                      <option value="accident">Ketumpahan saat Pembersihan</option>
                    </select>
                  </div>
                </div>

                <div className="erp-field" style={{ marginBottom: 20 }}>
                  <label className="erp-label">Catatan Tambahan &amp; Keterangan Kejadian</label>
                  <textarea
                    className="erp-input"
                    rows={3}
                    placeholder="Jelaskan detail kondisi barang yang ditemukan..."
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
                    <span>Simpan Laporan Kerusakan</span>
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

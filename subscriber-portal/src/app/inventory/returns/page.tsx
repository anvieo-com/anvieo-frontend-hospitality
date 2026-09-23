'use client';

import React, { useState, useEffect, useCallback, useMemo } from 'react';
import { 
  RotateCcw, Search, Plus, CheckCircle, AlertCircle, X, 
  Eye, Check, Warehouse, Calendar, ArrowDownLeft, ArrowUpRight, Trash2, Tag 
} from 'lucide-react';
import { api } from '@/lib/api';
import LoadingOverlay from '@/components/LoadingOverlay';

const fmtRp = (n: number) => `Rp ${new Intl.NumberFormat('id-ID', { minimumFractionDigits: 0 }).format(n)}`;
const fmt = (n: number) => new Intl.NumberFormat('id-ID', { minimumFractionDigits: 0 }).format(n);

export default function ReturnsManagementPage() {
  const [returns, setReturns] = useState<any[]>([]);
  const [products, setProducts] = useState<any[]>([]);
  const [warehouses, setWarehouses] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState('');
  const [typeFilter, setTypeFilter] = useState('');
  const [statusFilter, setStatusFilter] = useState('');
  const [toast, setToast] = useState<{ msg: string; ok: boolean } | null>(null);

  // Modal State
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [isDetailOpen, setIsDetailOpen] = useState(false);
  const [selectedReturn, setSelectedReturn] = useState<any>(null);
  const [submitting, setSubmitting] = useState(false);

  // Form State
  const [formData, setFormData] = useState({
    return_number: '',
    return_type: 'Supplier_Return',
    warehouse_id: '',
    partner_name: '',
    return_date: new Date().toISOString().split('T')[0],
    reason: '',
    lines: [
      { product_id: '', quantity: 1, unit_price: 0, reason: '', condition: 'Defective' },
    ],
  });

  const notify = (msg: string, ok = true) => {
    setToast({ msg, ok });
    setTimeout(() => setToast(null), 3500);
  };

  const loadData = useCallback(async () => {
    setLoading(true);
    try {
      const [rRes, pRes, wRes] = await Promise.all([
        api.get('/inventory/returns'),
        api.get('/inventory/products'),
        api.get('/inventory/warehouses'),
      ]);
      setReturns(Array.isArray(rRes) ? rRes : rRes?.data || []);
      setProducts(Array.isArray(pRes) ? pRes : pRes?.data || []);
      setWarehouses(Array.isArray(wRes) ? wRes : wRes?.data || []);
    } catch (e: any) {
      notify(e?.message || 'Gagal memuat Retur Manajemen', false);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadData();
  }, [loadData]);

  const filteredReturns = useMemo(() => {
    return returns.filter((r) => {
      const matchSearch =
        search === '' ||
        r.return_number?.toLowerCase().includes(search.toLowerCase()) ||
        r.partner_name?.toLowerCase().includes(search.toLowerCase()) ||
        r.reason?.toLowerCase().includes(search.toLowerCase());
      const matchType = !typeFilter || r.return_type === typeFilter;
      const matchStatus = !statusFilter || r.status === statusFilter;
      return matchSearch && matchType && matchStatus;
    });
  }, [returns, search, typeFilter, statusFilter]);

  const handleOpenAdd = () => {
    setFormData({
      return_number: `RET-${new Date().toISOString().slice(2, 7).replace('-', '')}-${Date.now().toString().slice(-4)}`,
      return_type: 'Supplier_Return',
      warehouse_id: warehouses[0]?.id || '',
      partner_name: '',
      return_date: new Date().toISOString().split('T')[0],
      reason: 'Barang rusak / cacat pabrik',
      lines: [
        { product_id: products[0]?.id || '', quantity: 1, unit_price: products[0]?.buy_price || 0, reason: 'Cacat produksi', condition: 'Defective' },
      ],
    });
    setIsModalOpen(true);
  };

  const handleAddLine = () => {
    setFormData((prev) => ({
      ...prev,
      lines: [
        ...prev.lines,
        { product_id: products[0]?.id || '', quantity: 1, unit_price: products[0]?.buy_price || 0, reason: '', condition: 'Defective' },
      ],
    }));
  };

  const handleRemoveLine = (index: number) => {
    setFormData((prev) => ({
      ...prev,
      lines: prev.lines.filter((_, i) => i !== index),
    }));
  };

  const handleLineChange = (index: number, field: string, val: any) => {
    const newLines = [...formData.lines];
    newLines[index] = { ...newLines[index], [field]: val };
    if (field === 'product_id') {
      const prod = products.find((p) => p.id === val);
      if (prod) {
        newLines[index].unit_price = formData.return_type === 'Supplier_Return' ? (prod.buy_price || 0) : (prod.sell_price || 0);
      }
    }
    setFormData({ ...formData, lines: newLines });
  };

  const handleSaveReturn = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!formData.warehouse_id || !formData.partner_name.trim()) {
      notify('Gudang dan Nama Pihak (Supplier/Pelanggan) wajib diisi', false);
      return;
    }

    if (formData.lines.length === 0 || !formData.lines.some((l) => l.product_id && l.quantity > 0)) {
      notify('Minimal satu produk harus dipilih dengan jumlah retur > 0', false);
      return;
    }

    setSubmitting(true);
    try {
      await api.post('/inventory/returns', formData);
      notify('Pengajuan Retur berhasil dibuat!');
      setIsModalOpen(false);
      loadData();
    } catch (err: any) {
      notify(err?.message || 'Gagal membuat retur', false);
    } finally {
      setSubmitting(false);
    }
  };

  const handleCompleteReturn = async (retId: string) => {
    if (!confirm('Selesaikan & sesuaikan stok untuk retur ini? (Retur Beli akan mengurangi stok gudang, Retur Jual akan menambah stok kembali ke gudang).')) return;
    try {
      await api.post(`/inventory/returns/${retId}/complete`, {});
      notify('Retur berhasil diproses & stok gudang telah disesuaikan!');
      loadData();
    } catch (err: any) {
      notify(err?.message || 'Gagal menyelesaikan retur', false);
    }
  };

  return (
    <div className="erp-page">
      <LoadingOverlay loading={loading} text="Memuat Manajemen Retur..." />

      {toast && (
        <div
          className={`erp-toast ${toast.ok ? 'success' : 'error'}`}
          style={{ position: 'fixed', top: 20, right: 20, zIndex: 9999 }}
        >
          {toast.ok ? <CheckCircle size={15} /> : <AlertCircle size={15} />} {toast.msg}
        </div>
      )}

      <div className="erp-topbar">
        <div>
          <div className="erp-topbar-title">Manajemen Retur (Barang Masuk / Keluar)</div>
          <div className="erp-topbar-sub">Kelola Retur Beli ke Supplier (kurang stok) dan Retur Jual dari Pelanggan (tambah stok kembali)</div>
        </div>
        <div>
          <button className="erp-btn primary" onClick={handleOpenAdd}>
            <Plus size={14} /> Buat Retur Baru
          </button>
        </div>
      </div>

      <div className="erp-scroll">
        <div className="erp-card" style={{ padding: '14px 16px', marginBottom: 16, display: 'flex', gap: 12, alignItems: 'center', flexWrap: 'wrap' }}>
          <div style={{ position: 'relative', flex: 1, minWidth: 260 }}>
            <Search size={15} style={{ position: 'absolute', left: 10, top: '50%', transform: 'translateY(-50%)', color: '#94a3b8' }} />
            <input
              type="text"
              placeholder="Cari nomor retur, pelanggan, supplier..."
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              className="erp-input"
              style={{ paddingLeft: 34, width: '100%' }}
            />
          </div>

          <select
            className="erp-input"
            value={typeFilter}
            onChange={(e) => setTypeFilter(e.target.value)}
            style={{ width: 180 }}
          >
            <option value="">Semua Jenis Retur</option>
            <option value="Supplier_Return">Retur ke Supplier (Beli)</option>
            <option value="Customer_Return">Retur dari Pelanggan (Jual)</option>
          </select>

          <select
            className="erp-input"
            value={statusFilter}
            onChange={(e) => setStatusFilter(e.target.value)}
            style={{ width: 160 }}
          >
            <option value="">Semua Status</option>
            <option value="Draft">Draft</option>
            <option value="Approved">Approved</option>
            <option value="Completed">Completed</option>
          </select>

          <div style={{ fontSize: 12, color: 'var(--text-faint)', marginLeft: 'auto' }}>
            Total: <strong>{returns.length}</strong> Dokumen Retur
          </div>
        </div>

        <div className="erp-card" style={{ overflow: 'hidden' }}>
          <table className="erp-table">
            <thead>
              <tr>
                <th style={{ width: 140 }}>Nomor Retur</th>
                <th>Jenis Retur</th>
                <th>Tanggal Retur</th>
                <th>Gudang Terkait</th>
                <th>Pihak Terkait (Supplier/Pelanggan)</th>
                <th style={{ textAlign: 'right' }}>Total Nilai</th>
                <th style={{ textAlign: 'center', width: 110 }}>Status</th>
                <th style={{ textAlign: 'center', width: 120 }}>Aksi</th>
              </tr>
            </thead>
            <tbody>
              {filteredReturns.length === 0 ? (
                <tr>
                  <td colSpan={8} style={{ textAlign: 'center', padding: '40px 0', color: '#94a3b8' }}>
                    <RotateCcw size={36} style={{ margin: '0 auto 8px', opacity: 0.5 }} />
                    <div>Belum ada data retur barang</div>
                  </td>
                </tr>
              ) : (
                filteredReturns.map((r) => {
                  const isSupp = r.return_type === 'Supplier_Return';
                  return (
                    <tr key={r.id}>
                      <td style={{ fontWeight: 700, fontFamily: 'monospace', color: '#7c3aed' }}>
                        {r.return_number}
                      </td>
                      <td>
                        <span style={{
                          display: 'inline-flex',
                          alignItems: 'center',
                          gap: 4,
                          padding: '2px 8px',
                          borderRadius: 10,
                          fontSize: 10,
                          fontWeight: 700,
                          background: isSupp ? '#fee2e2' : '#dbeafe',
                          color: isSupp ? '#b91c1c' : '#1d4ed8',
                        }}>
                          {isSupp ? <ArrowUpRight size={11} /> : <ArrowDownLeft size={11} />}
                          {isSupp ? 'Retur Supplier' : 'Retur Pelanggan'}
                        </span>
                      </td>
                      <td>{r.return_date ? new Date(r.return_date).toLocaleDateString('id-ID') : '-'}</td>
                      <td>
                        <div style={{ display: 'flex', alignItems: 'center', gap: 4, fontSize: 12 }}>
                          <Warehouse size={12} color="#64748b" />
                          {r.warehouse_name || '-'}
                        </div>
                      </td>
                      <td style={{ fontWeight: 600 }}>{r.partner_name || '-'}</td>
                      <td style={{ textAlign: 'right', fontFamily: 'monospace', fontWeight: 700 }}>
                        {fmtRp(r.total_amount || 0)}
                      </td>
                      <td style={{ textAlign: 'center' }}>
                        <span style={{
                          padding: '2px 8px',
                          borderRadius: 10,
                          fontSize: 10,
                          fontWeight: 700,
                          background: r.status === 'Completed' ? '#dcfce7' : '#fef3c7',
                          color: r.status === 'Completed' ? '#15803d' : '#b45309',
                        }}>
                          {r.status === 'Completed' ? 'Selesai' : r.status || 'Draft'}
                        </span>
                      </td>
                      <td style={{ textAlign: 'center' }}>
                        <div style={{ display: 'flex', gap: 4, justifyContent: 'center' }}>
                          <button
                            className="erp-btn icon-only"
                            style={{ padding: 5 }}
                            title="Lihat Detail Item"
                            onClick={() => { setSelectedReturn(r); setIsDetailOpen(true); }}
                          >
                            <Eye size={13} />
                          </button>
                          {r.status !== 'Completed' && (
                            <button
                              className="erp-btn icon-only"
                              style={{ padding: 5, color: '#16a34a' }}
                              title="Selesaikan & Sesuaikan Stok"
                              onClick={() => handleCompleteReturn(r.id)}
                            >
                              <Check size={13} />
                            </button>
                          )}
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

      {/* MODAL CREATE RETURN */}
      {isModalOpen && (
        <div className="erp-modal-overlay">
          <div className="erp-modal" style={{ maxWidth: 750, width: '90%' }}>
            <div className="erp-modal-header" style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
              <div style={{ fontWeight: 700, fontSize: 16 }}>Form Pengajuan Retur Barang</div>
              <button className="erp-btn icon-only" onClick={() => setIsModalOpen(false)}>
                <X size={16} />
              </button>
            </div>

            <form onSubmit={handleSaveReturn}>
              <div className="erp-modal-body" style={{ maxHeight: '75vh', overflowY: 'auto', padding: 20 }}>
                <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 14, marginBottom: 14 }}>
                  <div>
                    <label className="erp-label">Jenis Retur *</label>
                    <select
                      className="erp-input"
                      value={formData.return_type}
                      onChange={(e) => setFormData({ ...formData, return_type: e.target.value })}
                    >
                      <option value="Supplier_Return">Retur ke Supplier (Mengurangi Stok Gudang)</option>
                      <option value="Customer_Return">Retur dari Pelanggan (Menambah Stok Gudang)</option>
                    </select>
                  </div>

                  <div>
                    <label className="erp-label">Nomor Dokumen Retur *</label>
                    <input
                      type="text"
                      className="erp-input"
                      value={formData.return_number}
                      onChange={(e) => setFormData({ ...formData, return_number: e.target.value })}
                      required
                    />
                  </div>
                </div>

                <div style={{ display: 'grid', gridTemplateColumns: '1fr 1.2fr 1fr', gap: 14, marginBottom: 14 }}>
                  <div>
                    <label className="erp-label">Gudang Terkait *</label>
                    <select
                      className="erp-input"
                      value={formData.warehouse_id}
                      onChange={(e) => setFormData({ ...formData, warehouse_id: e.target.value })}
                      required
                    >
                      <option value="">-- Pilih Gudang --</option>
                      {warehouses.map((w) => (
                        <option key={w.id} value={w.id}>{w.name} ({w.code})</option>
                      ))}
                    </select>
                  </div>

                  <div>
                    <label className="erp-label">
                      {formData.return_type === 'Supplier_Return' ? 'Nama Supplier Vendor *' : 'Nama Pelanggan / Customer *'}
                    </label>
                    <input
                      type="text"
                      className="erp-input"
                      value={formData.partner_name}
                      onChange={(e) => setFormData({ ...formData, partner_name: e.target.value })}
                      required
                      placeholder="Nama PT atau Pelanggan"
                    />
                  </div>

                  <div>
                    <label className="erp-label">Tanggal Retur</label>
                    <input
                      type="date"
                      className="erp-input"
                      value={formData.return_date}
                      onChange={(e) => setFormData({ ...formData, return_date: e.target.value })}
                    />
                  </div>
                </div>

                <div style={{ marginBottom: 14 }}>
                  <label className="erp-label">Alasan Utama Retur</label>
                  <input
                    type="text"
                    className="erp-input"
                    value={formData.reason}
                    onChange={(e) => setFormData({ ...formData, reason: e.target.value })}
                    placeholder="Barang cacat, salah kirim spesifikasi, klaim garansi..."
                  />
                </div>

                {/* LINE ITEMS */}
                <div style={{ marginTop: 20 }}>
                  <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 8 }}>
                    <label className="erp-label" style={{ fontWeight: 700 }}>Barang yang Diretur</label>
                    <button type="button" className="erp-btn secondary" style={{ fontSize: 11, padding: '3px 8px' }} onClick={handleAddLine}>
                      <Plus size={12} /> Tambah Item
                    </button>
                  </div>

                  <table className="erp-table" style={{ fontSize: 12 }}>
                    <thead>
                      <tr>
                        <th>Pilih Produk</th>
                        <th style={{ width: 90 }}>Jumlah</th>
                        <th style={{ width: 130 }}>Harga Satuan</th>
                        <th style={{ width: 140 }}>Kondisi Fisik</th>
                        <th style={{ width: 40 }}></th>
                      </tr>
                    </thead>
                    <tbody>
                      {formData.lines.map((line, idx) => (
                        <tr key={idx}>
                          <td>
                            <select
                              className="erp-input"
                              value={line.product_id}
                              onChange={(e) => handleLineChange(idx, 'product_id', e.target.value)}
                              required
                            >
                              <option value="">-- Pilih Produk --</option>
                              {products.map((p) => (
                                <option key={p.id} value={p.id}>{p.code} - {p.name}</option>
                              ))}
                            </select>
                          </td>
                          <td>
                            <input
                              type="number"
                              className="erp-input"
                              value={line.quantity}
                              onChange={(e) => handleLineChange(idx, 'quantity', Number(e.target.value))}
                              min="1"
                              required
                            />
                          </td>
                          <td>
                            <input
                              type="number"
                              className="erp-input"
                              value={line.unit_price}
                              onChange={(e) => handleLineChange(idx, 'unit_price', Number(e.target.value))}
                              min="0"
                            />
                          </td>
                          <td>
                            <select
                              className="erp-input"
                              value={line.condition}
                              onChange={(e) => handleLineChange(idx, 'condition', e.target.value)}
                            >
                              <option value="Good">Good (Bisa Dijual Lagi)</option>
                              <option value="Defective">Defective (Rusak / Cacat)</option>
                              <option value="Expired">Expired (Kedaluwarsa)</option>
                            </select>
                          </td>
                          <td style={{ textAlign: 'center' }}>
                            {formData.lines.length > 1 && (
                              <button
                                type="button"
                                className="erp-btn icon-only danger"
                                style={{ padding: 4 }}
                                onClick={() => handleRemoveLine(idx)}
                              >
                                <Trash2 size={12} />
                              </button>
                            )}
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </div>

              <div className="erp-modal-footer" style={{ display: 'flex', justifyContent: 'flex-end', gap: 8, padding: '12px 20px' }}>
                <button type="button" className="erp-btn secondary" onClick={() => setIsModalOpen(false)}>
                  Batal
                </button>
                <button type="submit" className="erp-btn primary" disabled={submitting}>
                  {submitting ? 'Menyimpan...' : 'Simpan Pengajuan Retur'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* DETAIL MODAL */}
      {isDetailOpen && selectedReturn && (
        <div className="erp-modal-overlay">
          <div className="erp-modal" style={{ maxWidth: 650, width: '90%' }}>
            <div className="erp-modal-header" style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
              <div style={{ fontWeight: 700, fontSize: 16 }}>
                Detail Retur: {selectedReturn.return_number}
              </div>
              <button className="erp-btn icon-only" onClick={() => setIsDetailOpen(false)}>
                <X size={16} />
              </button>
            </div>
            <div className="erp-modal-body" style={{ padding: 20 }}>
              <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 10, marginBottom: 16, fontSize: 12 }}>
                <div><strong>Tipe:</strong> {selectedReturn.return_type === 'Supplier_Return' ? 'Retur ke Supplier' : 'Retur dari Pelanggan'}</div>
                <div><strong>Gudang:</strong> {selectedReturn.warehouse_name || '-'}</div>
                <div><strong>Pihak Terkait:</strong> {selectedReturn.partner_name || '-'}</div>
                <div><strong>Tanggal:</strong> {selectedReturn.return_date ? new Date(selectedReturn.return_date).toLocaleDateString('id-ID') : '-'}</div>
                <div><strong>Alasan:</strong> {selectedReturn.reason || '-'}</div>
                <div><strong>Status:</strong> {selectedReturn.status}</div>
              </div>

              <div style={{ fontWeight: 700, fontSize: 13, marginBottom: 8 }}>Item yang Diretur</div>
              <table className="erp-table" style={{ fontSize: 12 }}>
                <thead>
                  <tr>
                    <th>Produk</th>
                    <th style={{ textAlign: 'right' }}>Jumlah</th>
                    <th style={{ textAlign: 'right' }}>Harga Satuan</th>
                    <th>Kondisi</th>
                    <th style={{ textAlign: 'right' }}>Subtotal</th>
                  </tr>
                </thead>
                <tbody>
                  {(selectedReturn.lines || []).map((l: any, i: number) => (
                    <tr key={i}>
                      <td>
                        <div style={{ fontWeight: 600 }}>{l.product_name}</div>
                        <div style={{ fontSize: 10, color: '#64748b', fontFamily: 'monospace' }}>{l.product_code}</div>
                      </td>
                      <td style={{ textAlign: 'right', fontWeight: 700 }}>{fmt(l.quantity)}</td>
                      <td style={{ textAlign: 'right', fontFamily: 'monospace' }}>{fmtRp(l.unit_price || 0)}</td>
                      <td><span style={{ fontSize: 10, padding: '2px 6px', borderRadius: 4, background: '#f1f5f9' }}>{l.condition || '-'}</span></td>
                      <td style={{ textAlign: 'right', fontFamily: 'monospace', fontWeight: 600 }}>{fmtRp(l.subtotal || 0)}</td>
                    </tr>
                  ))}
                </tbody>
              </table>

              <div style={{ textAlign: 'right', marginTop: 14, fontSize: 15, fontWeight: 700 }}>
                Total: <span style={{ color: '#0f766e', fontFamily: 'monospace' }}>{fmtRp(selectedReturn.total_amount || 0)}</span>
              </div>
            </div>
            <div className="erp-modal-footer" style={{ display: 'flex', justifyContent: 'flex-end', padding: '12px 20px' }}>
              <button className="erp-btn secondary" onClick={() => setIsDetailOpen(false)}>Tutup</button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

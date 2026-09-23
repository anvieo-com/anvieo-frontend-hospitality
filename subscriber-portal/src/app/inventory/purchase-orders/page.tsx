'use client';

import React, { useState, useEffect, useCallback, useMemo } from 'react';
import { 
  FileText, Search, Plus, CheckCircle, AlertCircle, X, 
  Trash2, Eye, Check, Ban, Truck, Warehouse, Calendar, ArrowRight, DollarSign 
} from 'lucide-react';
import { api } from '@/lib/api';
import LoadingOverlay from '@/components/LoadingOverlay';

const fmtRp = (n: number) => `Rp ${new Intl.NumberFormat('id-ID', { minimumFractionDigits: 0 }).format(n)}`;
const fmt = (n: number) => new Intl.NumberFormat('id-ID', { minimumFractionDigits: 0 }).format(n);

export default function PurchaseOrdersPage() {
  const [orders, setOrders] = useState<any[]>([]);
  const [products, setProducts] = useState<any[]>([]);
  const [warehouses, setWarehouses] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState('');
  const [toast, setToast] = useState<{ msg: string; ok: boolean } | null>(null);

  // Modal State
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [isDetailOpen, setIsDetailOpen] = useState(false);
  const [selectedOrder, setSelectedOrder] = useState<any>(null);
  const [submitting, setSubmitting] = useState(false);

  // New PO Form
  const [formData, setFormData] = useState({
    po_number: '',
    supplier_name: '',
    warehouse_id: '',
    order_date: new Date().toISOString().split('T')[0],
    expected_delivery_date: '',
    notes: '',
    lines: [
      { product_id: '', quantity: 1, unit_price: 0, notes: '' },
    ],
  });

  const notify = (msg: string, ok = true) => {
    setToast({ msg, ok });
    setTimeout(() => setToast(null), 3500);
  };

  const loadData = useCallback(async () => {
    setLoading(true);
    try {
      const [oRes, pRes, wRes] = await Promise.all([
        api.get('/inventory/purchase-orders'),
        api.get('/inventory/products'),
        api.get('/inventory/warehouses'),
      ]);
      setOrders(Array.isArray(oRes) ? oRes : oRes?.data || []);
      setProducts(Array.isArray(pRes) ? pRes : pRes?.data || []);
      setWarehouses(Array.isArray(wRes) ? wRes : wRes?.data || []);
    } catch (e: any) {
      notify(e?.message || 'Gagal memuat Purchase Order', false);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadData();
  }, [loadData]);

  const filteredOrders = useMemo(() => {
    return orders.filter((o) => {
      const matchSearch =
        search === '' ||
        o.po_number?.toLowerCase().includes(search.toLowerCase()) ||
        o.supplier_name?.toLowerCase().includes(search.toLowerCase());
      const matchStatus = !statusFilter || o.status === statusFilter;
      return matchSearch && matchStatus;
    });
  }, [orders, search, statusFilter]);

  const handleOpenAdd = () => {
    setFormData({
      po_number: `PO-${new Date().toISOString().slice(2, 7).replace('-', '')}-${Date.now().toString().slice(-4)}`,
      supplier_name: '',
      warehouse_id: warehouses[0]?.id || '',
      order_date: new Date().toISOString().split('T')[0],
      expected_delivery_date: new Date(Date.now() + 7 * 86400000).toISOString().split('T')[0],
      notes: '',
      lines: [
        { product_id: products[0]?.id || '', quantity: 10, unit_price: products[0]?.buy_price || 0, notes: '' },
      ],
    });
    setIsModalOpen(true);
  };

  const handleAddLine = () => {
    setFormData((prev) => ({
      ...prev,
      lines: [
        ...prev.lines,
        { product_id: products[0]?.id || '', quantity: 1, unit_price: products[0]?.buy_price || 0, notes: '' },
      ],
    }));
  };

  const handleRemoveLine = (index: number) => {
    setFormData((prev) => ({
      ...prev,
      lines: prev.lines.filter((_, i) => i !== index),
    }));
  };

  const handleLineProductChange = (index: number, productId: string) => {
    const prod = products.find((p) => p.id === productId);
    const newLines = [...formData.lines];
    newLines[index].product_id = productId;
    if (prod) {
      newLines[index].unit_price = prod.buy_price || 0;
    }
    setFormData({ ...formData, lines: newLines });
  };

  const handleLineQtyPriceChange = (index: number, field: 'quantity' | 'unit_price', val: number) => {
    const newLines = [...formData.lines];
    newLines[index][field] = val;
    setFormData({ ...formData, lines: newLines });
  };

  const totalCalculated = useMemo(() => {
    return formData.lines.reduce((acc, l) => acc + (l.quantity || 0) * (l.unit_price || 0), 0);
  }, [formData.lines]);

  const handleSavePO = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!formData.supplier_name.trim() || !formData.warehouse_id) {
      notify('Nama Supplier dan Gudang Tujuan wajib diisi', false);
      return;
    }

    if (formData.lines.length === 0 || !formData.lines.some((l) => l.product_id && l.quantity > 0)) {
      notify('Minimal satu item barang harus dipilih dengan jumlah > 0', false);
      return;
    }

    setSubmitting(true);
    try {
      await api.post('/inventory/purchase-orders', formData);
      notify('Purchase Order berhasil dibuat!');
      setIsModalOpen(false);
      loadData();
    } catch (err: any) {
      notify(err?.message || 'Gagal membuat PO', false);
    } finally {
      setSubmitting(false);
    }
  };

  const handleConfirmPO = async (poId: string) => {
    if (!confirm('Konfirmasi Purchase Order ini? Status akan berubah menjadi Confirmed.')) return;
    try {
      await api.post(`/inventory/purchase-orders/${poId}/confirm`, {});
      notify('PO berhasil dikonfirmasi!');
      loadData();
    } catch (err: any) {
      notify(err?.message || 'Gagal konfirmasi PO', false);
    }
  };

  const handleCancelPO = async (poId: string) => {
    if (!confirm('Batalkan Purchase Order ini?')) return;
    try {
      await api.post(`/inventory/purchase-orders/${poId}/cancel`, {});
      notify('PO berhasil dibatalkan!');
      loadData();
    } catch (err: any) {
      notify(err?.message || 'Gagal membatalkan PO', false);
    }
  };

  const getStatusBadge = (status: string) => {
    switch (status) {
      case 'Draft':
        return <span style={{ padding: '2px 8px', borderRadius: 10, fontSize: 10, fontWeight: 700, background: '#f1f5f9', color: '#64748b' }}>Draft</span>;
      case 'Confirmed':
        return <span style={{ padding: '2px 8px', borderRadius: 10, fontSize: 10, fontWeight: 700, background: '#dbeafe', color: '#1d4ed8' }}>Confirmed</span>;
      case 'Received':
        return <span style={{ padding: '2px 8px', borderRadius: 10, fontSize: 10, fontWeight: 700, background: '#dcfce7', color: '#15803d' }}>Received</span>;
      case 'Cancelled':
        return <span style={{ padding: '2px 8px', borderRadius: 10, fontSize: 10, fontWeight: 700, background: '#fee2e2', color: '#b91c1c' }}>Cancelled</span>;
      default:
        return <span>{status}</span>;
    }
  };

  return (
    <div className="erp-page">
      <LoadingOverlay loading={loading} text="Memuat Purchase Orders..." />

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
          <div className="erp-topbar-title">Purchase Order (Pengadaan Barang)</div>
          <div className="erp-topbar-sub">Kelola pesanan pembelian barang ke supplier vendor sebelum penerimaan (GR)</div>
        </div>
        <div>
          <button className="erp-btn primary" onClick={handleOpenAdd}>
            <Plus size={14} /> Buat PO Baru
          </button>
        </div>
      </div>

      <div className="erp-scroll">
        <div className="erp-card" style={{ padding: '14px 16px', marginBottom: 16, display: 'flex', gap: 12, alignItems: 'center' }}>
          <div style={{ position: 'relative', flex: 1, maxWidth: 360 }}>
            <Search size={15} style={{ position: 'absolute', left: 10, top: '50%', transform: 'translateY(-50%)', color: '#94a3b8' }} />
            <input
              type="text"
              placeholder="Cari nomor PO atau nama supplier..."
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              className="erp-input"
              style={{ paddingLeft: 34, width: '100%' }}
            />
          </div>

          <select
            className="erp-input"
            value={statusFilter}
            onChange={(e) => setStatusFilter(e.target.value)}
            style={{ width: 160 }}
          >
            <option value="">Semua Status</option>
            <option value="Draft">Draft</option>
            <option value="Confirmed">Confirmed</option>
            <option value="Received">Received</option>
            <option value="Cancelled">Cancelled</option>
          </select>

          <div style={{ fontSize: 12, color: 'var(--text-faint)', marginLeft: 'auto' }}>
            Total: <strong>{orders.length}</strong> Purchase Order
          </div>
        </div>

        <div className="erp-card" style={{ overflow: 'hidden' }}>
          <table className="erp-table">
            <thead>
              <tr>
                <th style={{ width: 140 }}>Nomor PO</th>
                <th>Tanggal Order</th>
                <th>Nama Supplier / Vendor</th>
                <th>Gudang Tujuan</th>
                <th>Est. Pengiriman</th>
                <th style={{ textAlign: 'right' }}>Total Tagihan</th>
                <th style={{ textAlign: 'center', width: 110 }}>Status</th>
                <th style={{ textAlign: 'center', width: 140 }}>Aksi</th>
              </tr>
            </thead>
            <tbody>
              {filteredOrders.length === 0 ? (
                <tr>
                  <td colSpan={8} style={{ textAlign: 'center', padding: '40px 0', color: '#94a3b8' }}>
                    <FileText size={36} style={{ margin: '0 auto 8px', opacity: 0.5 }} />
                    <div>Belum ada dokumen Purchase Order</div>
                  </td>
                </tr>
              ) : (
                filteredOrders.map((o) => (
                  <tr key={o.id}>
                    <td style={{ fontWeight: 700, fontFamily: 'monospace', color: '#2563eb' }}>
                      {o.po_number}
                    </td>
                    <td>{o.order_date ? new Date(o.order_date).toLocaleDateString('id-ID') : '-'}</td>
                    <td style={{ fontWeight: 600, color: '#1e293b' }}>{o.supplier_name}</td>
                    <td>
                      <div style={{ display: 'flex', alignItems: 'center', gap: 4, fontSize: 12 }}>
                        <Warehouse size={12} color="#64748b" />
                        {o.warehouse_name || '-'}
                      </div>
                    </td>
                    <td style={{ fontSize: 12, color: '#64748b' }}>
                      {o.expected_delivery_date ? new Date(o.expected_delivery_date).toLocaleDateString('id-ID') : '-'}
                    </td>
                    <td style={{ textAlign: 'right', fontFamily: 'monospace', fontWeight: 700, color: '#0f766e' }}>
                      {fmtRp(o.total_amount || 0)}
                    </td>
                    <td style={{ textAlign: 'center' }}>{getStatusBadge(o.status)}</td>
                    <td style={{ textAlign: 'center' }}>
                      <div style={{ display: 'flex', gap: 4, justifyContent: 'center' }}>
                        <button
                          className="erp-btn icon-only"
                          style={{ padding: 5 }}
                          title="Lihat Detail Item"
                          onClick={() => { setSelectedOrder(o); setIsDetailOpen(true); }}
                        >
                          <Eye size={13} />
                        </button>
                        {o.status === 'Draft' && (
                          <>
                            <button
                              className="erp-btn icon-only"
                              style={{ padding: 5, color: '#16a34a' }}
                              title="Konfirmasi PO"
                              onClick={() => handleConfirmPO(o.id)}
                            >
                              <Check size={13} />
                            </button>
                            <button
                              className="erp-btn icon-only danger"
                              style={{ padding: 5 }}
                              title="Batalkan PO"
                              onClick={() => handleCancelPO(o.id)}
                            >
                              <Ban size={13} />
                            </button>
                          </>
                        )}
                      </div>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </div>

      {/* MODAL CREATE PO */}
      {isModalOpen && (
        <div className="erp-modal-overlay">
          <div className="erp-modal" style={{ maxWidth: 750, width: '90%' }}>
            <div className="erp-modal-header" style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
              <div style={{ fontWeight: 700, fontSize: 16 }}>Buat Purchase Order Baru</div>
              <button className="erp-btn icon-only" onClick={() => setIsModalOpen(false)}>
                <X size={16} />
              </button>
            </div>

            <form onSubmit={handleSavePO}>
              <div className="erp-modal-body" style={{ maxHeight: '75vh', overflowY: 'auto', padding: 20 }}>
                <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 14, marginBottom: 14 }}>
                  <div>
                    <label className="erp-label">Nomor PO *</label>
                    <input
                      type="text"
                      className="erp-input"
                      value={formData.po_number}
                      onChange={(e) => setFormData({ ...formData, po_number: e.target.value })}
                      required
                    />
                  </div>

                  <div>
                    <label className="erp-label">Gudang Tujuan Penerimaan *</label>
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
                </div>

                <div style={{ display: 'grid', gridTemplateColumns: '1.2fr 1fr 1fr', gap: 14, marginBottom: 14 }}>
                  <div>
                    <label className="erp-label">Nama Supplier / Vendor *</label>
                    <input
                      type="text"
                      className="erp-input"
                      value={formData.supplier_name}
                      onChange={(e) => setFormData({ ...formData, supplier_name: e.target.value })}
                      required
                      placeholder="PT Supplier Jaya Abadi"
                    />
                  </div>

                  <div>
                    <label className="erp-label">Tanggal Order</label>
                    <input
                      type="date"
                      className="erp-input"
                      value={formData.order_date}
                      onChange={(e) => setFormData({ ...formData, order_date: e.target.value })}
                    />
                  </div>

                  <div>
                    <label className="erp-label">Estimasi Pengiriman</label>
                    <input
                      type="date"
                      className="erp-input"
                      value={formData.expected_delivery_date}
                      onChange={(e) => setFormData({ ...formData, expected_delivery_date: e.target.value })}
                    />
                  </div>
                </div>

                {/* LINE ITEMS */}
                <div style={{ marginTop: 20 }}>
                  <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 8 }}>
                    <label className="erp-label" style={{ fontWeight: 700 }}>Daftar Barang yang Dipesan</label>
                    <button type="button" className="erp-btn secondary" style={{ fontSize: 11, padding: '3px 8px' }} onClick={handleAddLine}>
                      <Plus size={12} /> Tambah Baris
                    </button>
                  </div>

                  <table className="erp-table" style={{ fontSize: 12 }}>
                    <thead>
                      <tr>
                        <th>Pilih Produk</th>
                        <th style={{ width: 100 }}>Jumlah</th>
                        <th style={{ width: 150 }}>Harga Satuan (Rp)</th>
                        <th style={{ width: 150, textAlign: 'right' }}>Subtotal</th>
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
                              onChange={(e) => handleLineProductChange(idx, e.target.value)}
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
                              onChange={(e) => handleLineQtyPriceChange(idx, 'quantity', Number(e.target.value))}
                              min="1"
                              required
                            />
                          </td>
                          <td>
                            <input
                              type="number"
                              className="erp-input"
                              value={line.unit_price}
                              onChange={(e) => handleLineQtyPriceChange(idx, 'unit_price', Number(e.target.value))}
                              min="0"
                              required
                            />
                          </td>
                          <td style={{ textAlign: 'right', fontFamily: 'monospace', fontWeight: 600 }}>
                            {fmtRp((line.quantity || 0) * (line.unit_price || 0))}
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

                  <div style={{ display: 'flex', justifyContent: 'flex-end', marginTop: 12, padding: '8px 12px', background: '#f8fafc', borderRadius: 6 }}>
                    <div style={{ fontSize: 13, fontWeight: 700 }}>
                      Total Pembelian: <span style={{ color: '#0f766e', fontFamily: 'monospace', fontSize: 16 }}>{fmtRp(totalCalculated)}</span>
                    </div>
                  </div>
                </div>

                <div style={{ marginTop: 14 }}>
                  <label className="erp-label">Catatan Pemesanan / Terms</label>
                  <textarea
                    className="erp-input"
                    rows={2}
                    value={formData.notes}
                    onChange={(e) => setFormData({ ...formData, notes: e.target.value })}
                    placeholder="Instruksi pengiriman, syarat pembayaran..."
                  />
                </div>
              </div>

              <div className="erp-modal-footer" style={{ display: 'flex', justifyContent: 'flex-end', gap: 8, padding: '12px 20px' }}>
                <button type="button" className="erp-btn secondary" onClick={() => setIsModalOpen(false)}>
                  Batal
                </button>
                <button type="submit" className="erp-btn primary" disabled={submitting}>
                  {submitting ? 'Menyimpan...' : 'Simpan Purchase Order'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* DETAIL MODAL */}
      {isDetailOpen && selectedOrder && (
        <div className="erp-modal-overlay">
          <div className="erp-modal" style={{ maxWidth: 650, width: '90%' }}>
            <div className="erp-modal-header" style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
              <div style={{ fontWeight: 700, fontSize: 16 }}>
                Detail Purchase Order: {selectedOrder.po_number}
              </div>
              <button className="erp-btn icon-only" onClick={() => setIsDetailOpen(false)}>
                <X size={16} />
              </button>
            </div>
            <div className="erp-modal-body" style={{ padding: 20 }}>
              <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 10, marginBottom: 16, fontSize: 12 }}>
                <div><strong>Supplier:</strong> {selectedOrder.supplier_name}</div>
                <div><strong>Gudang:</strong> {selectedOrder.warehouse_name || '-'}</div>
                <div><strong>Tanggal PO:</strong> {selectedOrder.order_date ? new Date(selectedOrder.order_date).toLocaleDateString('id-ID') : '-'}</div>
                <div><strong>Status:</strong> {selectedOrder.status}</div>
              </div>

              <div style={{ fontWeight: 700, fontSize: 13, marginBottom: 8 }}>Item yang Dipesan</div>
              <table className="erp-table" style={{ fontSize: 12 }}>
                <thead>
                  <tr>
                    <th>Produk</th>
                    <th style={{ textAlign: 'right' }}>Jumlah Dipesan</th>
                    <th style={{ textAlign: 'right' }}>Jumlah Diterima</th>
                    <th style={{ textAlign: 'right' }}>Harga Satuan</th>
                    <th style={{ textAlign: 'right' }}>Subtotal</th>
                  </tr>
                </thead>
                <tbody>
                  {(selectedOrder.lines || []).map((l: any, i: number) => (
                    <tr key={i}>
                      <td>
                        <div style={{ fontWeight: 600 }}>{l.product_name}</div>
                        <div style={{ fontSize: 10, color: '#64748b', fontFamily: 'monospace' }}>{l.product_code}</div>
                      </td>
                      <td style={{ textAlign: 'right', fontWeight: 600 }}>{fmt(l.quantity)}</td>
                      <td style={{ textAlign: 'right', color: '#16a34a' }}>{fmt(l.received_quantity || 0)}</td>
                      <td style={{ textAlign: 'right', fontFamily: 'monospace' }}>{fmtRp(l.unit_price || 0)}</td>
                      <td style={{ textAlign: 'right', fontFamily: 'monospace', fontWeight: 700 }}>{fmtRp(l.subtotal || 0)}</td>
                    </tr>
                  ))}
                </tbody>
              </table>

              <div style={{ textAlign: 'right', marginTop: 14, fontSize: 15, fontWeight: 700 }}>
                Total: <span style={{ color: '#0f766e', fontFamily: 'monospace' }}>{fmtRp(selectedOrder.total_amount || 0)}</span>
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

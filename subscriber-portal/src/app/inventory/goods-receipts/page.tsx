'use client';

import React, { useState, useEffect, useCallback, useMemo } from 'react';
import {
  Truck, Search, Plus, X,
  Eye, Check, Warehouse, Calendar, PackageCheck, FileText, Trash2
} from 'lucide-react';
import { api } from '@/lib/api';
import { usePerm } from '@/components/PermissionGate';
import LoadingOverlay from '@/components/LoadingOverlay';
import { today, useToast } from '@/components/inventory/shared';
import { BinSelect, useBins } from '@/components/inventory/racks';

const fmtRp = (n: number) => `Rp ${new Intl.NumberFormat('id-ID', { minimumFractionDigits: 0 }).format(n)}`;
const fmt = (n: number) => new Intl.NumberFormat('id-ID', { minimumFractionDigits: 0 }).format(n);

export default function GoodsReceiptsPage() {
  const { canCreate } = usePerm('/inventory/goods-receipts');
  const [receipts, setReceipts] = useState<any[]>([]);
  const [products, setProducts] = useState<any[]>([]);
  const [warehouses, setWarehouses] = useState<any[]>([]);
  const [openPOs, setOpenPOs] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState('');
  const { notify, fail, node: toast } = useToast();

  // Modal State
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [isDetailOpen, setIsDetailOpen] = useState(false);
  const [selectedReceipt, setSelectedReceipt] = useState<any>(null);
  const [submitting, setSubmitting] = useState(false);

  // New GR Form
  const [formData, setFormData] = useState({
    gr_number: '',
    po_id: '',
    warehouse_id: '',
    supplier_name: '',
    received_date: new Date().toISOString().split('T')[0],
    received_by: '',
    notes: '',
    lines: [
      { product_id: '', quantity_received: 1, unit_cost: 0, bin_id: '', batch_number: '', notes: '' },
    ],
  });

  const bins = useBins(formData.warehouse_id);

  const loadData = useCallback(async () => {
    setLoading(true);
    try {
      const [grRes, pRes, wRes, poRes] = await Promise.all([
        api.get('/inventory/goods-receipts'),
        api.get('/inventory/products'),
        api.get('/inventory/warehouses'),
        api.get('/inventory/purchase-orders'),
      ]);
      setReceipts(Array.isArray(grRes) ? grRes : grRes?.data || []);
      setProducts(Array.isArray(pRes) ? pRes : pRes?.data || []);
      setWarehouses((Array.isArray(wRes) ? wRes : wRes?.data || []).filter((w: any) => w.is_active !== false && w.type !== 'In_Transit'));
      const allPOs = Array.isArray(poRes) ? poRes : poRes?.data || [];
      setOpenPOs(allPOs.filter((p: any) => p.status === 'Confirmed' || p.status === 'Partially_Received'));
    } catch (e: unknown) {
      fail(e, 'Gagal memuat Penerimaan Barang');
    } finally {
      setLoading(false);
    }
  }, [fail]);

  useEffect(() => {
    loadData();
  }, [loadData]);

  const filteredReceipts = useMemo(() => {
    return receipts.filter((r) => {
      const matchSearch =
        search === '' ||
        r.gr_number?.toLowerCase().includes(search.toLowerCase()) ||
        r.po_number?.toLowerCase().includes(search.toLowerCase()) ||
        r.supplier_name?.toLowerCase().includes(search.toLowerCase());
      const matchStatus = !statusFilter || r.status === statusFilter;
      return matchSearch && matchStatus;
    });
  }, [receipts, search, statusFilter]);

  const handleOpenAdd = () => {
    setFormData({
      gr_number: '',
      po_id: '',
      warehouse_id: '',
      supplier_name: '',
      received_date: today(),
      received_by: '',
      notes: '',
      lines: [
        { product_id: '', quantity_received: 1, unit_cost: 0, bin_id: '', batch_number: '', notes: '' },
      ],
    });
    setIsModalOpen(true);
  };

  const handlePOSelect = (poId: string) => {
    const selected = openPOs.find((p) => p.id === poId);
    if (!selected) {
      setFormData((prev) => ({ ...prev, po_id: '' }));
      return;
    }

    const lines = (selected.lines || []).filter((l: any) => l.quantity > (l.received_quantity || 0)).map((l: any) => ({
      product_id: l.product_id,
      quantity_received: l.quantity - (l.received_quantity || 0),
      unit_cost: l.unit_price || 0,
      bin_id: '',
      batch_number: '',
      notes: `Ref PO: ${selected.po_number}`,
    }));

    setFormData((prev) => ({
      ...prev,
      po_id: poId,
      warehouse_id: selected.warehouse_id || prev.warehouse_id,
      supplier_name: selected.supplier_name || prev.supplier_name,
      lines: lines.length > 0 ? lines : prev.lines,
    }));
  };

  const handleAddLine = () => {
    setFormData((prev) => ({
      ...prev,
      lines: [
        ...prev.lines,
        { product_id: '', quantity_received: 1, unit_cost: 0, bin_id: '', batch_number: '', notes: '' },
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
        newLines[index].unit_cost = prod.buy_price || 0;
      }
    }
    setFormData({ ...formData, lines: newLines });
  };

  const handleSaveGR = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!formData.warehouse_id || !formData.received_by.trim()) {
      notify('Gudang Tujuan dan Petugas Penerima wajib diisi', false);
      return;
    }

    if (formData.lines.length === 0 || !formData.lines.some((l) => l.product_id && l.quantity_received > 0)) {
      notify('Minimal satu barang harus memiliki jumlah diterima > 0', false);
      return;
    }

    const po = openPOs.find((p) => p.id === formData.po_id);
    const priceDiffs = po ? formData.lines.flatMap((l) => {
      const ordered = (po.lines || []).filter((o: any) => o.product_id === l.product_id);
      return ordered.length && !ordered.some((o: any) => Number(o.unit_price) === Number(l.unit_cost))
        ? [`${ordered[0].product_name}: PO ${fmtRp(ordered[0].unit_price)}, diterima ${fmtRp(l.unit_cost)}`] : [];
    }) : [];
    if (priceDiffs.length && !confirm(`Harga berbeda dari ${po.po_number}:\n${priceDiffs.join('\n')}\n\nTetap simpan dengan harga ini?`)) return;

    setSubmitting(true);
    try {
      const payload = {
        ...formData,
        lines: formData.lines.map((l) => ({ ...l, bin_id: l.bin_id || null, batch_number: l.batch_number.trim() || null })),
        po_id: formData.po_id || null,
        accept_price_difference: priceDiffs.length > 0,
      };
      await api.post('/inventory/goods-receipts', payload);
      notify('Penerimaan Barang berhasil disimpan dan stok otomatis bertambah!');
      setIsModalOpen(false);
      loadData();
    } catch (err: unknown) {
      fail(err, 'Gagal menyimpan Penerimaan Barang');
    } finally {
      setSubmitting(false);
    }
  };

  const handleConfirmReceive = async (grId: string) => {
    if (!confirm('Validasi dan terima barang ini ke gudang sekarang? Stok fisik akan langsung diperbarui di sistem.')) return;
    try {
      await api.post(`/inventory/goods-receipts/${grId}/receive`, {});
      notify('Barang berhasil diterima dan stok gudang ter-update!');
      loadData();
    } catch (err: unknown) {
      fail(err, 'Gagal menerima barang');
    }
  };

  return (
    <div className="erp-page">
      <LoadingOverlay loading={loading} text="Memuat Penerimaan Barang (GR)..." />

      {toast}

      <div className="erp-topbar">
        <div>
          <div className="erp-topbar-title">Penerimaan Barang (Goods Receipt / GR)</div>
          <div className="erp-topbar-sub">Proses bongkar muat & validasi penerimaan barang dari vendor langsung menambah stok gudang</div>
        </div>
        <div>
          {canCreate && <button className="erp-btn primary" onClick={handleOpenAdd}>
            <Plus size={14} /> Buat Penerimaan Baru
          </button>}
        </div>
      </div>

      <div className="erp-scroll">
        <div className="erp-card" style={{ padding: '14px 16px', marginBottom: 16, display: 'flex', gap: 12, alignItems: 'center' }}>
          <div style={{ position: 'relative', flex: 1, maxWidth: 360 }}>
            <Search size={15} style={{ position: 'absolute', left: 10, top: '50%', transform: 'translateY(-50%)', color: '#94a3b8' }} />
            <input
              type="text"
              placeholder="Cari nomor GR, PO, atau nama supplier..."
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
            <option value="Draft">Draft (Belum Masuk Stok)</option>
            <option value="Received">Received (Sudah Masuk Stok)</option>
          </select>

          <div style={{ fontSize: 12, color: 'var(--text-faint)', marginLeft: 'auto' }}>
            Total: <strong>{receipts.length}</strong> Penerimaan Barang
          </div>
        </div>

        <div className="erp-card" style={{ overflowX: 'auto' }}>
          <table className="erp-table">
            <thead>
              <tr>
                <th style={{ width: 140 }}>Nomor GR</th>
                <th>Tanggal Terima</th>
                <th>Ref. PO</th>
                <th>Supplier Vendor</th>
                <th>Gudang Masuk</th>
                <th>Diterima Oleh</th>
                <th style={{ textAlign: 'center', width: 110 }}>Status</th>
                <th style={{ textAlign: 'center', width: 120 }}>Aksi</th>
              </tr>
            </thead>
            <tbody>
              {filteredReceipts.length === 0 ? (
                <tr>
                  <td colSpan={8} style={{ textAlign: 'center', padding: '40px 0', color: '#94a3b8' }}>
                    <Truck size={36} style={{ margin: '0 auto 8px', opacity: 0.5 }} />
                    <div>Belum ada dokumen Penerimaan Barang</div>
                  </td>
                </tr>
              ) : (
                filteredReceipts.map((r) => (
                  <tr key={r.id}>
                    <td style={{ fontWeight: 700, fontFamily: 'monospace', color: '#0f766e' }}>
                      {r.gr_number}
                    </td>
                    <td>{r.received_date ? new Date(r.received_date).toLocaleDateString('id-ID') : '-'}</td>
                    <td style={{ fontFamily: 'monospace', fontSize: 11 }}>
                      {r.po_number ? (
                        <span style={{ color: '#2563eb', fontWeight: 600 }}>{r.po_number}</span>
                      ) : (
                        <span style={{ color: '#94a3b8' }}>Langsung</span>
                      )}
                    </td>
                    <td style={{ fontWeight: 600 }}>{r.supplier_name || '-'}</td>
                    <td>
                      <div style={{ display: 'flex', alignItems: 'center', gap: 4, fontSize: 12 }}>
                        <Warehouse size={12} color="#64748b" />
                        {r.warehouse_name || '-'}
                      </div>
                    </td>
                    <td style={{ fontSize: 12, color: '#64748b' }}>{r.received_by || '-'}</td>
                    <td style={{ textAlign: 'center' }}>
                      <span style={{
                        padding: '2px 8px',
                        borderRadius: 10,
                        fontSize: 10,
                        fontWeight: 700,
                        background: r.status === 'Received' ? '#dcfce7' : '#fef3c7',
                        color: r.status === 'Received' ? '#15803d' : '#b45309',
                      }}>
                        {r.status === 'Received' ? '✓ Masuk Stok' : 'Draft'}
                      </span>
                    </td>
                    <td style={{ textAlign: 'center' }}>
                      <div style={{ display: 'flex', gap: 4, justifyContent: 'center' }}>
                        <button
                          className="erp-btn icon-only"
                          style={{ padding: 5 }}
                          title="Lihat Detail Item"
                          onClick={() => { setSelectedReceipt(r); setIsDetailOpen(true); }}
                        >
                          <Eye size={13} />
                        </button>
                        {r.status === 'Draft' && (
                          <button
                            className="erp-btn icon-only"
                            style={{ padding: 5, color: '#16a34a' }}
                            title="Validasi & Masukkan ke Stok"
                            onClick={() => handleConfirmReceive(r.id)}
                          >
                            <Check size={13} />
                          </button>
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

      {/* MODAL CREATE GR */}
      {isModalOpen && (
        <div className="erp-modal-overlay">
          <div className="erp-modal" style={{ maxWidth: 960, width: '94%' }}>
            <div className="erp-modal-header" style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
              <div style={{ fontWeight: 700, fontSize: 16 }}>Buat Penerimaan Barang (GR)</div>
              <button className="erp-btn icon-only" onClick={() => setIsModalOpen(false)}>
                <X size={16} />
              </button>
            </div>

            <form onSubmit={handleSaveGR}>
              <div className="erp-modal-body" style={{ maxHeight: '75vh', overflowY: 'auto', padding: 20 }}>
                <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 14, marginBottom: 14 }}>
                  <div>
                    <label className="erp-label">Pilih Referensi Purchase Order (Opsional)</label>
                    <select
                      className="erp-input"
                      value={formData.po_id}
                      onChange={(e) => handlePOSelect(e.target.value)}
                    >
                      <option value="">-- Penerimaan Langsung (Tanpa PO) --</option>
                      {openPOs.map((po) => (
                        <option key={po.id} value={po.id}>
                          {po.po_number} ({po.supplier_name}){po.status === 'Partially_Received' ? ' · sisa pesanan' : ''}
                        </option>
                      ))}
                    </select>
                  </div>

                  <div>
                    <label className="erp-label">Nomor Goods Receipt</label>
                    <input
                      type="text"
                      className="erp-input"
                      value={formData.gr_number}
                      onChange={(e) => setFormData({ ...formData, gr_number: e.target.value })}
                      placeholder="Kosongkan untuk nomor otomatis"
                    />
                  </div>
                </div>

                <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr 1fr', gap: 14, marginBottom: 14 }}>
                  <div>
                    <label className="erp-label">Gudang Tujuan Masuk *</label>
                    <select
                      className="erp-input"
                      value={formData.warehouse_id}
                      onChange={(e) => setFormData({ ...formData, warehouse_id: e.target.value, lines: formData.lines.map((l) => ({ ...l, bin_id: '' })) })}
                      required
                    >
                      <option value="">-- Pilih Gudang --</option>
                      {warehouses.map((w) => (
                        <option key={w.id} value={w.id}>{w.name} ({w.code})</option>
                      ))}
                    </select>
                  </div>

                  <div>
                    <label className="erp-label">Nama Supplier Vendor</label>
                    <input
                      type="text"
                      className="erp-input"
                      value={formData.supplier_name}
                      onChange={(e) => setFormData({ ...formData, supplier_name: e.target.value })}
                      placeholder="Nama PT / Distributor"
                    />
                  </div>

                  <div>
                    <label className="erp-label">Diterima Oleh (Nama Staff) *</label>
                    <input
                      type="text"
                      className="erp-input"
                      value={formData.received_by}
                      onChange={(e) => setFormData({ ...formData, received_by: e.target.value })}
                      required
                    />
                  </div>
                </div>

                {/* LINE ITEMS */}
                <div style={{ marginTop: 20 }}>
                  <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 8 }}>
                    <label className="erp-label" style={{ fontWeight: 700 }}>Barang yang Diterima & Masuk Stok</label>
                    <button type="button" className="erp-btn secondary" style={{ fontSize: 11, padding: '3px 8px' }} onClick={handleAddLine}>
                      <Plus size={12} /> Tambah Item
                    </button>
                  </div>

                  <table className="erp-table" style={{ fontSize: 12 }}>
                    <thead>
                      <tr>
                        <th>Pilih Produk</th>
                        <th style={{ width: 100 }}>Qty Diterima</th>
                        <th style={{ width: 130 }}>Biaya Pokok (Rp)</th>
                        {bins.length > 0 && <th style={{ width: 170 }}>Kotak Rak</th>}
                        <th style={{ width: 130 }}>No. Batch</th>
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
                              value={line.quantity_received}
                              onChange={(e) => handleLineChange(idx, 'quantity_received', Number(e.target.value))}
                              min="0.0001"
                              step="any"
                              required
                            />
                          </td>
                          <td>
                            <input
                              type="number"
                              className="erp-input"
                              value={line.unit_cost}
                              onChange={(e) => handleLineChange(idx, 'unit_cost', Number(e.target.value))}
                              min="0"
                              step="any"
                            />
                          </td>
                          {bins.length > 0 && <td><BinSelect bins={bins} value={line.bin_id} onChange={(v) => handleLineChange(idx, 'bin_id', v)} /></td>}
                          <td>
                            <input
                              type="text"
                              className="erp-input"
                              value={line.batch_number}
                              onChange={(e) => handleLineChange(idx, 'batch_number', e.target.value)}
                              placeholder="Batch #..."
                            />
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

                <div style={{ marginTop: 14 }}>
                  <label className="erp-label">Catatan Kondisi Barang / Catatan Ekspedisi</label>
                  <textarea
                    className="erp-input"
                    rows={2}
                    value={formData.notes}
                    onChange={(e) => setFormData({ ...formData, notes: e.target.value })}
                    placeholder="Segel utuh, kardus baik, nomor resi..."
                  />
                </div>
              </div>

              <div className="erp-modal-footer" style={{ display: 'flex', justifyContent: 'flex-end', gap: 8, padding: '12px 20px' }}>
                <button type="button" className="erp-btn secondary" onClick={() => setIsModalOpen(false)}>
                  Batal
                </button>
                <button type="submit" className="erp-btn primary" disabled={submitting}>
                  {submitting ? 'Menyimpan & Menambah Stok...' : 'Simpan Penerimaan Barang'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* DETAIL MODAL */}
      {isDetailOpen && selectedReceipt && (
        <div className="erp-modal-overlay">
          <div className="erp-modal" style={{ maxWidth: 650, width: '90%' }}>
            <div className="erp-modal-header" style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
              <div style={{ fontWeight: 700, fontSize: 16 }}>
                Detail Penerimaan Barang: {selectedReceipt.gr_number}
              </div>
              <button className="erp-btn icon-only" onClick={() => setIsDetailOpen(false)}>
                <X size={16} />
              </button>
            </div>
            <div className="erp-modal-body" style={{ padding: 20 }}>
              <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 10, marginBottom: 16, fontSize: 12 }}>
                <div><strong>Ref PO:</strong> {selectedReceipt.po_number || 'Penerimaan Langsung'}</div>
                <div><strong>Gudang:</strong> {selectedReceipt.warehouse_name || '-'}</div>
                <div><strong>Supplier:</strong> {selectedReceipt.supplier_name || '-'}</div>
                <div><strong>Penerima:</strong> {selectedReceipt.received_by || '-'}</div>
                <div><strong>Tanggal:</strong> {selectedReceipt.received_date ? new Date(selectedReceipt.received_date).toLocaleDateString('id-ID') : '-'}</div>
                <div><strong>Status:</strong> {selectedReceipt.status}</div>
              </div>

              <div style={{ fontWeight: 700, fontSize: 13, marginBottom: 8 }}>Item yang Diterima</div>
              <table className="erp-table" style={{ fontSize: 12 }}>
                <thead>
                  <tr>
                    <th>Produk</th>
                    <th style={{ textAlign: 'right' }}>Jumlah Diterima</th>
                    <th style={{ textAlign: 'right' }}>Biaya Pokok</th>
                    <th>Kotak Rak</th>
                    <th>Batch</th>
                  </tr>
                </thead>
                <tbody>
                  {(selectedReceipt.lines || []).map((l: any, i: number) => (
                    <tr key={i}>
                      <td>
                        <div style={{ fontWeight: 600 }}>{l.product_name}</div>
                        <div style={{ fontSize: 10, color: '#64748b', fontFamily: 'monospace' }}>{l.product_code}</div>
                      </td>
                      <td style={{ textAlign: 'right', fontWeight: 700, color: '#16a34a' }}>{fmt(l.quantity_received)}</td>
                      <td style={{ textAlign: 'right', fontFamily: 'monospace' }}>{fmtRp(l.unit_cost || 0)}</td>
                      <td style={{ fontFamily: 'monospace', fontSize: 11 }}>{l.bin_code || '-'}</td>
                      <td style={{ fontFamily: 'monospace', fontSize: 11 }}>{l.batch_number || '-'}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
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

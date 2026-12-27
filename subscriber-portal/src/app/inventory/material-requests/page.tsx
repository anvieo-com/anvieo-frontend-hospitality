'use client';

import React, { useState, useEffect, useCallback, useMemo } from 'react';
import {
  PackageCheck, Search, Plus, CheckCircle, AlertCircle, X,
  Eye, Send, Check, XCircle, Trash2, Warehouse, ArrowRight
} from 'lucide-react';
import { api } from '@/lib/api';
import LoadingOverlay from '@/components/LoadingOverlay';
import { usePerm } from '@/components/PermissionGate';
import { usePickList } from '@/components/inventory/racks';

const fmt = (n: number) => new Intl.NumberFormat('id-ID', { minimumFractionDigits: 0 }).format(n);

const DEPARTMENTS = [
  'Restoran & Dapur',
  'Hotel & Housekeeping',
  'Spa & Wellness',
  'Gym & Fitness',
  'Engineering & Maintenance',
  'Laundry & Linen',
];

const STATUS_STYLE: Record<string, { bg: string; color: string; label: string }> = {
  Draft: { bg: '#f1f5f9', color: '#475569', label: 'Draft' },
  Submitted: { bg: '#fef3c7', color: '#b45309', label: 'Menunggu Approval' },
  Approved: { bg: '#dbeafe', color: '#1d4ed8', label: 'Siap Diserahkan' },
  Issued: { bg: '#dcfce7', color: '#15803d', label: 'Sudah Diserahkan' },
  Rejected: { bg: '#fee2e2', color: '#b91c1c', label: 'Ditolak' },
};

export default function MaterialRequestsPage() {
  const { canApprove } = usePerm('/inventory/material-requests');
  const [items, setItems] = useState<any[]>([]);
  const [products, setProducts] = useState<any[]>([]);
  const [warehouses, setWarehouses] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState('');
  const [typeFilter, setTypeFilter] = useState('');
  const [toast, setToast] = useState<{ msg: string; ok: boolean } | null>(null);

  const [isCreateOpen, setIsCreateOpen] = useState(false);
  const [isDetailOpen, setIsDetailOpen] = useState(false);
  const [selectedMR, setSelectedMR] = useState<any>(null);
  const places = usePickList(selectedMR && ['Draft', 'Submitted', 'Approved'].includes(selectedMR.status) ? `/inventory/material-requests/${selectedMR.id}/pick-list` : null);
  const [submitting, setSubmitting] = useState(false);

  const [formData, setFormData] = useState({
    mr_number: '',
    request_date: new Date().toISOString().split('T')[0],
    required_date: new Date().toISOString().split('T')[0],
    request_type: 'Internal_Transfer',
    department: 'Restoran & Dapur',
    requester_name: '',
    source_warehouse_id: '',
    destination_warehouse_id: '',
    notes: '',
    lines: [{ product_id: '', qty_requested: 5, unit_cost: 0, notes: '' }],
  });

  const notify = (msg: string, ok = true) => {
    setToast({ msg, ok });
    setTimeout(() => setToast(null), 3500);
  };

  const loadData = useCallback(async () => {
    setLoading(true);
    try {
      const [mrRes, pRes, wRes] = await Promise.all([
        api.get('/inventory/material-requests'),
        api.get('/inventory/products'),
        api.get('/inventory/warehouses'),
      ]);
      setItems(Array.isArray(mrRes) ? mrRes : mrRes?.data || []);
      setProducts(Array.isArray(pRes) ? pRes : pRes?.data || []);
      setWarehouses(Array.isArray(wRes) ? wRes : wRes?.data || []);
    } catch (e: any) {
      notify(e?.message || 'Gagal memuat Material Request', false);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadData();
  }, [loadData]);

  const filtered = useMemo(() => {
    return items.filter((it) => {
      const q = search.trim().toLowerCase();
      const matchQ =
        !q ||
        it.mr_number?.toLowerCase().includes(q) ||
        it.department?.toLowerCase().includes(q) ||
        it.requester_name?.toLowerCase().includes(q);
      const matchS = !statusFilter || it.status === statusFilter;
      const matchT = !typeFilter || it.request_type === typeFilter;
      return matchQ && matchS && matchT;
    });
  }, [items, search, statusFilter, typeFilter]);

  const kpis = useMemo(() => ({
    total: items.length,
    submitted: items.filter((i) => i.status === 'Submitted').length,
    approved: items.filter((i) => i.status === 'Approved').length,
    issued: items.filter((i) => i.status === 'Issued').length,
  }), [items]);

  const handleOpenAdd = () => {
    const central = warehouses.find((w) => w.code?.includes('HTL') || w.type === 'Main') || warehouses[0];
    const outlet = warehouses.find((w) => w.id !== central?.id) || warehouses[0];
    const firstProd = products[0];
    setFormData({
      mr_number: '',
      request_date: new Date().toISOString().split('T')[0],
      required_date: new Date().toISOString().split('T')[0],
      request_type: 'Internal_Transfer',
      department: 'Restoran & Dapur',
      requester_name: '',
      source_warehouse_id: central?.id || '',
      destination_warehouse_id: outlet?.id || '',
      notes: '',
      lines: [
        {
          product_id: firstProd?.id || '',
          qty_requested: 5,
          unit_cost: Number(firstProd?.buy_price || firstProd?.cost_price || 0),
          notes: '',
        },
      ],
    });
    setIsCreateOpen(true);
  };

  const handleAddLine = () => {
    const firstProd = products[0];
    setFormData((prev) => ({
      ...prev,
      lines: [
        ...prev.lines,
        {
          product_id: firstProd?.id || '',
          qty_requested: 1,
          unit_cost: Number(firstProd?.buy_price || firstProd?.cost_price || 0),
          notes: '',
        },
      ],
    }));
  };

  const handleRemoveLine = (idx: number) => {
    setFormData((prev) => ({ ...prev, lines: prev.lines.filter((_, i) => i !== idx) }));
  };

  const handleLineChange = (idx: number, field: string, value: any) => {
    setFormData((prev) => {
      const next = [...prev.lines];
      next[idx] = { ...next[idx], [field]: value };
      if (field === 'product_id') {
        const prod = products.find((p) => p.id === value);
        if (prod) next[idx].unit_cost = Number(prod.buy_price || prod.cost_price || 0);
      }
      return { ...prev, lines: next };
    });
  };

  const handleCreate = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!formData.source_warehouse_id) {
      notify('Gudang Sumber wajib dipilih', false);
      return;
    }
    if (formData.request_type === 'Internal_Transfer' && !formData.destination_warehouse_id) {
      notify('Gudang Tujuan wajib dipilih untuk Internal Transfer', false);
      return;
    }
    if (formData.request_type === 'Internal_Transfer' && formData.source_warehouse_id === formData.destination_warehouse_id) {
      notify('Gudang Sumber dan Gudang Tujuan tidak boleh sama', false);
      return;
    }
    const validLines = formData.lines.filter((l) => l.product_id && Number(l.qty_requested) > 0);
    if (validLines.length === 0) {
      notify('Minimal 1 item produk dengan qty > 0', false);
      return;
    }
    setSubmitting(true);
    try {
      await api.post('/inventory/material-requests', {
        ...formData,
        mr_number: formData.mr_number.trim() || undefined,
        destination_warehouse_id: formData.request_type === 'Internal_Transfer' ? formData.destination_warehouse_id : null,
        lines: validLines,
      });
      notify('Material Request berhasil dibuat');
      setIsCreateOpen(false);
      loadData();
    } catch (err: any) {
      notify(err?.message || 'Gagal membuat Material Request', false);
    } finally {
      setSubmitting(false);
    }
  };

  const handleAction = async (id: string, action: 'submit' | 'approve' | 'issue' | 'reject') => {
    try {
      const res = await api.post(`/inventory/material-requests/${id}/${action}`, {});
      if (action === 'issue') {
        const trfNo = res?.data?.transfer_number;
        notify(trfNo ? `Barang diserahkan & Transfer ${trfNo} terbuat` : 'Barang berhasil dikeluarkan dari gudang');
      } else if (action === 'submit') {
        notify('MR diajukan untuk approval');
      } else if (action === 'approve') {
        notify('MR disetujui dan siap diserahkan');
      } else {
        notify('MR ditolak');
      }
      setIsDetailOpen(false);
      loadData();
    } catch (err: any) {
      notify(err?.message || `Gagal memproses ${action}`, false);
    }
  };

  const handleDelete = async (id: string) => {
    if (!confirm('Hapus Material Request ini?')) return;
    try {
      await api.delete(`/inventory/material-requests/${id}`);
      notify('MR berhasil dihapus');
      loadData();
    } catch (err: any) {
      notify(err?.message || 'Gagal menghapus MR', false);
    }
  };

  return (
    <div className="erp-page">
      <LoadingOverlay loading={loading} text="Memuat Material Request..." />
      {toast && (
        <div className={`erp-toast ${toast.ok ? 'success' : 'error'}`} style={{ position: 'fixed', top: 20, right: 20, zIndex: 9999 }}>
          {toast.ok ? <CheckCircle size={15} /> : <AlertCircle size={15} />} {toast.msg}
        </div>
      )}

      <div className="erp-topbar">
        <div>
          <div className="erp-topbar-title">Material Request (Permintaan Barang Internal)</div>
          <div className="erp-topbar-sub">Permintaan stok dari outlet Restoran, Spa, Gym & Housekeeping ke Gudang Utama</div>
        </div>
        <div>
          <button className="erp-btn primary" onClick={handleOpenAdd}>
            <Plus size={14} /> Buat MR Baru
          </button>
        </div>
      </div>

      <div className="erp-scroll">
        {/* KPI SUMMARY */}
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(4, 1fr)', gap: 14, marginBottom: 16 }}>
          <div className="erp-card" style={{ padding: 14 }}>
            <div style={{ fontSize: 11, color: 'var(--text-faint)' }}>Total Dokumen MR</div>
            <div style={{ fontSize: 22, fontWeight: 800, color: '#1e293b', marginTop: 4 }}>{kpis.total}</div>
          </div>
          <div className="erp-card" style={{ padding: 14 }}>
            <div style={{ fontSize: 11, color: '#b45309' }}>Menunggu Approval</div>
            <div style={{ fontSize: 22, fontWeight: 800, color: '#d97706', marginTop: 4 }}>{kpis.submitted}</div>
          </div>
          <div className="erp-card" style={{ padding: 14 }}>
            <div style={{ fontSize: 11, color: '#1d4ed8' }}>Siap Diserahkan</div>
            <div style={{ fontSize: 22, fontWeight: 800, color: '#2563eb', marginTop: 4 }}>{kpis.approved}</div>
          </div>
          <div className="erp-card" style={{ padding: 14 }}>
            <div style={{ fontSize: 11, color: '#15803d' }}>Sudah Diserahkan</div>
            <div style={{ fontSize: 22, fontWeight: 800, color: '#16a34a', marginTop: 4 }}>{kpis.issued}</div>
          </div>
        </div>

        {/* FILTER BAR */}
        <div className="erp-card" style={{ padding: '12px 16px', marginBottom: 16, display: 'flex', gap: 10, alignItems: 'center', flexWrap: 'wrap' }}>
          <div style={{ position: 'relative', flex: 1, minWidth: 240 }}>
            <Search size={14} style={{ position: 'absolute', left: 10, top: '50%', transform: 'translateY(-50%)', color: '#94a3b8' }} />
            <input
              className="erp-input"
              style={{ paddingLeft: 32, width: '100%' }}
              placeholder="Cari nomor MR, departemen, pemohon..."
              value={search}
              onChange={(e) => setSearch(e.target.value)}
            />
          </div>
          <select className="erp-input" style={{ width: 180 }} value={typeFilter} onChange={(e) => setTypeFilter(e.target.value)}>
            <option value="">Semua Tipe</option>
            <option value="Internal_Transfer">Transfer Antar Gudang</option>
            <option value="Department_Issue">Pemakaian Departemen</option>
          </select>
          <select className="erp-input" style={{ width: 170 }} value={statusFilter} onChange={(e) => setStatusFilter(e.target.value)}>
            <option value="">Semua Status</option>
            <option value="Draft">Draft</option>
            <option value="Submitted">Menunggu Approval</option>
            <option value="Approved">Siap Diserahkan</option>
            <option value="Issued">Sudah Diserahkan</option>
            <option value="Rejected">Ditolak</option>
          </select>
        </div>

        {/* TABLE */}
        <div className="erp-card" style={{ overflow: 'hidden' }}>
          <table className="erp-table">
            <thead>
              <tr>
                <th>Nomor MR</th>
                <th>Tanggal</th>
                <th>Tipe</th>
                <th>Departemen & Pemohon</th>
                <th>Alur Gudang</th>
                <th>Ref. Transfer</th>
                <th style={{ textAlign: 'center' }}>Status</th>
                <th style={{ textAlign: 'center', width: 170 }}>Aksi</th>
              </tr>
            </thead>
            <tbody>
              {filtered.length === 0 ? (
                <tr>
                  <td colSpan={8} style={{ textAlign: 'center', padding: 40, color: '#94a3b8' }}>
                    <PackageCheck size={34} style={{ margin: '0 auto 8px', opacity: 0.4 }} />
                    <div>Belum ada data Material Request</div>
                  </td>
                </tr>
              ) : (
                filtered.map((r) => {
                  const st = STATUS_STYLE[r.status] || STATUS_STYLE.Draft;
                  const isTrf = r.request_type === 'Internal_Transfer';
                  return (
                    <tr key={r.id}>
                      <td style={{ fontFamily: 'monospace', fontWeight: 700, color: '#2563eb' }}>{r.mr_number}</td>
                      <td style={{ fontSize: 12 }}>{r.request_date ? new Date(r.request_date).toLocaleDateString('id-ID') : '-'}</td>
                      <td>
                        <span style={{ padding: '2px 8px', borderRadius: 6, fontSize: 10, fontWeight: 700, background: isTrf ? '#eff6ff' : '#f5f3ff', color: isTrf ? '#1d4ed8' : '#7c3aed' }}>
                          {isTrf ? 'Transfer Outlet' : 'Pemakaian Dept'}
                        </span>
                      </td>
                      <td>
                        <div style={{ fontWeight: 600, fontSize: 12 }}>{r.department}</div>
                        <div style={{ fontSize: 11, color: '#64748b' }}>{r.requester_name}</div>
                      </td>
                      <td style={{ fontSize: 12 }}>
                        <div style={{ display: 'flex', alignItems: 'center', gap: 5, flexWrap: 'wrap' }}>
                          <Warehouse size={12} color="#64748b" />
                          <span>{r.source_warehouse_name}</span>
                          {r.destination_warehouse_name && (
                            <>
                              <ArrowRight size={12} color="#2563eb" />
                              <strong style={{ color: '#0f766e' }}>{r.destination_warehouse_name}</strong>
                            </>
                          )}
                        </div>
                      </td>
                      <td style={{ fontFamily: 'monospace', fontSize: 11, color: '#15803d', fontWeight: 600 }}>
                        {r.transfer_number || '-'}
                      </td>
                      <td style={{ textAlign: 'center' }}>
                        <span style={{ padding: '2px 8px', borderRadius: 10, fontSize: 10, fontWeight: 700, background: st.bg, color: st.color }}>
                          {st.label}
                        </span>
                      </td>
                      <td style={{ textAlign: 'center' }}>
                        <div style={{ display: 'flex', gap: 4, justifyContent: 'center' }}>
                          <button className="erp-btn icon-only" style={{ padding: 5 }} title="Detail Item" onClick={() => { setSelectedMR(r); setIsDetailOpen(true); }}>
                            <Eye size={13} />
                          </button>
                          {r.status === 'Draft' && (
                            <button className="erp-btn icon-only" style={{ padding: 5, color: '#d97706' }} title="Ajukan (Submit)" onClick={() => handleAction(r.id, 'submit')}>
                              <Send size={13} />
                            </button>
                          )}
                          {canApprove && (r.status === 'Draft' || r.status === 'Submitted') && (
                            <>
                              <button className="erp-btn icon-only" style={{ padding: 5, color: '#16a34a' }} title="Setujui MR" onClick={() => handleAction(r.id, 'approve')}>
                                <Check size={13} />
                              </button>
                              <button className="erp-btn icon-only" style={{ padding: 5, color: '#dc2626' }} title="Tolak MR" onClick={() => handleAction(r.id, 'reject')}>
                                <XCircle size={13} />
                              </button>
                            </>
                          )}
                          {r.status === 'Approved' && (
                            <button className="erp-btn icon-only" style={{ padding: 5, color: '#2563eb' }} title="Serahkan / Issue Barang" onClick={() => handleAction(r.id, 'issue')}>
                              <PackageCheck size={13} />
                            </button>
                          )}
                          {(r.status === 'Draft' || r.status === 'Rejected') && (
                            <button className="erp-btn icon-only" style={{ padding: 5, color: '#dc2626' }} title="Hapus MR" onClick={() => handleDelete(r.id)}>
                              <Trash2 size={13} />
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

      {/* CREATE MODAL */}
      {isCreateOpen && (
        <div className="erp-modal-overlay">
          <div className="erp-modal" style={{ maxWidth: 800, width: '95%' }}>
            <div className="erp-modal-header" style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
              <div style={{ fontWeight: 700, fontSize: 16 }}>Buat Material Request Baru</div>
              <button className="erp-btn icon-only" onClick={() => setIsCreateOpen(false)}><X size={16} /></button>
            </div>
            <form onSubmit={handleCreate}>
              <div className="erp-modal-body" style={{ padding: 20, maxHeight: '72vh', overflowY: 'auto' }}>
                <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr 1fr', gap: 12 }}>
                  <div>
                    <label className="erp-label">Tipe Permintaan *</label>
                    <select className="erp-input" style={{ width: '100%' }} value={formData.request_type} onChange={(e) => setFormData({ ...formData, request_type: e.target.value })}>
                      <option value="Internal_Transfer">Transfer Antar Gudang / Outlet</option>
                      <option value="Department_Issue">Pemakaian Langsung Departemen</option>
                    </select>
                  </div>
                  <div>
                    <label className="erp-label">Departemen Pemohon *</label>
                    <select className="erp-input" style={{ width: '100%' }} value={formData.department} onChange={(e) => setFormData({ ...formData, department: e.target.value })}>
                      {DEPARTMENTS.map((d) => <option key={d} value={d}>{d}</option>)}
                    </select>
                  </div>
                  <div>
                    <label className="erp-label">Nama Pemohon</label>
                    <input className="erp-input" style={{ width: '100%' }} placeholder="Outlet PIC / Head..." value={formData.requester_name} onChange={(e) => setFormData({ ...formData, requester_name: e.target.value })} />
                  </div>
                  <div>
                    <label className="erp-label">Gudang Sumber *</label>
                    <select className="erp-input" style={{ width: '100%' }} value={formData.source_warehouse_id} onChange={(e) => setFormData({ ...formData, source_warehouse_id: e.target.value })} required>
                      <option value="">-- Pilih Gudang Sumber --</option>
                      {warehouses.map((w) => <option key={w.id} value={w.id}>{w.code} - {w.name}</option>)}
                    </select>
                  </div>
                  {formData.request_type === 'Internal_Transfer' ? (
                    <div>
                      <label className="erp-label">Gudang Tujuan Outlet *</label>
                      <select className="erp-input" style={{ width: '100%' }} value={formData.destination_warehouse_id} onChange={(e) => setFormData({ ...formData, destination_warehouse_id: e.target.value })} required>
                        <option value="">-- Pilih Gudang Tujuan --</option>
                        {warehouses.map((w) => <option key={w.id} value={w.id}>{w.code} - {w.name}</option>)}
                      </select>
                    </div>
                  ) : (
                    <div>
                      <label className="erp-label">Tanggal Dibutuhkan</label>
                      <input type="date" className="erp-input" style={{ width: '100%' }} value={formData.required_date} onChange={(e) => setFormData({ ...formData, required_date: e.target.value })} />
                    </div>
                  )}
                  <div>
                    <label className="erp-label">Tanggal Request *</label>
                    <input type="date" className="erp-input" style={{ width: '100%' }} value={formData.request_date} onChange={(e) => setFormData({ ...formData, request_date: e.target.value })} required />
                  </div>
                </div>

                <div style={{ marginTop: 16 }}>
                  <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 8 }}>
                    <label className="erp-label" style={{ fontWeight: 700 }}>Daftar Barang yang Diminta</label>
                    <button type="button" className="erp-btn secondary" style={{ fontSize: 11, padding: '4px 10px' }} onClick={handleAddLine}>
                      <Plus size={12} /> Tambah Baris
                    </button>
                  </div>
                  <table className="erp-table" style={{ fontSize: 12 }}>
                    <thead>
                      <tr>
                        <th>Produk</th>
                        <th style={{ width: 110 }}>Qty Diminta</th>
                        <th>Catatan Item</th>
                        <th style={{ width: 40 }}></th>
                      </tr>
                    </thead>
                    <tbody>
                      {formData.lines.map((line, idx) => (
                        <tr key={idx}>
                          <td>
                            <select className="erp-input" value={line.product_id} onChange={(e) => handleLineChange(idx, 'product_id', e.target.value)} required>
                              <option value="">-- Pilih Produk --</option>
                              {products.map((p) => <option key={p.id} value={p.id}>{p.code || p.sku} - {p.name}</option>)}
                            </select>
                          </td>
                          <td>
                            <input type="number" className="erp-input" min="1" value={line.qty_requested} onChange={(e) => handleLineChange(idx, 'qty_requested', Number(e.target.value))} required />
                          </td>
                          <td>
                            <input type="text" className="erp-input" placeholder="Keperluan..." value={line.notes} onChange={(e) => handleLineChange(idx, 'notes', e.target.value)} />
                          </td>
                          <td>
                            {formData.lines.length > 1 && (
                              <button type="button" className="erp-btn icon-only danger" onClick={() => handleRemoveLine(idx)}><Trash2 size={12} /></button>
                            )}
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>

                <div style={{ marginTop: 12 }}>
                  <label className="erp-label">Catatan Permintaan</label>
                  <textarea className="erp-input" rows={2} style={{ width: '100%' }} value={formData.notes} onChange={(e) => setFormData({ ...formData, notes: e.target.value })} placeholder="Catatan pengambilan stok outlet..." />
                </div>
              </div>
              <div className="erp-modal-footer" style={{ display: 'flex', justifyContent: 'flex-end', gap: 8, padding: '12px 20px' }}>
                <button type="button" className="erp-btn secondary" onClick={() => setIsCreateOpen(false)}>Batal</button>
                <button type="submit" className="erp-btn primary" disabled={submitting}>
                  {submitting ? 'Menyimpan...' : 'Simpan Material Request'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* DETAIL MODAL */}
      {isDetailOpen && selectedMR && (
        <div className="erp-modal-overlay">
          <div className="erp-modal" style={{ maxWidth: 660, width: '92%' }}>
            <div className="erp-modal-header" style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
              <div style={{ fontWeight: 700, fontSize: 16 }}>Detail Material Request: {selectedMR.mr_number}</div>
              <button className="erp-btn icon-only" onClick={() => setIsDetailOpen(false)}><X size={16} /></button>
            </div>
            <div className="erp-modal-body" style={{ padding: 20 }}>
              <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 10, marginBottom: 14, fontSize: 12 }}>
                <div><strong>Departemen:</strong> {selectedMR.department}</div>
                <div><strong>Pemohon:</strong> {selectedMR.requester_name}</div>
                <div><strong>Gudang Sumber:</strong> {selectedMR.source_warehouse_name}</div>
                <div><strong>Gudang Tujuan:</strong> {selectedMR.destination_warehouse_name || 'Pemakaian Departemen'}</div>
                <div><strong>Status:</strong> {(STATUS_STYLE[selectedMR.status] || {}).label || selectedMR.status}</div>
                <div><strong>Ref Transfer:</strong> {selectedMR.transfer_number || '-'}</div>
              </div>
              {selectedMR.notes && <div style={{ fontSize: 12, color: '#475569', background: '#f8fafc', padding: 10, borderRadius: 6, marginBottom: 14 }}>{selectedMR.notes}</div>}
              <table className="erp-table" style={{ fontSize: 12 }}>
                <thead>
                  <tr>
                    <th>Produk</th>
                    <th style={{ textAlign: 'right' }}>Qty Diminta</th>
                    <th style={{ textAlign: 'right' }}>Qty Diserahkan</th>
                    {places && <th>Ambil dari</th>}
                    <th>Catatan</th>
                  </tr>
                </thead>
                <tbody>
                  {(selectedMR.lines || []).map((l: any, i: number) => (
                    <tr key={i}>
                      <td>
                        <div style={{ fontWeight: 600 }}>{l.product_name}</div>
                        <div style={{ fontSize: 10, color: '#64748b', fontFamily: 'monospace' }}>{l.product_sku}</div>
                      </td>
                      <td style={{ textAlign: 'right', fontWeight: 600 }}>{fmt(l.qty_requested)}</td>
                      <td style={{ textAlign: 'right', fontWeight: 700, color: '#16a34a' }}>{fmt(l.qty_issued || 0)}</td>
                      {places && <td>{places[l.product_id] || '-'}</td>}
                      <td style={{ fontSize: 11, color: '#64748b' }}>{l.notes || '-'}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
            <div className="erp-modal-footer" style={{ display: 'flex', justifyContent: 'space-between', padding: '12px 20px' }}>
              <div style={{ display: 'flex', gap: 8 }}>
                {selectedMR.status === 'Draft' && (
                  <button className="erp-btn primary" onClick={() => handleAction(selectedMR.id, 'submit')}><Send size={13} /> Ajukan MR</button>
                )}
                {canApprove && (selectedMR.status === 'Draft' || selectedMR.status === 'Submitted') && (
                  <>
                    <button className="erp-btn primary" onClick={() => handleAction(selectedMR.id, 'approve')}><Check size={13} /> Setujui MR</button>
                    <button className="erp-btn danger" onClick={() => handleAction(selectedMR.id, 'reject')}><XCircle size={13} /> Tolak</button>
                  </>
                )}
                {selectedMR.status === 'Approved' && (
                  <button className="erp-btn primary" onClick={() => handleAction(selectedMR.id, 'issue')}><PackageCheck size={13} /> Serahkan / Issue Barang</button>
                )}
              </div>
              <button className="erp-btn secondary" onClick={() => setIsDetailOpen(false)}>Tutup</button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

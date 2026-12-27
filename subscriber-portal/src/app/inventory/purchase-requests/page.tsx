'use client';

import React, { useState, useEffect, useCallback, useMemo } from 'react';
import {
  ClipboardList, Search, Plus, CheckCircle, AlertCircle, X,
  Eye, Send, Check, XCircle, ArrowRightLeft, Trash2, Warehouse, FileText
} from 'lucide-react';
import { api } from '@/lib/api';
import { usePerm } from '@/components/PermissionGate';
import LoadingOverlay from '@/components/LoadingOverlay';

const fmtRp = (n: number) => `Rp ${new Intl.NumberFormat('id-ID', { minimumFractionDigits: 0 }).format(n)}`;
const fmt = (n: number) => new Intl.NumberFormat('id-ID', { minimumFractionDigits: 0 }).format(n);

const DEPARTMENTS = [
  'Restoran & Dapur',
  'Hotel & Housekeeping',
  'Spa & Wellness',
  'Gym & Fitness',
  'Engineering & Maintenance',
  'Gudang Utama',
];

const STATUS_STYLE: Record<string, { bg: string; color: string; label: string }> = {
  Draft: { bg: '#f1f5f9', color: '#475569', label: 'Draft' },
  Submitted: { bg: '#fef3c7', color: '#b45309', label: 'Menunggu Approval' },
  Approved: { bg: '#dbeafe', color: '#1d4ed8', label: 'Disetujui' },
  Converted_PO: { bg: '#dcfce7', color: '#15803d', label: 'Sudah Jadi PO' },
  Rejected: { bg: '#fee2e2', color: '#b91c1c', label: 'Ditolak' },
};

const PRIORITY_STYLE: Record<string, { bg: string; color: string }> = {
  Low: { bg: '#f1f5f9', color: '#64748b' },
  Normal: { bg: '#eff6ff', color: '#2563eb' },
  High: { bg: '#ffedd5', color: '#c2410c' },
  Urgent: { bg: '#fee2e2', color: '#dc2626' },
};

export default function PurchaseRequestsPage() {
  const { canApprove } = usePerm('/inventory/purchase-requests');
  const [items, setItems] = useState<any[]>([]);
  const [products, setProducts] = useState<any[]>([]);
  const [warehouses, setWarehouses] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState('');
  const [deptFilter, setDeptFilter] = useState('');
  const [toast, setToast] = useState<{ msg: string; ok: boolean } | null>(null);

  const [isCreateOpen, setIsCreateOpen] = useState(false);
  const [isDetailOpen, setIsDetailOpen] = useState(false);
  const [isConvertOpen, setIsConvertOpen] = useState(false);
  const [selectedPR, setSelectedPR] = useState<any>(null);
  const [submitting, setSubmitting] = useState(false);

  const [formData, setFormData] = useState({
    pr_number: '',
    request_date: new Date().toISOString().split('T')[0],
    required_date: new Date(Date.now() + 3 * 86400000).toISOString().split('T')[0],
    department: 'Restoran & Dapur',
    requester_name: '',
    warehouse_id: '',
    priority: 'Normal',
    supplier_suggestion: '',
    notes: '',
    lines: [{ product_id: '', qty_requested: 1, estimated_unit_cost: 0, notes: '' }],
  });

  const [convertForm, setConvertForm] = useState({
    supplier_name: '',
    supplier_contact: '',
    expected_date: new Date(Date.now() + 3 * 86400000).toISOString().split('T')[0],
    notes: '',
  });

  const notify = (msg: string, ok = true) => {
    setToast({ msg, ok });
    setTimeout(() => setToast(null), 3500);
  };

  const loadData = useCallback(async () => {
    setLoading(true);
    try {
      const [prRes, pRes, wRes] = await Promise.all([
        api.get('/inventory/purchase-requests'),
        api.get('/inventory/products'),
        api.get('/inventory/warehouses'),
      ]);
      setItems(Array.isArray(prRes) ? prRes : prRes?.data || []);
      setProducts(Array.isArray(pRes) ? pRes : pRes?.data || []);
      setWarehouses(Array.isArray(wRes) ? wRes : wRes?.data || []);
    } catch (e: any) {
      notify(e?.message || 'Gagal memuat Purchase Request', false);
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
        it.pr_number?.toLowerCase().includes(q) ||
        it.department?.toLowerCase().includes(q) ||
        it.requester_name?.toLowerCase().includes(q) ||
        it.supplier_suggestion?.toLowerCase().includes(q);
      const matchS = !statusFilter || it.status === statusFilter;
      const matchD = !deptFilter || it.department === deptFilter;
      return matchQ && matchS && matchD;
    });
  }, [items, search, statusFilter, deptFilter]);

  const kpis = useMemo(() => ({
    total: items.length,
    submitted: items.filter((i) => i.status === 'Submitted').length,
    approved: items.filter((i) => i.status === 'Approved').length,
    converted: items.filter((i) => i.status === 'Converted_PO').length,
  }), [items]);

  const handleOpenAdd = () => {
    const firstProd = products[0];
    setFormData({
      pr_number: '',
      request_date: new Date().toISOString().split('T')[0],
      required_date: new Date(Date.now() + 3 * 86400000).toISOString().split('T')[0],
      department: 'Restoran & Dapur',
      requester_name: '',
      warehouse_id: warehouses[0]?.id || '',
      priority: 'Normal',
      supplier_suggestion: '',
      notes: '',
      lines: [
        {
          product_id: firstProd?.id || '',
          qty_requested: 10,
          estimated_unit_cost: Number(firstProd?.buy_price || firstProd?.cost_price || 0),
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
          estimated_unit_cost: Number(firstProd?.buy_price || firstProd?.cost_price || 0),
          notes: '',
        },
      ],
    }));
  };

  const handleRemoveLine = (idx: number) => {
    setFormData((prev) => ({
      ...prev,
      lines: prev.lines.filter((_, i) => i !== idx),
    }));
  };

  const handleLineChange = (idx: number, field: string, value: any) => {
    setFormData((prev) => {
      const next = [...prev.lines];
      next[idx] = { ...next[idx], [field]: value };
      if (field === 'product_id') {
        const prod = products.find((p) => p.id === value);
        if (prod) {
          next[idx].estimated_unit_cost = Number(prod.buy_price || prod.cost_price || 0);
        }
      }
      return { ...prev, lines: next };
    });
  };

  const estTotal = useMemo(
    () => formData.lines.reduce((s, l) => s + (Number(l.qty_requested) || 0) * (Number(l.estimated_unit_cost) || 0), 0),
    [formData.lines]
  );

  const handleCreate = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!formData.warehouse_id || !formData.department) {
      notify('Departemen dan Gudang Penerima wajib diisi', false);
      return;
    }
    const validLines = formData.lines.filter((l) => l.product_id && Number(l.qty_requested) > 0);
    if (validLines.length === 0) {
      notify('Minimal 1 item produk dengan qty > 0', false);
      return;
    }
    setSubmitting(true);
    try {
      await api.post('/inventory/purchase-requests', {
        ...formData,
        pr_number: formData.pr_number.trim() || undefined,
        lines: validLines,
      });
      notify('Purchase Request berhasil dibuat');
      setIsCreateOpen(false);
      loadData();
    } catch (err: any) {
      notify(err?.message || 'Gagal membuat PR', false);
    } finally {
      setSubmitting(false);
    }
  };

  const handleAction = async (id: string, action: 'submit' | 'approve' | 'reject') => {
    try {
      await api.post(`/inventory/purchase-requests/${id}/${action}`, {});
      notify(
        action === 'submit'
          ? 'PR diajukan untuk approval'
          : action === 'approve'
          ? 'PR disetujui'
          : 'PR ditolak'
      );
      setIsDetailOpen(false);
      loadData();
    } catch (err: any) {
      notify(err?.message || `Gagal ${action} PR`, false);
    }
  };

  const handleDelete = async (id: string) => {
    if (!confirm('Hapus Purchase Request ini?')) return;
    try {
      await api.delete(`/inventory/purchase-requests/${id}`);
      notify('PR berhasil dihapus');
      loadData();
    } catch (err: any) {
      notify(err?.message || 'Gagal menghapus PR', false);
    }
  };

  const handleOpenConvert = (pr: any) => {
    setSelectedPR(pr);
    setConvertForm({
      supplier_name: pr.supplier_suggestion || '',
      supplier_contact: '',
      expected_date: pr.required_date || new Date(Date.now() + 3 * 86400000).toISOString().split('T')[0],
      notes: `Konversi dari ${pr.pr_number} (${pr.department})`,
    });
    setIsConvertOpen(true);
  };

  const handleConvertPO = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedPR || !convertForm.supplier_name.trim()) {
      notify('Nama Supplier wajib diisi', false);
      return;
    }
    setSubmitting(true);
    try {
      const res = await api.post(`/inventory/purchase-requests/${selectedPR.id}/convert-to-po`, convertForm);
      notify(res?.message || `Berhasil dikonversi menjadi ${res?.data?.po_number || 'PO baru'}`);
      setIsConvertOpen(false);
      setIsDetailOpen(false);
      loadData();
    } catch (err: any) {
      notify(err?.message || 'Gagal konversi PR ke PO', false);
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="erp-page">
      <LoadingOverlay loading={loading} text="Memuat Purchase Request..." />
      {toast && (
        <div className={`erp-toast ${toast.ok ? 'success' : 'error'}`} style={{ position: 'fixed', top: 20, right: 20, zIndex: 9999 }}>
          {toast.ok ? <CheckCircle size={15} /> : <AlertCircle size={15} />} {toast.msg}
        </div>
      )}

      <div className="erp-topbar">
        <div>
          <div className="erp-topbar-title">Purchase Request (Permintaan Pembelian)</div>
          <div className="erp-topbar-sub">Pengajuan kebutuhan pengadaan dari departemen / outlet sebelum diterbitkan Purchase Order (PO)</div>
        </div>
        <div>
          <button className="erp-btn primary" onClick={handleOpenAdd}>
            <Plus size={14} /> Buat PR Baru
          </button>
        </div>
      </div>

      <div className="erp-scroll">
        {/* KPI SUMMARY */}
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(4, 1fr)', gap: 14, marginBottom: 16 }}>
          <div className="erp-card" style={{ padding: 14 }}>
            <div style={{ fontSize: 11, color: 'var(--text-faint)' }}>Total Dokumen PR</div>
            <div style={{ fontSize: 22, fontWeight: 800, color: '#1e293b', marginTop: 4 }}>{kpis.total}</div>
          </div>
          <div className="erp-card" style={{ padding: 14 }}>
            <div style={{ fontSize: 11, color: '#b45309' }}>Menunggu Approval</div>
            <div style={{ fontSize: 22, fontWeight: 800, color: '#d97706', marginTop: 4 }}>{kpis.submitted}</div>
          </div>
          <div className="erp-card" style={{ padding: 14 }}>
            <div style={{ fontSize: 11, color: '#1d4ed8' }}>Disetujui (Siap PO)</div>
            <div style={{ fontSize: 22, fontWeight: 800, color: '#2563eb', marginTop: 4 }}>{kpis.approved}</div>
          </div>
          <div className="erp-card" style={{ padding: 14 }}>
            <div style={{ fontSize: 11, color: '#15803d' }}>Sudah Dikonversi PO</div>
            <div style={{ fontSize: 22, fontWeight: 800, color: '#16a34a', marginTop: 4 }}>{kpis.converted}</div>
          </div>
        </div>

        {/* FILTER BAR */}
        <div className="erp-card" style={{ padding: '12px 16px', marginBottom: 16, display: 'flex', gap: 10, alignItems: 'center', flexWrap: 'wrap' }}>
          <div style={{ position: 'relative', flex: 1, minWidth: 240 }}>
            <Search size={14} style={{ position: 'absolute', left: 10, top: '50%', transform: 'translateY(-50%)', color: '#94a3b8' }} />
            <input
              className="erp-input"
              style={{ paddingLeft: 32, width: '100%' }}
              placeholder="Cari nomor PR, departemen, pemohon, vendor..."
              value={search}
              onChange={(e) => setSearch(e.target.value)}
            />
          </div>
          <select className="erp-input" style={{ width: 170 }} value={deptFilter} onChange={(e) => setDeptFilter(e.target.value)}>
            <option value="">Semua Departemen</option>
            {DEPARTMENTS.map((d) => (
              <option key={d} value={d}>{d}</option>
            ))}
          </select>
          <select className="erp-input" style={{ width: 170 }} value={statusFilter} onChange={(e) => setStatusFilter(e.target.value)}>
            <option value="">Semua Status</option>
            <option value="Draft">Draft</option>
            <option value="Submitted">Menunggu Approval</option>
            <option value="Approved">Disetujui</option>
            <option value="Converted_PO">Sudah Jadi PO</option>
            <option value="Rejected">Ditolak</option>
          </select>
        </div>

        {/* TABLE */}
        <div className="erp-card" style={{ overflow: 'hidden' }}>
          <table className="erp-table">
            <thead>
              <tr>
                <th>Nomor PR</th>
                <th>Tanggal</th>
                <th>Departemen & Pemohon</th>
                <th>Gudang Tujuan</th>
                <th>Prioritas</th>
                <th style={{ textAlign: 'right' }}>Estimasi Nilai</th>
                <th>Ref. PO</th>
                <th style={{ textAlign: 'center' }}>Status</th>
                <th style={{ textAlign: 'center', width: 170 }}>Aksi</th>
              </tr>
            </thead>
            <tbody>
              {filtered.length === 0 ? (
                <tr>
                  <td colSpan={9} style={{ textAlign: 'center', padding: 40, color: '#94a3b8' }}>
                    <ClipboardList size={34} style={{ margin: '0 auto 8px', opacity: 0.4 }} />
                    <div>Belum ada data Purchase Request</div>
                  </td>
                </tr>
              ) : (
                filtered.map((r) => {
                  const st = STATUS_STYLE[r.status] || STATUS_STYLE.Draft;
                  const prStyle = PRIORITY_STYLE[r.priority] || PRIORITY_STYLE.Normal;
                  return (
                    <tr key={r.id}>
                      <td style={{ fontFamily: 'monospace', fontWeight: 700, color: '#2563eb' }}>{r.pr_number}</td>
                      <td style={{ fontSize: 12 }}>
                        <div>{r.request_date ? new Date(r.request_date).toLocaleDateString('id-ID') : '-'}</div>
                        {r.required_date && <div style={{ fontSize: 10, color: '#64748b' }}>Butuh: {new Date(r.required_date).toLocaleDateString('id-ID')}</div>}
                      </td>
                      <td>
                        <div style={{ fontWeight: 600, fontSize: 12 }}>{r.department}</div>
                        <div style={{ fontSize: 11, color: '#64748b' }}>{r.requester_name}</div>
                      </td>
                      <td style={{ fontSize: 12 }}>
                        <div style={{ display: 'flex', alignItems: 'center', gap: 4 }}>
                          <Warehouse size={12} color="#64748b" />
                          {r.warehouse_name}
                        </div>
                      </td>
                      <td>
                        <span style={{ padding: '2px 8px', borderRadius: 6, fontSize: 10, fontWeight: 700, background: prStyle.bg, color: prStyle.color }}>
                          {r.priority}
                        </span>
                      </td>
                      <td style={{ textAlign: 'right', fontFamily: 'monospace', fontWeight: 700, color: '#0f766e' }}>
                        {fmtRp(r.estimated_total || 0)}
                      </td>
                      <td style={{ fontFamily: 'monospace', fontSize: 11, color: '#15803d', fontWeight: 600 }}>
                        {r.po_number || '-'}
                      </td>
                      <td style={{ textAlign: 'center' }}>
                        <span style={{ padding: '2px 8px', borderRadius: 10, fontSize: 10, fontWeight: 700, background: st.bg, color: st.color }}>
                          {st.label}
                        </span>
                      </td>
                      <td style={{ textAlign: 'center' }}>
                        <div style={{ display: 'flex', gap: 4, justifyContent: 'center' }}>
                          <button className="erp-btn icon-only" style={{ padding: 5 }} title="Detail Item" onClick={() => { setSelectedPR(r); setIsDetailOpen(true); }}>
                            <Eye size={13} />
                          </button>
                          {r.status === 'Draft' && (
                            <button className="erp-btn icon-only" style={{ padding: 5, color: '#d97706' }} title="Ajukan (Submit)" onClick={() => handleAction(r.id, 'submit')}>
                              <Send size={13} />
                            </button>
                          )}
                          {canApprove && (r.status === 'Draft' || r.status === 'Submitted') && (
                            <>
                              <button className="erp-btn icon-only" style={{ padding: 5, color: '#16a34a' }} title="Setujui PR" onClick={() => handleAction(r.id, 'approve')}>
                                <Check size={13} />
                              </button>
                              <button className="erp-btn icon-only" style={{ padding: 5, color: '#dc2626' }} title="Tolak PR" onClick={() => handleAction(r.id, 'reject')}>
                                <XCircle size={13} />
                              </button>
                            </>
                          )}
                          {r.status === 'Approved' && (
                            <button className="erp-btn icon-only" style={{ padding: 5, color: '#2563eb' }} title="Konversi menjadi PO" onClick={() => handleOpenConvert(r)}>
                              <ArrowRightLeft size={13} />
                            </button>
                          )}
                          {(r.status === 'Draft' || r.status === 'Rejected') && (
                            <button className="erp-btn icon-only" style={{ padding: 5, color: '#dc2626' }} title="Hapus PR" onClick={() => handleDelete(r.id)}>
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
          <div className="erp-modal" style={{ maxWidth: 820, width: '95%' }}>
            <div className="erp-modal-header" style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
              <div style={{ fontWeight: 700, fontSize: 16 }}>Buat Purchase Request Baru</div>
              <button className="erp-btn icon-only" onClick={() => setIsCreateOpen(false)}><X size={16} /></button>
            </div>
            <form onSubmit={handleCreate}>
              <div className="erp-modal-body" style={{ padding: 20, maxHeight: '72vh', overflowY: 'auto' }}>
                <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr 1fr', gap: 12 }}>
                  <div>
                    <label className="erp-label">Departemen Pemohon *</label>
                    <select className="erp-input" style={{ width: '100%' }} value={formData.department} onChange={(e) => setFormData({ ...formData, department: e.target.value })}>
                      {DEPARTMENTS.map((d) => <option key={d} value={d}>{d}</option>)}
                    </select>
                  </div>
                  <div>
                    <label className="erp-label">Gudang Penerima *</label>
                    <select className="erp-input" style={{ width: '100%' }} value={formData.warehouse_id} onChange={(e) => setFormData({ ...formData, warehouse_id: e.target.value })} required>
                      <option value="">-- Pilih Gudang --</option>
                      {warehouses.map((w) => <option key={w.id} value={w.id}>{w.code} - {w.name}</option>)}
                    </select>
                  </div>
                  <div>
                    <label className="erp-label">Prioritas</label>
                    <select className="erp-input" style={{ width: '100%' }} value={formData.priority} onChange={(e) => setFormData({ ...formData, priority: e.target.value })}>
                      <option value="Low">Low</option>
                      <option value="Normal">Normal</option>
                      <option value="High">High</option>
                      <option value="Urgent">Urgent</option>
                    </select>
                  </div>
                  <div>
                    <label className="erp-label">Tanggal Request *</label>
                    <input type="date" className="erp-input" style={{ width: '100%' }} value={formData.request_date} onChange={(e) => setFormData({ ...formData, request_date: e.target.value })} required />
                  </div>
                  <div>
                    <label className="erp-label">Tanggal Dibutuhkan</label>
                    <input type="date" className="erp-input" style={{ width: '100%' }} value={formData.required_date} onChange={(e) => setFormData({ ...formData, required_date: e.target.value })} />
                  </div>
                  <div>
                    <label className="erp-label">Nama Pemohon</label>
                    <input type="text" className="erp-input" style={{ width: '100%' }} placeholder="Chef / Supervisor..." value={formData.requester_name} onChange={(e) => setFormData({ ...formData, requester_name: e.target.value })} />
                  </div>
                </div>

                <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 12, marginTop: 12 }}>
                  <div>
                    <label className="erp-label">Rekomendasi Supplier (Opsional)</label>
                    <input type="text" className="erp-input" style={{ width: '100%' }} placeholder="Nama Vendor..." value={formData.supplier_suggestion} onChange={(e) => setFormData({ ...formData, supplier_suggestion: e.target.value })} />
                  </div>
                  <div>
                    <label className="erp-label">Nomor PR (Kosongkan untuk Auto)</label>
                    <input type="text" className="erp-input" style={{ width: '100%' }} placeholder="Auto: PR-2026-XXXX" value={formData.pr_number} onChange={(e) => setFormData({ ...formData, pr_number: e.target.value })} />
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
                        <th style={{ width: 95 }}>Qty</th>
                        <th style={{ width: 145 }}>Est. Harga Satuan</th>
                        <th style={{ width: 135, textAlign: 'right' }}>Subtotal</th>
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
                            <input type="number" className="erp-input" min="0" value={line.estimated_unit_cost} onChange={(e) => handleLineChange(idx, 'estimated_unit_cost', Number(e.target.value))} />
                          </td>
                          <td style={{ textAlign: 'right', fontFamily: 'monospace', fontWeight: 600 }}>
                            {fmtRp((Number(line.qty_requested) || 0) * (Number(line.estimated_unit_cost) || 0))}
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
                  <div style={{ textAlign: 'right', marginTop: 10, fontWeight: 700, fontSize: 14 }}>
                    Estimasi Total: <span style={{ color: '#0f766e', fontFamily: 'monospace' }}>{fmtRp(estTotal)}</span>
                  </div>
                </div>

                <div style={{ marginTop: 12 }}>
                  <label className="erp-label">Catatan Kebutuhan</label>
                  <textarea className="erp-input" rows={2} style={{ width: '100%' }} value={formData.notes} onChange={(e) => setFormData({ ...formData, notes: e.target.value })} placeholder="Alasan pengadaan / keperluan event..." />
                </div>
              </div>
              <div className="erp-modal-footer" style={{ display: 'flex', justifyContent: 'flex-end', gap: 8, padding: '12px 20px' }}>
                <button type="button" className="erp-btn secondary" onClick={() => setIsCreateOpen(false)}>Batal</button>
                <button type="submit" className="erp-btn primary" disabled={submitting}>
                  {submitting ? 'Menyimpan...' : 'Simpan Purchase Request'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* DETAIL MODAL */}
      {isDetailOpen && selectedPR && (
        <div className="erp-modal-overlay">
          <div className="erp-modal" style={{ maxWidth: 680, width: '92%' }}>
            <div className="erp-modal-header" style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
              <div style={{ fontWeight: 700, fontSize: 16 }}>Detail Purchase Request: {selectedPR.pr_number}</div>
              <button className="erp-btn icon-only" onClick={() => setIsDetailOpen(false)}><X size={16} /></button>
            </div>
            <div className="erp-modal-body" style={{ padding: 20 }}>
              <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 10, marginBottom: 14, fontSize: 12 }}>
                <div><strong>Departemen:</strong> {selectedPR.department}</div>
                <div><strong>Pemohon:</strong> {selectedPR.requester_name}</div>
                <div><strong>Gudang Tujuan:</strong> {selectedPR.warehouse_name}</div>
                <div><strong>Prioritas:</strong> {selectedPR.priority}</div>
                <div><strong>Status:</strong> {(STATUS_STYLE[selectedPR.status] || {}).label || selectedPR.status}</div>
                <div><strong>Ref PO:</strong> {selectedPR.po_number || '-'}</div>
              </div>
              {selectedPR.notes && <div style={{ fontSize: 12, color: '#475569', background: '#f8fafc', padding: 10, borderRadius: 6, marginBottom: 14 }}>{selectedPR.notes}</div>}
              <table className="erp-table" style={{ fontSize: 12 }}>
                <thead>
                  <tr>
                    <th>Produk</th>
                    <th style={{ textAlign: 'right' }}>Qty</th>
                    <th style={{ textAlign: 'right' }}>Est. Harga</th>
                    <th style={{ textAlign: 'right' }}>Subtotal</th>
                  </tr>
                </thead>
                <tbody>
                  {(selectedPR.lines || []).map((l: any, i: number) => (
                    <tr key={i}>
                      <td>
                        <div style={{ fontWeight: 600 }}>{l.product_name}</div>
                        <div style={{ fontSize: 10, color: '#64748b', fontFamily: 'monospace' }}>{l.product_sku}</div>
                      </td>
                      <td style={{ textAlign: 'right', fontWeight: 600 }}>{fmt(l.qty_requested)}</td>
                      <td style={{ textAlign: 'right', fontFamily: 'monospace' }}>{fmtRp(l.estimated_unit_cost || 0)}</td>
                      <td style={{ textAlign: 'right', fontFamily: 'monospace', fontWeight: 700 }}>{fmtRp(l.total_estimated_cost || 0)}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
              <div style={{ textAlign: 'right', marginTop: 12, fontSize: 15, fontWeight: 700 }}>
                Estimasi Total: <span style={{ color: '#0f766e', fontFamily: 'monospace' }}>{fmtRp(selectedPR.estimated_total || 0)}</span>
              </div>
            </div>
            <div className="erp-modal-footer" style={{ display: 'flex', justifyContent: 'space-between', padding: '12px 20px' }}>
              <div style={{ display: 'flex', gap: 8 }}>
                {selectedPR.status === 'Draft' && (
                  <button className="erp-btn primary" onClick={() => handleAction(selectedPR.id, 'submit')}><Send size={13} /> Ajukan PR</button>
                )}
                {canApprove && (selectedPR.status === 'Draft' || selectedPR.status === 'Submitted') && (
                  <>
                    <button className="erp-btn primary" onClick={() => handleAction(selectedPR.id, 'approve')}><Check size={13} /> Setujui PR</button>
                    <button className="erp-btn danger" onClick={() => handleAction(selectedPR.id, 'reject')}><XCircle size={13} /> Tolak</button>
                  </>
                )}
                {selectedPR.status === 'Approved' && (
                  <button className="erp-btn primary" onClick={() => handleOpenConvert(selectedPR)}><ArrowRightLeft size={13} /> Konversi ke PO</button>
                )}
              </div>
              <button className="erp-btn secondary" onClick={() => setIsDetailOpen(false)}>Tutup</button>
            </div>
          </div>
        </div>
      )}

      {/* CONVERT TO PO MODAL */}
      {isConvertOpen && selectedPR && (
        <div className="erp-modal-overlay">
          <div className="erp-modal" style={{ maxWidth: 480, width: '92%' }}>
            <div className="erp-modal-header" style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
              <div style={{ fontWeight: 700, fontSize: 16 }}>Konversi {selectedPR.pr_number} ke Purchase Order</div>
              <button className="erp-btn icon-only" onClick={() => setIsConvertOpen(false)}><X size={16} /></button>
            </div>
            <form onSubmit={handleConvertPO}>
              <div className="erp-modal-body" style={{ padding: 20, display: 'flex', flexDirection: 'column', gap: 12 }}>
                <div>
                  <label className="erp-label">Nama Supplier / Vendor *</label>
                  <input className="erp-input" style={{ width: '100%' }} value={convertForm.supplier_name} onChange={(e) => setConvertForm({ ...convertForm, supplier_name: e.target.value })} required />
                </div>
                <div>
                  <label className="erp-label">Kontak Supplier</label>
                  <input className="erp-input" style={{ width: '100%' }} value={convertForm.supplier_contact} onChange={(e) => setConvertForm({ ...convertForm, supplier_contact: e.target.value })} />
                </div>
                <div>
                  <label className="erp-label">Estimasi Tanggal Tiba</label>
                  <input type="date" className="erp-input" style={{ width: '100%' }} value={convertForm.expected_date} onChange={(e) => setConvertForm({ ...convertForm, expected_date: e.target.value })} />
                </div>
                <div>
                  <label className="erp-label">Catatan PO</label>
                  <textarea className="erp-input" rows={2} style={{ width: '100%' }} value={convertForm.notes} onChange={(e) => setConvertForm({ ...convertForm, notes: e.target.value })} />
                </div>
              </div>
              <div className="erp-modal-footer" style={{ display: 'flex', justifyContent: 'flex-end', gap: 8, padding: '12px 20px' }}>
                <button type="button" className="erp-btn secondary" onClick={() => setIsConvertOpen(false)}>Batal</button>
                <button type="submit" className="erp-btn primary" disabled={submitting}>
                  {submitting ? 'Memproses...' : 'Terbitkan Purchase Order'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}

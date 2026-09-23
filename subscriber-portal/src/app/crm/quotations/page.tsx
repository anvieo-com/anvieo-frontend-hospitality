'use client';

import React, { useState, useEffect, useCallback } from 'react';
import { api } from '@/lib/api';
import { usePerm } from '@/components/PermissionGate';
import LoadingOverlay from '@/components/LoadingOverlay';
import {
  FileText, Search, Plus, RefreshCw, Trash2, Send, CheckCircle2, XCircle,
  Clock, ChevronLeft, ChevronRight, Edit, Download, X, PlusCircle, Trash
} from 'lucide-react';
import { useToast } from '@/components/ToastProvider';

const fmt = (n: number | string) => new Intl.NumberFormat('id-ID', { minimumFractionDigits: 0 }).format(Number(n) || 0);
const formatIDR = (num: number) => new Intl.NumberFormat('id-ID', { style: 'currency', currency: 'IDR', maximumFractionDigits: 0 }).format(num || 0);
const fmtDate = (s?: string | null) =>
  s ? new Date(s).toLocaleDateString('id-ID', { day: 'numeric', month: 'short', year: 'numeric' }) : '-';

interface QuotationLineItem {
  product_name: string;
  description?: string;
  quantity: number;
  unit_price: number;
  line_total: number;
}

interface Quotation {
  id: string;
  quotation_number: string;
  status: string;
  subtotal: number;
  discount_amount: number;
  tax_amount: number;
  total_amount: number;
  valid_until?: string;
  contact_id?: string;
  contact_name?: string;
  company_id?: string;
  company_name?: string;
  opportunity_id?: string;
  opportunity_name?: string;
  terms_conditions?: string;
  created_at?: string;
}

const STATUS_BADGES: Record<string, { bg: string; color: string; label: string }> = {
  draft: { bg: '#f1f5f9', color: '#475569', label: 'Draft' },
  sent: { bg: '#dbeafe', color: '#2563eb', label: 'Terkirim' },
  accepted: { bg: '#d1fae5', color: '#059669', label: 'Diterima' },
  rejected: { bg: '#fee2e2', color: '#dc2626', label: 'Ditolak' },
  expired: { bg: '#fef3c7', color: '#d97706', label: 'Kedaluwarsa' },
  cancelled: { bg: '#f1f5f9', color: '#64748b', label: 'Dibatalkan' },
};

export default function QuotationsPage() {
  const { canCreate, canDelete, canRead } = usePerm('/crm/quotations');

  const [quotations, setQuotations] = useState<Quotation[]>([]);
  const [opportunities, setOpportunities] = useState<any[]>([]);
  const [companies, setCompanies] = useState<any[]>([]);
  const [contacts, setContacts] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState('');
  const [searchInput, setSearchInput] = useState('');
  const [statusFilter, setStatusFilter] = useState('');
  const [page, setPage] = useState(1);
  const [total, setTotal] = useState(0);
  const [totalPages, setTotalPages] = useState(1);

  // Modals & Drawers
  const [isFormOpen, setIsFormOpen] = useState(false);
  const [deleteTarget, setDeleteTarget] = useState<Quotation | null>(null);
  const [editingQuo, setEditingQuo] = useState<Quotation | null>(null);

  // Form State
  const [formData, setFormData] = useState({
    quotation_number: '',
    opportunity_id: '',
    company_id: '',
    contact_id: '',
    valid_until: '',
    terms_conditions: '',
    status: 'draft',
    tax_percent: 11,
    discount_amount: 0,
    lines: [
      { product_name: '', description: '', quantity: 1, unit_price: 0, line_total: 0 }
    ] as QuotationLineItem[],
  });
  const [formSaving, setFormSaving] = useState(false);

  const { showToast } = useToast();
  const notify = (msg: string, ok = true) => showToast(msg, ok ? 'success' : 'error');
const fetchData = useCallback(async () => {
    setLoading(true);
    try {
      const params = new URLSearchParams();
      params.set('page', String(page));
      params.set('limit', '20');
      if (search) params.set('search', search);
      if (statusFilter) params.set('status', statusFilter);
      const res = await api.get(`/crm/quotations?${params.toString()}`);
      setQuotations(res.data || []);
      setTotal(res.total || 0);
      setTotalPages(res.total_pages || 1);
    } catch (e: any) { notify(e?.message || 'Gagal memuat data quotation', false); }
    finally { setLoading(false); }
  }, [page, search, statusFilter]);

  useEffect(() => { fetchData(); }, [fetchData]);

  useEffect(() => {
    api.get('/crm/opportunities?limit=100').then(r => setOpportunities(r.data || [])).catch(() => {});
    api.get('/crm/companies?limit=100').then(r => setCompanies(r.data || [])).catch(() => {});
    api.get('/crm/contacts?limit=100').then(r => setContacts(r.data || [])).catch(() => {});
  }, []);

  const summary = {
    total,
    draft: quotations.filter((q) => q.status === 'draft').length,
    sent: quotations.filter((q) => q.status === 'sent').length,
    accepted: quotations.filter((q) => q.status === 'accepted').length,
    value: quotations.reduce((s, q) => s + Number(q.total_amount || 0), 0),
  };

  const calculateTotals = (lines: QuotationLineItem[], discount: number, taxPct: number) => {
    const subtotal = lines.reduce((acc, l) => acc + (Number(l.quantity) * Number(l.unit_price) || 0), 0);
    const taxable = Math.max(0, subtotal - discount);
    const tax = Math.round(taxable * (taxPct / 100));
    const total = taxable + tax;
    return { subtotal, tax, total };
  };

  const openCreateModal = () => {
    setEditingQuo(null);
    const num = `QUO/${new Date().getFullYear()}/${String(new Date().getMonth() + 1).padStart(2, '0')}/${String(Math.floor(Math.random() * 9000) + 1000)}`;
    setFormData({
      quotation_number: num,
      opportunity_id: '',
      company_id: '',
      contact_id: '',
      valid_until: new Date(Date.now() + 30 * 86400000).toISOString().slice(0, 10),
      terms_conditions: 'Pembayaran DP 50%, pelunasan 50% setelah serah terima. Penawaran berlaku 30 hari.',
      status: 'draft',
      tax_percent: 11,
      discount_amount: 0,
      lines: [{ product_name: '', description: '', quantity: 1, unit_price: 0, line_total: 0 }],
    });
    setIsFormOpen(true);
  };

  const openEditModal = (q: Quotation) => {
    setEditingQuo(q);
    setFormData({
      quotation_number: q.quotation_number || '',
      opportunity_id: q.opportunity_id || '',
      company_id: q.company_id || '',
      contact_id: q.contact_id || '',
      valid_until: q.valid_until || '',
      terms_conditions: q.terms_conditions || '',
      status: q.status || 'draft',
      tax_percent: 11,
      discount_amount: Number(q.discount_amount) || 0,
      lines: [{ product_name: 'Penawaran Layanan', description: '', quantity: 1, unit_price: Number(q.subtotal) || 0, line_total: Number(q.subtotal) || 0 }],
    });
    setIsFormOpen(true);
  };

  const handleLineChange = (index: number, field: string, value: any) => {
    const updated = [...formData.lines];
    updated[index] = { ...updated[index], [field]: value };
    const qty = Number(updated[index].quantity) || 0;
    const price = Number(updated[index].unit_price) || 0;
    updated[index].line_total = qty * price;
    setFormData({ ...formData, lines: updated });
  };

  const addLine = () => {
    setFormData({
      ...formData,
      lines: [...formData.lines, { product_name: '', description: '', quantity: 1, unit_price: 0, line_total: 0 }]
    });
  };

  const removeLine = (index: number) => {
    if (formData.lines.length <= 1) return;
    setFormData({
      ...formData,
      lines: formData.lines.filter((_, i) => i !== index)
    });
  };

  const handleSaveQuotation = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!formData.quotation_number.trim()) return notify('Nomor quotation wajib diisi', false);
    setFormSaving(true);
    try {
      const { subtotal, tax, total } = calculateTotals(formData.lines, formData.discount_amount, formData.tax_percent);
      const payload = {
        quotation_number: formData.quotation_number,
        opportunity_id: formData.opportunity_id || undefined,
        company_id: formData.company_id || undefined,
        contact_id: formData.contact_id || undefined,
        valid_until: formData.valid_until || undefined,
        terms_conditions: formData.terms_conditions,
        status: formData.status,
        subtotal,
        discount_amount: Number(formData.discount_amount) || 0,
        tax_amount: tax,
        total_amount: total,
        lines: formData.lines.map(l => ({
          product_name: l.product_name,
          description: l.description,
          quantity: Number(l.quantity) || 1,
          unit_price: Number(l.unit_price) || 0,
          line_total: (Number(l.quantity) || 1) * (Number(l.unit_price) || 0),
        })),
      };

      if (editingQuo) {
        await api.put(`/crm/quotations/${editingQuo.id}`, payload);
        notify('Quotation berhasil diperbarui');
      } else {
        await api.post('/crm/quotations', payload);
        notify('Quotation baru berhasil dibuat');
      }
      setIsFormOpen(false);
      fetchData();
    } catch (err: any) {
      notify(err?.message || 'Gagal menyimpan quotation', false);
    } finally {
      setFormSaving(false);
    }
  };

  const handleStatusChange = async (id: string, newStatus: string) => {
    try {
      await api.patch(`/crm/quotations/${id}/status`, { status: newStatus });
      notify(`Status quotation berhasil diubah ke ${newStatus}`);
      fetchData();
    } catch (e: any) {
      notify(e?.message || 'Gagal memperbarui status', false);
    }
  };

  const handleDelete = async () => {
    if (!deleteTarget) return;
    try {
      await api.delete(`/crm/quotations/${deleteTarget.id}`);
      notify('Quotation berhasil dihapus');
      setDeleteTarget(null);
      fetchData();
    } catch (e: any) { notify(e?.message || 'Gagal menghapus quotation', false); }
  };

  const handleExport = () => {
    try {
      const header = 'No Quotation,Perusahaan,Status,Subtotal,Diskon,Pajak,Total,Berlaku Hingga,Dibuat\n';
      const csv = quotations.map(q =>
        [q.quotation_number, q.company_name, q.status, q.subtotal, q.discount_amount, q.tax_amount, q.total_amount, q.valid_until, q.created_at]
          .map(v => `"${String(v ?? '').replace(/"/g, '""')}"`).join(',')
      ).join('\n');
      const blob = new Blob(['\ufeff' + header + csv], { type: 'text/csv;charset=utf-8' });
      const a = document.createElement('a');
      a.href = URL.createObjectURL(blob);
      a.download = `Quotations_${new Date().toISOString().slice(0, 10)}.csv`;
      a.click();
      URL.revokeObjectURL(a.href);
    } catch (e: any) { notify(e?.message || 'Gagal mengekspor', false); }
  };

  const { subtotal, tax, total: computedTotal } = calculateTotals(
    formData.lines,
    formData.discount_amount,
    formData.tax_percent
  );

  return (
    <div className="erp-page">
      <LoadingOverlay loading={loading} text="Memuat quotation..." />
      <div className="erp-topbar">
        <div>
          <div className="erp-topbar-title">Quotations</div>
          <div className="erp-topbar-sub">Surat penawaran harga & estimasi penjualan — {total} penawaran</div>
        </div>
        <div style={{ display: 'flex', gap: 8 }}>
          {canCreate && (
            <button className="erp-btn erp-btn-primary" onClick={openCreateModal}>
              <Plus size={14} /> Quotation Baru
            </button>
          )}
          <button className="erp-btn" onClick={handleExport}>
            <Download size={14} /> Export
          </button>
        </div>
      </div>

      <div className="erp-scroll">
        {/* SUMMARY CARDS */}
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(200px, 1fr))', gap: 12, marginBottom: 20 }}>
          {[
            { label: 'Total Quotation', value: fmt(summary.total), icon: FileText, color: '#2563eb', bg: '#dbeafe' },
            { label: 'Total Nilai Penawaran', value: formatIDR(summary.value), icon: CheckCircle2, color: '#059669', bg: '#d1fae5' },
            { label: 'Terkirim & Menunggu', value: fmt(summary.sent), icon: Clock, color: '#d97706', bg: '#fef3c7' },
            { label: 'Diterima (Closing)', value: fmt(summary.accepted), icon: CheckCircle2, color: '#7c3aed', bg: '#ede9fe' },
          ].map((card, i) => {
            const Icon = card.icon;
            return (
              <div key={i} className="erp-card" style={{ padding: 16, display: 'flex', alignItems: 'center', gap: 14 }}>
                <div style={{ width: 42, height: 42, borderRadius: 10, display: 'flex', alignItems: 'center', justifyContent: 'center', background: card.bg, color: card.color }} className="dark-keep-bg">
                  <Icon size={20} />
                </div>
                <div>
                  <div style={{ fontSize: 11, fontWeight: 600, color: 'var(--text-sub)', textTransform: 'uppercase', letterSpacing: '0.5px' }}>{card.label}</div>
                  <div style={{ fontSize: 18, fontWeight: 700, color: 'var(--text-main)' }}>{card.value}</div>
                </div>
              </div>
            );
          })}
        </div>

        {/* FILTER BAR */}
        <div className="erp-card" style={{ padding: 14, marginBottom: 16, display: 'flex', gap: 10, flexWrap: 'wrap', alignItems: 'center' }}>
          <div style={{ display: 'flex', gap: 6, flex: 1, minWidth: 240 }}>
            <input
              type="text"
              placeholder="Cari no quotation, perusahaan..."
              value={searchInput}
              onChange={(e) => setSearchInput(e.target.value)}
              onKeyDown={(e) => e.key === 'Enter' && (setPage(1), setSearch(searchInput))}
              className="erp-input"
            />
            <button className="erp-btn erp-btn-primary" onClick={() => { setPage(1); setSearch(searchInput); }}>
              <Search size={14} />
            </button>
          </div>

          <select
            value={statusFilter}
            onChange={(e) => { setStatusFilter(e.target.value); setPage(1); }}
            className="erp-select"
            style={{ width: 170 }}
          >
            <option value="">Semua Status</option>
            {Object.entries(STATUS_BADGES).map(([k, v]) => (
              <option key={k} value={k}>{v.label}</option>
            ))}
          </select>

          {(search || statusFilter) && (
            <button
              onClick={() => { setSearch(''); setSearchInput(''); setStatusFilter(''); setPage(1); }}
              className="erp-btn"
              title="Reset Filter"
            >
              <RefreshCw size={14} />
            </button>
          )}
        </div>

        {/* TABLE */}
        <div className="erp-card" style={{ overflow: 'hidden' }}>
          <div style={{ overflowX: 'auto' }}>
            <table className="erp-table">
              <thead>
                <tr>
                  <th>No Quotation</th>
                  <th>Perusahaan / Pelanggan</th>
                  <th>Status</th>
                  <th style={{ textAlign: 'right' }}>Total Penawaran</th>
                  <th>Masa Berlaku</th>
                  <th>Tanggal Buat</th>
                  <th style={{ textAlign: 'right', width: 160 }}>Aksi</th>
                </tr>
              </thead>
              <tbody>
                {quotations.length === 0 ? (
                  <tr>
                    <td colSpan={7} style={{ textAlign: 'center', padding: 36, color: 'var(--text-sub)' }}>
                      Tidak ada data penawaran.
                    </td>
                  </tr>
                ) : (
                  quotations.map((q) => {
                    const badge = STATUS_BADGES[q.status] || { bg: '#f1f5f9', color: '#475569', label: q.status };
                    return (
                      <tr key={q.id}>
                        <td>
                          <div style={{ fontWeight: 700, fontSize: 13, color: '#2563eb' }}>{q.quotation_number}</div>
                        </td>
                        <td>{q.company_name || q.contact_name || '-'}</td>
                        <td>
                          <span style={{ padding: '2px 8px', borderRadius: 10, fontSize: 10, fontWeight: 700, background: badge.bg, color: badge.color }} className="dark-keep-bg">
                            {badge.label}
                          </span>
                        </td>
                        <td style={{ textAlign: 'right', fontWeight: 700 }}>{formatIDR(q.total_amount)}</td>
                        <td style={{ fontSize: 12 }}>{fmtDate(q.valid_until)}</td>
                        <td style={{ fontSize: 12 }}>{fmtDate(q.created_at)}</td>
                        <td style={{ textAlign: 'right' }}>
                          <div style={{ display: 'inline-flex', gap: 4 }}>
                            {q.status === 'draft' && (
                              <button
                                className="erp-btn-icon"
                                title="Kirim Quotation"
                                style={{ color: '#2563eb' }}
                                onClick={() => handleStatusChange(q.id, 'sent')}
                              >
                                <Send size={14} />
                              </button>
                            )}
                            {q.status === 'sent' && (
                              <>
                                <button
                                  className="erp-btn-icon"
                                  title="Terima Quotation"
                                  style={{ color: '#16a34a' }}
                                  onClick={() => handleStatusChange(q.id, 'accepted')}
                                >
                                  <CheckCircle2 size={14} />
                                </button>
                                <button
                                  className="erp-btn-icon"
                                  title="Tolak Quotation"
                                  style={{ color: '#dc2626' }}
                                  onClick={() => handleStatusChange(q.id, 'rejected')}
                                >
                                  <XCircle size={14} />
                                </button>
                              </>
                            )}
                            <button
                              className="erp-btn-icon"
                              title="Edit Quotation"
                              onClick={() => openEditModal(q)}
                            >
                              <Edit size={14} />
                            </button>
                            {canDelete && (
                              <button
                                className="erp-btn-icon"
                                title="Hapus Quotation"
                                style={{ color: '#dc2626' }}
                                onClick={() => setDeleteTarget(q)}
                              >
                                <Trash2 size={14} />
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

          {/* PAGINATION */}
          {totalPages > 1 && (
            <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', padding: '12px 16px', borderTop: '1px solid var(--border)' }}>
              <span style={{ fontSize: 12, color: 'var(--text-sub)' }}>Halaman {page} dari {totalPages}</span>
              <div style={{ display: 'flex', gap: 6 }}>
                <button className="erp-btn erp-btn-icon" disabled={page <= 1} onClick={() => setPage(p => p - 1)}><ChevronLeft size={14} /></button>
                <button className="erp-btn erp-btn-icon" disabled={page >= totalPages} onClick={() => setPage(p => p + 1)}><ChevronRight size={14} /></button>
              </div>
            </div>
          )}
        </div>
      </div>

      {/* CREATE / EDIT DRAWER */}
      {isFormOpen && (
        <div className="erp-drawer-overlay" onClick={() => setIsFormOpen(false)}>
          <div className="erp-drawer" style={{ width: '65vw', minWidth: '65vw', maxWidth: '65vw' }} onClick={e => e.stopPropagation()}>
            <div className="erp-drawer-header">
              <div style={{ fontSize: 16, fontWeight: 700 }}>
                {editingQuo ? 'Edit Quotation' : 'Buat Quotation Baru'}
              </div>
              <button className="erp-btn-icon" onClick={() => setIsFormOpen(false)}><X size={16} /></button>
            </div>
            <form onSubmit={handleSaveQuotation} style={{ display: 'flex', flexDirection: 'column', flex: 1, minHeight: 0 }}>
              <div className="erp-drawer-body">
                <div style={{ display: 'flex', flexDirection: 'column', gap: 16 }}>
                  <div className="erp-form-row">
                    <div className="erp-field">
                      <label className="erp-label">No. Quotation *</label>
                      <input
                        className="erp-input"
                        value={formData.quotation_number}
                        onChange={e => setFormData({ ...formData, quotation_number: e.target.value })}
                        required
                      />
                    </div>
                    <div className="erp-field">
                      <label className="erp-label">Opportunity / Deal</label>
                      <select
                        className="erp-select"
                        value={formData.opportunity_id}
                        onChange={e => setFormData({ ...formData, opportunity_id: e.target.value })}
                      >
                        <option value="">Pilih Opportunity...</option>
                        {opportunities.map(o => (
                          <option key={o.id} value={o.id}>{o.name}</option>
                        ))}
                      </select>
                    </div>
                  </div>

                  <div className="erp-form-row">
                    <div className="erp-field">
                      <label className="erp-label">Perusahaan</label>
                      <select
                        className="erp-select"
                        value={formData.company_id}
                        onChange={e => setFormData({ ...formData, company_id: e.target.value })}
                      >
                        <option value="">Pilih Perusahaan...</option>
                        {companies.map(c => (
                          <option key={c.id} value={c.id}>{c.name}</option>
                        ))}
                      </select>
                    </div>
                    <div className="erp-field">
                      <label className="erp-label">Kontak Pelanggan</label>
                      <select
                        className="erp-select"
                        value={formData.contact_id}
                        onChange={e => setFormData({ ...formData, contact_id: e.target.value })}
                      >
                        <option value="">Pilih Kontak...</option>
                        {contacts.map(c => (
                          <option key={c.id} value={c.id}>{c.first_name} {c.last_name || ''}</option>
                        ))}
                      </select>
                    </div>
                    <div className="erp-field">
                      <label className="erp-label">Berlaku Hingga</label>
                      <input
                        type="date"
                        className="erp-input"
                        value={formData.valid_until}
                        onChange={e => setFormData({ ...formData, valid_until: e.target.value })}
                      />
                    </div>
                  </div>

                  {/* LINE ITEMS */}
                  <div style={{ marginTop: 8 }}>
                    <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 8 }}>
                      <div style={{ fontSize: 13, fontWeight: 700 }}>Rincian Item Penawaran</div>
                      <button type="button" className="erp-btn" style={{ fontSize: 12, padding: '4px 10px' }} onClick={addLine}>
                        <PlusCircle size={13} /> Tambah Baris
                      </button>
                    </div>

                    <table className="erp-table erp-table-compact" style={{ border: '1px solid var(--border)', borderRadius: 8 }}>
                      <thead>
                        <tr>
                          <th>Nama Produk / Layanan</th>
                          <th>Deskripsi</th>
                          <th style={{ width: 80, textAlign: 'center' }}>Qty</th>
                          <th style={{ width: 140, textAlign: 'right' }}>Harga Satuan</th>
                          <th style={{ width: 140, textAlign: 'right' }}>Subtotal</th>
                          <th style={{ width: 40 }}></th>
                        </tr>
                      </thead>
                      <tbody>
                        {formData.lines.map((line, idx) => (
                          <tr key={idx}>
                            <td>
                              <input
                                className="erp-input"
                                placeholder="Nama item / servis..."
                                value={line.product_name}
                                onChange={e => handleLineChange(idx, 'product_name', e.target.value)}
                                required
                              />
                            </td>
                            <td>
                              <input
                                className="erp-input"
                                placeholder="Keterangan..."
                                value={line.description || ''}
                                onChange={e => handleLineChange(idx, 'description', e.target.value)}
                              />
                            </td>
                            <td>
                              <input
                                type="number"
                                min={1}
                                className="erp-input"
                                style={{ textAlign: 'center' }}
                                value={line.quantity}
                                onChange={e => handleLineChange(idx, 'quantity', Number(e.target.value))}
                              />
                            </td>
                            <td>
                              <input
                                type="number"
                                min={0}
                                className="erp-input"
                                style={{ textAlign: 'right' }}
                                value={line.unit_price}
                                onChange={e => handleLineChange(idx, 'unit_price', Number(e.target.value))}
                              />
                            </td>
                            <td style={{ textAlign: 'right', fontWeight: 600 }}>
                              {formatIDR(line.line_total)}
                            </td>
                            <td>
                              <button
                                type="button"
                                className="erp-btn-icon"
                                onClick={() => removeLine(idx)}
                                disabled={formData.lines.length <= 1}
                                style={{ color: '#dc2626' }}
                              >
                                <Trash size={13} />
                              </button>
                            </td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>

                  {/* SUMMARY TOTALS */}
                  <div style={{ display: 'grid', gridTemplateColumns: '1fr 300px', gap: 20, marginTop: 8 }}>
                    <div className="erp-field">
                      <label className="erp-label">Syarat & Ketentuan</label>
                      <textarea
                        className="erp-textarea"
                        rows={4}
                        value={formData.terms_conditions}
                        onChange={e => setFormData({ ...formData, terms_conditions: e.target.value })}
                      />
                    </div>
                    <div style={{ background: 'var(--surface-hover)', padding: 14, borderRadius: 8, border: '1px solid var(--border)', display: 'flex', flexDirection: 'column', gap: 8 }}>
                      <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: 13 }}>
                        <span>Subtotal:</span>
                        <span style={{ fontWeight: 600 }}>{formatIDR(subtotal)}</span>
                      </div>
                      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', fontSize: 13 }}>
                        <span>Diskon:</span>
                        <input
                          type="number"
                          min={0}
                          className="erp-input"
                          style={{ width: 120, height: 28, textAlign: 'right' }}
                          value={formData.discount_amount}
                          onChange={e => setFormData({ ...formData, discount_amount: Number(e.target.value) })}
                        />
                      </div>
                      <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: 13 }}>
                        <span>PPN (11%):</span>
                        <span style={{ fontWeight: 600 }}>{formatIDR(tax)}</span>
                      </div>
                      <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: 15, fontWeight: 800, borderTop: '1px solid var(--border)', paddingTop: 8, color: '#2563eb' }}>
                        <span>Total:</span>
                        <span>{formatIDR(computedTotal)}</span>
                      </div>
                    </div>
                  </div>
                </div>
              </div>
              <div className="erp-drawer-footer">
                <button type="button" className="erp-btn" onClick={() => setIsFormOpen(false)}>Batal</button>
                <button type="submit" className="erp-btn erp-btn-primary" disabled={formSaving}>
                  {formSaving ? 'Menyimpan...' : (editingQuo ? 'Simpan Perubahan' : 'Buat Quotation')}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* DELETE MODAL */}
      {deleteTarget && (
        <div className="erp-overlay" onClick={() => setDeleteTarget(null)}>
          <div className="erp-modal" style={{ maxWidth: 420 }} onClick={e => e.stopPropagation()}>
            <div className="erp-modal-header">
              <span className="erp-modal-title">Hapus Quotation</span>
              <button className="erp-btn-icon" onClick={() => setDeleteTarget(null)}><X size={16} /></button>
            </div>
            <div className="erp-modal-body">
              <p style={{ fontSize: 13 }}>
                Apakah Anda yakin ingin menghapus quotation <strong>{deleteTarget.quotation_number}</strong>?
              </p>
            </div>
            <div className="erp-modal-footer">
              <button className="erp-btn" onClick={() => setDeleteTarget(null)}>Batal</button>
              <button className="erp-btn erp-btn-primary" style={{ background: '#dc2626' }} onClick={handleDelete}>
                Hapus
              </button>
            </div>
          </div>
        </div>
      )}
</div>
  );
}

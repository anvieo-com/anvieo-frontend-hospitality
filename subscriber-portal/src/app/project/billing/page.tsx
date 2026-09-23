'use client';

import React, { useState, useEffect, useCallback } from 'react';
import Link from 'next/link';
import { api } from '@/lib/api';
import { usePerm } from '@/components/PermissionGate';
import LoadingOverlay from '@/components/LoadingOverlay';
import {
  FileText, DollarSign, Plus, RefreshCw, CheckCircle2,
  Clock, AlertCircle, Printer, Download, Eye,
  Search, X, Check, Trash2, Sparkles, Loader2, Save
} from 'lucide-react';

const fmt = (n: number | string) => new Intl.NumberFormat('id-ID', { minimumFractionDigits: 0 }).format(Number(n));
const formatIDR = (num: number) => new Intl.NumberFormat('id-ID', { style: 'currency', currency: 'IDR', maximumFractionDigits: 0 }).format(num || 0);

interface InvoiceItem {
  id: string;
  project_id: string;
  project_code: string;
  project_name: string;
  customer_name: string;
  invoice_number: string;
  invoice_date: string;
  due_date?: string;
  milestone_id?: string;
  billing_amount: number;
  ppn_amount: number;
  total_amount: number;
  description: string;
  status: string;
  created_at: string;
}

interface MilestoneReady {
  id: string;
  milestone_name: string;
  target_date: string;
  project_id: string;
  project_code: string;
  project_name: string;
  customer_name?: string;
  billing_amount: number;
  billing_percent: number;
  status: string;
}

const STATUS_BADGES: Record<string, { bg: string; color: string; label: string }> = {
  Paid: { bg: '#d1fae5', color: '#059669', label: 'Paid' },
  Sent: { bg: '#dbeafe', color: '#2563eb', label: 'Sent' },
  Draft: { bg: '#f1f5f9', color: '#475569', label: 'Draft' },
  Cancelled: { bg: '#fee2e2', color: '#dc2626', label: 'Cancelled' },
  Reached: { bg: '#d1fae5', color: '#059669', label: 'Reached' },
};

function StatusChip({ status }: { status: string }) {
  const badge = STATUS_BADGES[status] || { bg: '#f1f5f9', color: '#475569', label: status };
  return (
    <span style={{ padding: '2px 8px', borderRadius: 10, fontSize: 10, fontWeight: 700, background: badge.bg, color: badge.color }}>
      {badge.label}
    </span>
  );
}

export default function BillingPage() {
  const { canCreate, canUpdate, canDelete } = usePerm('/project/billing');

  const [invoices, setInvoices] = useState<InvoiceItem[]>([]);
  const [readyMilestones, setReadyMilestones] = useState<MilestoneReady[]>([]);
  const [loading, setLoading] = useState(true);
  const [activeTab, setActiveTab] = useState<'invoices' | 'milestones_ready'>('invoices');

  const [toast, setToast] = useState<{ msg: string; ok: boolean } | null>(null);
  const notify = (msg: string, ok = true) => { setToast({ msg, ok }); setTimeout(() => setToast(null), 3500); };

  const [search, setSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState('');

  const [showCreateDrawer, setShowCreateDrawer] = useState(false);
  const [showPreviewDrawer, setShowPreviewDrawer] = useState(false);
  const [showDeleteConfirm, setShowDeleteConfirm] = useState<string | null>(null);
  const [projects, setProjects] = useState<any[]>([]);
  const [createForm, setCreateForm] = useState({
    project_id: '', invoice_date: new Date().toISOString().split('T')[0],
    due_date: '', billing_amount: 0, include_ppn: true, description: '',
  });
  const [selectedInvoice, setSelectedInvoice] = useState<InvoiceItem | null>(null);
  const [submitting, setSubmitting] = useState(false);

  const fetchInvoices = useCallback(async () => {
    setLoading(true);
    try {
      let url = '/project/billing/invoices?limit=100';
      if (statusFilter) url += `&status=${statusFilter}`;
      if (search) url += `&search=${encodeURIComponent(search)}`;
      const res = await api.get(url);
      if (res.success) setInvoices(res.data || []);
    } catch (err) { console.error(err); }
    finally { setLoading(false); }
  }, [statusFilter, search]);

  const fetchProjects = useCallback(async () => {
    try {
      const res = await api.get('/project/list?limit=100');
      if (res.success && res.data) setProjects(res.data);
    } catch (e) { console.error(e); }
  }, []);

  const fetchDashboardMilestones = useCallback(async () => {
    try {
      const res = await api.get('/project/dashboard');
      if (res.success && res.data && res.data.upcoming_milestones) {
        setReadyMilestones(res.data.upcoming_milestones.filter((m: any) => m.status === 'Reached'));
      }
    } catch (e) { console.error(e); }
  }, []);

  useEffect(() => { fetchInvoices(); fetchProjects(); fetchDashboardMilestones(); }, [fetchInvoices, fetchProjects, fetchDashboardMilestones, statusFilter]);

  const handleCreateDirectInvoice = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!createForm.project_id) { notify('Pilih proyek terlebih dahulu', false); return; }
    if (!createForm.billing_amount || createForm.billing_amount <= 0) { notify('Nominal tagihan harus lebih dari 0', false); return; }
    setSubmitting(true);
    try {
      const res = await api.post('/project/billing/invoices', createForm);
      if (res.success) {
        setShowCreateDrawer(false);
        setCreateForm({ project_id: '', invoice_date: new Date().toISOString().split('T')[0], due_date: '', billing_amount: 0, include_ppn: true, description: '' });
        fetchInvoices();
        notify('Invoice berhasil diterbitkan');
      }
    } catch (err: any) { notify(err?.message || 'Gagal membuat invoice', false); }
    finally { setSubmitting(false); }
  };

  const handleBillMilestone = async (m: MilestoneReady) => {
    try {
      const res = await api.post(`/project/list/${m.project_id}/milestones/${m.id}/bill`, { invoice_date: new Date().toISOString().split('T')[0] });
      if (res.success) { notify('Invoice penagihan berhasil dibuat'); fetchInvoices(); fetchDashboardMilestones(); }
    } catch (err: any) { notify(err?.message || 'Gagal membuat invoice', false); }
  };

  const handleUpdateStatus = async (invoiceId: string, newStatus: string) => {
    try {
      const res = await api.put(`/project/billing/invoices/${invoiceId}/status`, { status: newStatus });
      if (res.success) { fetchInvoices(); if (selectedInvoice && selectedInvoice.id === invoiceId) setSelectedInvoice({ ...selectedInvoice, status: newStatus }); }
    } catch (err: any) { notify(err?.message || 'Gagal update status', false); }
  };

  const handleDeleteInvoice = async (invoiceId: string) => {
    try {
      const res = await api.delete(`/project/billing/invoices/${invoiceId}`);
      if (res.success) { setShowDeleteConfirm(null); fetchInvoices(); notify('Invoice berhasil dihapus'); }
    } catch (err: any) { notify(err?.message || 'Gagal menghapus invoice', false); }
  };

  const totalBilled = invoices.reduce((acc, i) => acc + (i.billing_amount || 0), 0);
  const totalPPN = invoices.reduce((acc, i) => acc + (i.ppn_amount || 0), 0);
  const totalPaid = invoices.filter(i => i.status === 'Paid').reduce((acc, i) => acc + (i.total_amount || 0), 0);
  const totalOutstanding = invoices.filter(i => i.status !== 'Paid').reduce((acc, i) => acc + (i.total_amount || 0), 0);

  return (
    <div className="erp-page">
      <LoadingOverlay loading={loading} text="Memuat data invoice..." />
      {toast && (
        <div className={`erp-toast ${toast.ok ? 'success' : 'error'}`} style={{ position: 'fixed', top: 20, right: 20, zIndex: 9999 }}>
          {toast.ok ? <CheckCircle2 size={14} /> : <AlertCircle size={14} />} {toast.msg}
        </div>
      )}

      <div className="erp-topbar">
        <div style={{ display: 'flex', alignItems: 'center', gap: 12 }}>
          <div style={{ width: 40, height: 40, borderRadius: 8, background: 'rgba(79,70,229,0.1)', color: '#4f46e5', display: 'flex', alignItems: 'center', justifyContent: 'center', flexShrink: 0 }}>
            <FileText size={20} />
          </div>
          <div>
            <h1 className="erp-topbar-title">Invoice & Penagihan Proyek</h1>
            <p className="erp-topbar-sub">Penerbitan faktur termin, PPN 11%, dan pelacakan pembayaran</p>
          </div>
        </div>
        {canCreate && (
          <button onClick={() => setShowCreateDrawer(true)} className="erp-btn erp-btn-primary" style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
            <Plus size={16} /><span>Buat Invoice Baru</span>
          </button>
        )}
      </div>

      <div className="erp-scroll">
        <div style={{ display: 'flex', flexDirection: 'column', gap: 20, paddingBottom: 48 }}>
          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(180px, 1fr))', gap: 12 }}>
            {[
              { label: 'Total Tagihan (DPP)', value: formatIDR(totalBilled), color: '#2563eb', icon: <DollarSign size={20} /> },
              { label: 'Total PPN 11%', value: formatIDR(totalPPN), color: '#d97706', icon: <FileText size={20} /> },
              { label: 'Terbayar (Lunas)', value: formatIDR(totalPaid), color: '#059669', icon: <CheckCircle2 size={20} /> },
              { label: 'Outstanding (Piutang)', value: formatIDR(totalOutstanding), color: '#dc2626', icon: <AlertCircle size={20} /> },
            ].map((kpi, i) => (
              <div key={i} className="erp-card" style={{ padding: 14, display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
                <div>
                  <span style={{ fontSize: 11, fontWeight: 700, textTransform: 'uppercase', letterSpacing: '0.5px', color: '#94a3b8' }}>{kpi.label}</span>
                  <h4 style={{ fontSize: 16, fontWeight: 700, marginTop: 4, color: kpi.color, fontFamily: 'monospace' }}>{kpi.value}</h4>
                </div>
                <div style={{ width: 36, height: 36, borderRadius: 8, background: `${kpi.color}15`, color: kpi.color, display: 'flex', alignItems: 'center', justifyContent: 'center', flexShrink: 0 }}>{kpi.icon}</div>
              </div>
            ))}
          </div>

          <div style={{ display: 'flex', borderBottom: '1px solid var(--border)', gap: 4 }}>
            {[
              { id: 'invoices' as const, label: `Daftar Faktur (${invoices.length})`, icon: <FileText size={15} /> },
              { id: 'milestones_ready' as const, label: `Milestone Siap Tagih (${readyMilestones.length})`, icon: <Sparkles size={15} /> },
            ].map(tab => (
              <button key={tab.id} onClick={() => setActiveTab(tab.id)} style={{ display: 'flex', alignItems: 'center', gap: 6, padding: '10px 14px', fontSize: 12, fontWeight: 600, borderBottom: `2px solid ${activeTab === tab.id ? '#2563eb' : 'transparent'}`, color: activeTab === tab.id ? '#2563eb' : '#94a3b8' }}>
                {tab.icon}<span>{tab.label}</span>
              </button>
            ))}
          </div>

          {activeTab === 'invoices' && (
            <div style={{ display: 'flex', flexDirection: 'column', gap: 16 }}>
              <div className="erp-card" style={{ padding: 12, display: 'flex', flexWrap: 'wrap', alignItems: 'center', justifyContent: 'space-between', gap: 12 }}>
                <div style={{ display: 'flex', flexWrap: 'wrap', alignItems: 'center', gap: 12, flex: 1 }}>
                  <div style={{ position: 'relative', flex: 1, minWidth: 220 }}>
                    <Search size={15} style={{ position: 'absolute', left: 12, top: 10, color: '#94a3b8' }} />
                    <input type="text" placeholder="Cari invoice..." value={search} onChange={e => setSearch(e.target.value)} className="erp-input" style={{ paddingLeft: 36 }} />
                  </div>
                  <select value={statusFilter} onChange={e => setStatusFilter(e.target.value)} className="erp-select" style={{ width: 140 }}>
                    <option value="">Semua Status</option>
                    <option value="Draft">Draft</option>
                    <option value="Sent">Sent</option>
                    <option value="Paid">Paid</option>
                    <option value="Cancelled">Cancelled</option>
                  </select>
                </div>
                <button onClick={fetchInvoices} className="erp-btn" style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
                  <RefreshCw size={14} className={loading ? 'erp-spin' : ''} /><span>Refresh</span>
                </button>
              </div>

              <div className="erp-card" style={{ overflow: 'hidden' }}>
                <div style={{ overflowX: 'auto' }}>
                  <table className="erp-table">
                    <thead>
                      <tr>
                        <th>No. Invoice</th>
                        <th>Proyek & Klien</th>
                        <th>Tanggal</th>
                        <th>Jatuh Tempo</th>
                        <th>DPP</th>
                        <th>PPN</th>
                        <th>Total</th>
                        <th>Status</th>
                        {canUpdate && <th style={{ textAlign: 'right' }}>Aksi</th>}
                      </tr>
                    </thead>
                    <tbody>
                      {loading ? (
                        <tr><td colSpan={9} style={{ textAlign: 'center', padding: 48 }}><Loader2 size={24} className="erp-spin" style={{ color: '#2563eb', margin: '0 auto 8px', display: 'block' }} /><p style={{ fontSize: 12, color: '#94a3b8' }}>Memuat invoice...</p></td></tr>
                      ) : invoices.length === 0 ? (
                        <tr><td colSpan={canUpdate ? 9 : 8} style={{ textAlign: 'center', padding: 48 }}><p style={{ fontSize: 13, fontWeight: 600 }}>Belum ada invoice</p></td></tr>
                      ) : (
                        invoices.map((inv) => (
                          <tr key={inv.id}>
                            <td style={{ fontWeight: 700, color: '#2563eb' }}>{inv.invoice_number}</td>
                            <td>
                              <div style={{ display: 'flex', flexDirection: 'column' }}>
                                <span style={{ fontWeight: 600, color: 'var(--text-main)' }}>{inv.project_name}</span>
                                <span style={{ fontSize: 11, color: '#94a3b8' }}>{inv.project_code} • {inv.customer_name}</span>
                              </div>
                            </td>
                            <td style={{ fontFamily: 'monospace', fontSize: 12 }}>{inv.invoice_date}</td>
                            <td style={{ fontFamily: 'monospace', fontSize: 12, color: '#94a3b8' }}>{inv.due_date || '-'}</td>
                            <td>{formatIDR(inv.billing_amount)}</td>
                            <td style={{ color: '#d97706' }}>{formatIDR(inv.ppn_amount)}</td>
                            <td style={{ fontWeight: 700, color: 'var(--text-main)' }}>{formatIDR(inv.total_amount)}</td>
                            <td><StatusChip status={inv.status} /></td>
                            {canUpdate && (
                              <td style={{ textAlign: 'right' }}>
                                <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'flex-end', gap: 4 }}>
                                  <button onClick={() => { setSelectedInvoice(inv); setShowPreviewDrawer(true); }} className="erp-btn-icon" title="Lihat Faktur"><Eye size={15} /></button>
                                  {inv.status === 'Sent' && (
                                    <button onClick={() => handleUpdateStatus(inv.id, 'Paid')} className="erp-btn" style={{ fontSize: 11, fontWeight: 600, background: '#d1fae5', color: '#059669', padding: '4px 10px' }}>Lunas</button>
                                  )}
                                  {inv.status === 'Draft' && (
                                    <>
                                      <button onClick={() => handleUpdateStatus(inv.id, 'Sent')} className="erp-btn" style={{ fontSize: 11, fontWeight: 600, background: '#dbeafe', color: '#2563eb', padding: '4px 10px' }}>Kirim</button>
                                      <button onClick={() => setShowDeleteConfirm(inv.id)} className="erp-btn-icon" style={{ color: '#dc2626' }} title="Hapus"><Trash2 size={15} /></button>
                                    </>
                                  )}
                                </div>
                              </td>
                            )}
                          </tr>
                        ))
                      )}
                    </tbody>
                  </table>
                </div>
              </div>
            </div>
          )}

          {activeTab === 'milestones_ready' && (
            <div style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
              <div style={{ padding: 12, borderRadius: 8, background: 'rgba(37,99,235,0.1)', border: '1px solid rgba(37,99,235,0.2)', fontSize: 12, color: '#2563eb' }}>
                Milestone dengan status <strong>Reached (BAST Selesai)</strong> siap untuk diterbitkan faktur.
              </div>
              {readyMilestones.length === 0 ? (
                <div className="erp-card" style={{ padding: 48, textAlign: 'center' }}>
                  <CheckCircle2 size={36} style={{ color: '#059669', margin: '0 auto 12px' }} />
                  <p style={{ fontSize: 13, fontWeight: 600 }}>Semua milestone sudah diterbitkan fakturnya</p>
                </div>
              ) : readyMilestones.map((m) => (
                <div key={m.id} className="erp-card" style={{ padding: 16, display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 16 }}>
                  <div>
                    <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                      <h4 style={{ fontWeight: 700, fontSize: 13 }}>{m.milestone_name}</h4>
                      <StatusChip status={m.status} />
                    </div>
                    <p style={{ fontSize: 12, color: '#94a3b8', marginTop: 4 }}>
                      {m.project_code} - {m.project_name} • Target: {m.target_date || '-'}
                    </p>
                  </div>
                  <div style={{ display: 'flex', alignItems: 'center', gap: 16 }}>
                    <div style={{ textAlign: 'right' }}>
                      <span style={{ fontSize: 11, color: '#94a3b8' }}>DPP Tagihan:</span>
                      <strong style={{ fontSize: 13, fontWeight: 700, color: '#2563eb' }}>{formatIDR(m.billing_amount)}</strong>
                    </div>
                    {canCreate && (
                      <button onClick={() => handleBillMilestone(m)} className="erp-btn erp-btn-primary" style={{ fontSize: 12, fontWeight: 600, display: 'flex', alignItems: 'center', gap: 6 }}>
                        <DollarSign size={14} /><span>Buat Invoice</span>
                      </button>
                    )}
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>

      {/* DRAWER: CREATE INVOICE */}
      {showCreateDrawer && (
        <div className="erp-drawer-overlay" onClick={e => e.target === e.currentTarget && setShowCreateDrawer(false)}>
          <div className="erp-drawer erp-drawer-half" onClick={e => e.stopPropagation()}>
            <div className="erp-drawer-header">
              <span className="erp-drawer-title" style={{ fontSize: 16, fontWeight: 700 }}>Buat Invoice Penagihan Baru</span>
              <button className="erp-btn-icon" onClick={() => setShowCreateDrawer(false)}><X size={16} /></button>
            </div>
            <form onSubmit={handleCreateDirectInvoice}>
              <div className="erp-drawer-body">
                <div className="erp-field">
                  <label className="erp-label">Pilih Proyek *</label>
                  <select required value={createForm.project_id} onChange={e => { const pId = e.target.value; const pr = projects.find(p => p.id === pId); setCreateForm({ ...createForm, project_id: pId, billing_amount: pr ? pr.contract_value * 0.1 : 0 }); }} className="erp-select">
                    <option value="">-- Pilih Proyek --</option>
                    {projects.map(p => <option key={p.id} value={p.id}>{p.project_code} - {p.project_name} ({p.customer_name})</option>)}
                  </select>
                </div>
                <div className="erp-form-row">
                  <div className="erp-field">
                    <label className="erp-label">Tanggal Invoice *</label>
                    <input type="date" required value={createForm.invoice_date} onChange={e => setCreateForm({ ...createForm, invoice_date: e.target.value })} className="erp-input" />
                  </div>
                  <div className="erp-field">
                    <label className="erp-label">Jatuh Tempo</label>
                    <input type="date" value={createForm.due_date} onChange={e => setCreateForm({ ...createForm, due_date: e.target.value })} className="erp-input" />
                  </div>
                </div>
                <div className="erp-field">
                  <label className="erp-label">Nominal DPP (IDR) *</label>
                  <input type="number" required min={1} value={createForm.billing_amount || ''} onChange={e => setCreateForm({ ...createForm, billing_amount: Number(e.target.value) })} placeholder="0" className="erp-input" style={{ fontWeight: 700, fontFamily: 'monospace', color: '#2563eb' }} />
                </div>
                <div className="erp-field">
                  <label className="erp-label">Deskripsi Faktur</label>
                  <input type="text" placeholder="misal: Tagihan Termin 1" value={createForm.description} onChange={e => setCreateForm({ ...createForm, description: e.target.value })} className="erp-input" />
                </div>
                <div style={{ padding: 16, borderRadius: 8, background: 'var(--bg-page, #f8fafc)', border: '1px solid var(--border)', fontSize: 12, display: 'flex', flexDirection: 'column', gap: 8 }}>
                  {[
                    { label: 'DPP', value: formatIDR(createForm.billing_amount), color: 'var(--text-main)' },
                    { label: 'PPN 11%', value: formatIDR(createForm.billing_amount * 0.11), color: '#d97706' },
                    { label: 'Total Tagihan', value: formatIDR(createForm.billing_amount * 1.11), color: '#2563eb' },
                  ].map((item, i) => (
                    <div key={i} style={{ display: 'flex', justifyContent: 'space-between', ...(i === 2 ? { paddingTop: 8, borderTop: '1px solid var(--border)', fontWeight: 700 } : {}) }}>
                      <span style={{ color: '#94a3b8' }}>{item.label}:</span>
                      <strong style={{ fontFamily: 'monospace', color: item.color }}>{item.value}</strong>
                    </div>
                  ))}
                </div>
              </div>
              <div className="erp-drawer-footer">
                <button type="button" className="erp-btn" onClick={() => setShowCreateDrawer(false)}>Batal</button>
                <button type="submit" disabled={submitting} className="erp-btn erp-btn-primary">
                  {submitting ? <Loader2 size={14} className="erp-spin" /> : <Save size={14} />}
                  <span>Terbitkan Invoice</span>
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* DRAWER: INVOICE PREVIEW */}
      {showPreviewDrawer && selectedInvoice && (
        <div className="erp-drawer-overlay" onClick={e => e.target === e.currentTarget && setShowPreviewDrawer(false)}>
          <div className="erp-drawer" style={{ width: 640, minWidth: 640, maxWidth: 640 }} onClick={e => e.stopPropagation()}>
            <div className="erp-drawer-header">
              <span className="erp-drawer-title" style={{ fontSize: 16, fontWeight: 700, display: 'flex', alignItems: 'center', gap: 8 }}>
                <FileText size={18} style={{ color: '#2563eb' }} />
                <span>Faktur: {selectedInvoice.invoice_number}</span>
              </span>
              <button className="erp-btn-icon" onClick={() => setShowPreviewDrawer(false)}><X size={16} /></button>
            </div>
            <div className="erp-drawer-body">
              <div style={{ border: '1px solid var(--border)', borderRadius: 12, padding: 24, background: 'var(--surface)', display: 'flex', flexDirection: 'column', gap: 20 }}>
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', paddingBottom: 16, borderBottom: '1px solid var(--border)' }}>
                  <div>
                    <h2 style={{ fontSize: 18, fontWeight: 800, color: '#2563eb', margin: 0 }}>ANVIEO ERP</h2>
                    <p style={{ fontSize: 11, color: '#94a3b8', margin: '4px 0 0' }}>Project Billing System</p>
                  </div>
                  <div style={{ textAlign: 'right' }}>
                    <span style={{ fontFamily: 'monospace', fontWeight: 700, fontSize: 14, display: 'block' }}>{selectedInvoice.invoice_number}</span>
                    <StatusChip status={selectedInvoice.status} />
                  </div>
                </div>
                <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 16, fontSize: 12 }}>
                  <div>
                    <span style={{ color: '#94a3b8', display: 'block', marginBottom: 4 }}>Ditagihkan Kepada:</span>
                    <strong style={{ fontSize: 14, color: 'var(--text-main)', display: 'block' }}>{selectedInvoice.customer_name}</strong>
                    <p style={{ color: '#94a3b8', margin: '4px 0 0' }}>{selectedInvoice.project_name}</p>
                    <p style={{ fontFamily: 'monospace', color: '#94a3b8', fontSize: 11, margin: '2px 0 0' }}>Kode: {selectedInvoice.project_code}</p>
                  </div>
                  <div style={{ textAlign: 'right', display: 'flex', flexDirection: 'column', justifyContent: 'flex-end', gap: 4 }}>
                    <div><span style={{ color: '#94a3b8' }}>Tanggal: </span><strong style={{ fontFamily: 'monospace' }}>{selectedInvoice.invoice_date}</strong></div>
                    <div><span style={{ color: '#94a3b8' }}>Jatuh Tempo: </span><strong style={{ fontFamily: 'monospace' }}>{selectedInvoice.due_date || '-'}</strong></div>
                  </div>
                </div>
                <table className="erp-table" style={{ width: '100%' }}>
                  <thead><tr><th>Uraian</th><th style={{ textAlign: 'right' }}>Jumlah (IDR)</th></tr></thead>
                  <tbody>
                    <tr><td style={{ fontWeight: 500 }}>{selectedInvoice.description}</td><td style={{ textAlign: 'right', fontWeight: 600 }}>{formatIDR(selectedInvoice.billing_amount)}</td></tr>
                    <tr><td style={{ color: '#94a3b8' }}>PPN 11%</td><td style={{ textAlign: 'right', color: '#d97706', fontWeight: 600 }}>{formatIDR(selectedInvoice.ppn_amount)}</td></tr>
                    <tr style={{ background: 'var(--bg-page)', fontWeight: 700, fontSize: 13 }}><td>TOTAL YANG HARUS DIBAYAR</td><td style={{ textAlign: 'right', color: '#2563eb' }}>{formatIDR(selectedInvoice.total_amount)}</td></tr>
                  </tbody>
                </table>
              </div>
            </div>
            <div className="erp-drawer-footer" style={{ justifyContent: 'space-between' }}>
              <div>
                {selectedInvoice.status !== 'Paid' && canUpdate && (
                  <button onClick={() => handleUpdateStatus(selectedInvoice.id, 'Paid')} className="erp-btn" style={{ background: '#059669', color: '#fff', fontWeight: 600, display: 'flex', alignItems: 'center', gap: 6, fontSize: 12 }}>
                    <Check size={14} /><span>Tandai Lunas</span>
                  </button>
                )}
              </div>
              <div style={{ display: 'flex', gap: 8 }}>
                <button onClick={() => window.print()} className="erp-btn" style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
                  <Printer size={14} /><span>Cetak</span>
                </button>
                <button onClick={() => setShowPreviewDrawer(false)} className="erp-btn">Tutup</button>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* DELETE CONFIRM */}
      {showDeleteConfirm && (
        <div className="erp-overlay">
          <div className="erp-modal" style={{ maxWidth: 400 }}>
            <div className="erp-modal-header">
              <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                <div style={{ width: 32, height: 32, borderRadius: 8, background: 'rgba(220,38,38,0.1)', color: '#dc2626', display: 'flex', alignItems: 'center', justifyContent: 'center' }}><AlertCircle size={16} /></div>
                <h3 className="erp-modal-title">Hapus Invoice?</h3>
              </div>
              <button className="erp-btn-icon" onClick={() => setShowDeleteConfirm(null)}><X size={16} /></button>
            </div>
            <div className="erp-modal-body"><p style={{ fontSize: 13 }}>Hapus faktur invoice ini? Tindakan tidak dapat dibatalkan.</p></div>
            <div className="erp-modal-footer">
              <button className="erp-btn" onClick={() => setShowDeleteConfirm(null)}>Batal</button>
              <button className="erp-btn" style={{ background: '#dc2626', color: '#fff', fontWeight: 600 }} onClick={() => handleDeleteInvoice(showDeleteConfirm)}><Trash2 size={14} /><span>Hapus</span></button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

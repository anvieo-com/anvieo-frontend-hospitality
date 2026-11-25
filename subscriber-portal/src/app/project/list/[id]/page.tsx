'use client';

import React, { useState, useEffect, useCallback, Suspense } from 'react';
import { useParams, useRouter, useSearchParams } from 'next/navigation';
import Link from 'next/link';
import { api } from '@/lib/api';
import { usePerm } from '@/components/PermissionGate';
import LoadingOverlay from '@/components/LoadingOverlay';
import {
  Briefcase, ArrowLeft, RefreshCw, DollarSign, Calendar,
  TrendingUp, PieChart, Layers, Clock, Plus, Trash2, Edit2,
  CheckCircle2, AlertCircle, FileText, ChevronRight, X,
  Check, ArrowRight, Printer, Download, Sparkles, Building2, Loader2, Save
} from 'lucide-react';

const fmt = (n: number | string) => new Intl.NumberFormat('id-ID', { minimumFractionDigits: 0 }).format(Number(n));
const formatIDR = (num: number) => new Intl.NumberFormat('id-ID', { style: 'currency', currency: 'IDR', maximumFractionDigits: 0 }).format(num || 0);

interface ProjectDetail {
  id: string;
  project_code: string;
  project_name: string;
  customer_name: string;
  contract_value: number;
  contract_number?: string;
  contract_date?: string;
  start_date?: string;
  end_date?: string;
  billing_method: string;
  project_manager_name?: string;
  estimated_total_cost: number;
  estimated_hours: number;
  actual_cost: number;
  actual_hours: number;
  progress_percent: number;
  revenue_recognized: number;
  amount_billed: number;
  amount_received: number;
  status: string;
  notes?: string;
  budgets: Array<{
    id: string;
    cost_category: string;
    budget_amount: number;
    actual_amount: number;
    variance: number;
    usage_percent: number;
  }>;
  milestones: Array<{
    id: string;
    milestone_name: string;
    milestone_order: number;
    target_date?: string;
    billing_percent: number;
    billing_amount: number;
    status: string;
    reached_date?: string;
    invoice_id?: string;
  }>;
  timesheets: Array<{
    id: string;
    employee_name: string;
    timesheet_date: string;
    hours_worked: number;
    rate_per_hour: number;
    billable_amount: number;
    is_billable: boolean;
    description: string;
    status: string;
  }>;
}

const STATUS_BADGES: Record<string, { bg: string; color: string; label: string }> = {
  Active: { bg: '#dbeafe', color: '#2563eb', label: 'Active' },
  Completed: { bg: '#d1fae5', color: '#059669', label: 'Completed' },
  Planning: { bg: '#ede9fe', color: '#7c3aed', label: 'Planning' },
  OnHold: { bg: '#fef3c7', color: '#d97706', label: 'On Hold' },
  Cancelled: { bg: '#fee2e2', color: '#dc2626', label: 'Cancelled' },
  Pending: { bg: '#f1f5f9', color: '#475569', label: 'Pending' },
  Reached: { bg: '#dbeafe', color: '#2563eb', label: 'Reached' },
  Billed: { bg: '#d1fae5', color: '#059669', label: 'Billed' },
  Approved: { bg: '#d1fae5', color: '#059669', label: 'Approved' },
  Submitted: { bg: '#fef3c7', color: '#d97706', label: 'Submitted' },
  Draft: { bg: '#f1f5f9', color: '#475569', label: 'Draft' },
  Sent: { bg: '#dbeafe', color: '#2563eb', label: 'Sent' },
  Paid: { bg: '#d1fae5', color: '#059669', label: 'Paid' },
};

function StatusChip({ status }: { status: string }) {
  const badge = STATUS_BADGES[status] || { bg: '#f1f5f9', color: '#475569', label: status };
  return (
    <span style={{ padding: '2px 8px', borderRadius: 10, fontSize: 10, fontWeight: 700, background: badge.bg, color: badge.color }}>
      {badge.label}
    </span>
  );
}

function ProjectDetailContent() {
  const params = useParams();
  const searchParams = useSearchParams();
  const router = useRouter();
  const projectId = params.id as string;
  const isValidUUID = projectId && /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(projectId);

  const { canCreate, canUpdate, canDelete, canRead } = usePerm('/project/list');

  const [project, setProject] = useState<ProjectDetail | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(isValidUUID ? null : 'ID proyek tidak valid');

  const [toast, setToast] = useState<{ msg: string; ok: boolean } | null>(null);
  const notify = (msg: string, ok = true) => { setToast({ msg, ok }); setTimeout(() => setToast(null), 3500); };

  const initialTab = searchParams.get('tab') || 'overview';
  const [activeTab, setActiveTab] = useState(initialTab);

  const [costs, setCosts] = useState<any[]>([]);
  const [invoices, setInvoices] = useState<any[]>([]);
  const [revenueRecords, setRevenueRecords] = useState<any[]>([]);

  const [showAddCostDrawer, setShowAddCostDrawer] = useState(false);
  const [showAddMilestoneDrawer, setShowAddMilestoneDrawer] = useState(false);
  const [showDirectInvoiceDrawer, setShowDirectInvoiceDrawer] = useState(false);
  const [showRunRecognitionDrawer, setShowRunRecognitionDrawer] = useState(false);
  const [showDeleteCostConfirm, setShowDeleteCostConfirm] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);

  const [costForm, setCostForm] = useState({
    cost_date: new Date().toISOString().split('T')[0],
    cost_category: 'material',
    description: '',
    amount: 0,
    vendor_name: '',
  });

  const [milestoneForm, setMilestoneForm] = useState({
    milestone_name: '',
    milestone_order: 1,
    target_date: '',
    billing_percent: 10,
    billing_amount: 0,
  });

  const [invoiceForm, setInvoiceForm] = useState({
    invoice_date: new Date().toISOString().split('T')[0],
    due_date: '',
    billing_amount: 0,
    include_ppn: true,
    description: '',
  });

  const [calcPreview, setCalcPreview] = useState<any>(null);
  const [recPeriodDesc, setRecPeriodDesc] = useState('');

  const fetchProjectDetail = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const res = await api.get(`/project/list/${projectId}`);
      if (res.success && res.data) {
        setProject(res.data);
      } else {
        setError('Proyek tidak ditemukan');
      }
    } catch (err: any) {
      console.error(err);
      setError(err.message || 'Gagal memuat detail proyek');
    } finally {
      setLoading(false);
    }
  }, [projectId]);

  const fetchCosts = useCallback(async () => {
    try {
      const res = await api.get(`/project/list/${projectId}/costs`);
      if (res.success) setCosts(res.data || []);
    } catch (e) { console.error(e); }
  }, [projectId]);

  const fetchInvoices = useCallback(async () => {
    try {
      const res = await api.get(`/project/list/${projectId}/billing`);
      if (res.success) setInvoices(res.data || []);
    } catch (e) { console.error(e); }
  }, [projectId]);

  const fetchRevenueHistory = useCallback(async () => {
    try {
      const res = await api.get(`/project/revenue/history?project_id=${projectId}`);
      if (res.success) setRevenueRecords(res.data || []);
    } catch (e) { console.error(e); }
  }, [projectId]);

  useEffect(() => { if (isValidUUID) fetchProjectDetail(); }, [fetchProjectDetail, isValidUUID]);

  useEffect(() => {
    if (activeTab === 'costs') fetchCosts();
    if (activeTab === 'billing') fetchInvoices();
    if (activeTab === 'revenue') fetchRevenueHistory();
  }, [activeTab, fetchCosts, fetchInvoices, fetchRevenueHistory]);

  const handleAddCost = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!costForm.amount || costForm.amount <= 0) { notify('Jumlah biaya harus lebih dari 0', false); return; }
    setSubmitting(true);
    try {
      const res = await api.post(`/project/list/${projectId}/costs`, costForm);
      if (res.success) {
        setShowAddCostDrawer(false);
        setCostForm({ cost_date: new Date().toISOString().split('T')[0], cost_category: 'material', description: '', amount: 0, vendor_name: '' });
        fetchProjectDetail();
        fetchCosts();
        notify('Biaya berhasil dicatat');
      }
    } catch (err: any) { notify(err?.message || 'Gagal mencatat biaya', false); }
    finally { setSubmitting(false); }
  };

  const handleDeleteCost = async (costId: string) => {
    try {
      const res = await api.delete(`/project/list/${projectId}/costs/${costId}`);
      if (res.success) {
        setShowDeleteCostConfirm(null);
        fetchProjectDetail();
        fetchCosts();
        notify('Biaya berhasil dihapus');
      }
    } catch (err: any) { notify(err?.message || 'Gagal menghapus biaya', false); }
  };

  const handleAddMilestone = async (e: React.FormEvent) => {
    e.preventDefault();
    setSubmitting(true);
    try {
      const bAmount = project ? (project.contract_value * milestoneForm.billing_percent) / 100 : 0;
      const res = await api.post(`/project/list/${projectId}/milestones`, { ...milestoneForm, billing_amount: bAmount });
      if (res.success) {
        setShowAddMilestoneDrawer(false);
        setMilestoneForm({ milestone_name: '', milestone_order: (project?.milestones.length || 0) + 1, target_date: '', billing_percent: 10, billing_amount: 0 });
        fetchProjectDetail();
        notify('Milestone berhasil ditambahkan');
      }
    } catch (err: any) { notify(err?.message || 'Gagal menambah milestone', false); }
    finally { setSubmitting(false); }
  };

  const handleReachMilestone = async (milestoneId: string) => {
    try {
      const res = await api.post(`/project/list/${projectId}/milestones/${milestoneId}/reach`);
      if (res.success) { fetchProjectDetail(); notify('Milestone berhasil ditandai Reached'); }
    } catch (err: any) { notify(err?.message || 'Gagal menandai milestone', false); }
  };

  const handleBillMilestone = async (milestoneId: string) => {
    try {
      const res = await api.post(`/project/list/${projectId}/milestones/${milestoneId}/bill`, { invoice_date: new Date().toISOString().split('T')[0] });
      if (res.success) { fetchProjectDetail(); fetchInvoices(); notify('Invoice penagihan berhasil dibuat'); }
    } catch (err: any) { notify(err?.message || 'Gagal membuat invoice', false); }
  };

  const handleCreateDirectInvoice = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!invoiceForm.billing_amount || invoiceForm.billing_amount <= 0) { notify('Nominal tagihan harus lebih dari 0', false); return; }
    setSubmitting(true);
    try {
      const res = await api.post('/project/billing/invoices', { project_id: projectId, ...invoiceForm });
      if (res.success) {
        setShowDirectInvoiceDrawer(false);
        fetchProjectDetail();
        fetchInvoices();
        notify('Invoice berhasil diterbitkan');
      }
    } catch (err: any) { notify(err?.message || 'Gagal membuat invoice', false); }
    finally { setSubmitting(false); }
  };

  const handlePreviewRecognition = async () => {
    try {
      const res = await api.post('/project/revenue/calculate', {
        project_id: projectId,
        recognition_date: new Date().toISOString().split('T')[0],
        period_description: recPeriodDesc || `Periode ${new Date().toLocaleDateString('id-ID', { month: 'long', year: 'numeric' })}`,
      });
      if (res.success) setCalcPreview(res.data);
    } catch (err: any) { notify(err?.message || 'Gagal menghitung PSAK 72', false); }
  };

  const handleRunRecognition = async () => {
    setSubmitting(true);
    try {
      const res = await api.post(`/project/list/${projectId}/revenue-recognition`, {
        recognition_date: new Date().toISOString().split('T')[0],
        period_description: recPeriodDesc || `Pengakuan Pendapatan Progres ${project?.progress_percent}%`,
      });
      if (res.success) {
        setShowRunRecognitionDrawer(false);
        setCalcPreview(null);
        notify('Pengakuan pendapatan PSAK 72 berhasil diposting');
        fetchProjectDetail();
        fetchRevenueHistory();
      }
    } catch (err: any) { notify(err?.message || 'Gagal posting pengakuan pendapatan', false); }
    finally { setSubmitting(false); }
  };

  if (loading && !project) {
    return (
      <div className="erp-page">
        <LoadingOverlay loading text="Memuat rincian proyek..." />
      </div>
    );
  }

  if (error || !project) {
    return (
      <div className="erp-page">
        <div className="erp-scroll" style={{ display: 'flex', alignItems: 'center', justifyContent: 'center', flex: 1 }}>
          <div className="erp-card" style={{ padding: 32, textAlign: 'center', maxWidth: 420 }}>
            <AlertCircle size={40} style={{ color: '#dc2626', margin: '0 auto 12px' }} />
            <h3 style={{ fontSize: 16, fontWeight: 700, marginBottom: 8 }}>{error || 'Proyek tidak ditemukan'}</h3>
            <Link href="/project/list" className="erp-btn erp-btn-primary" style={{ marginTop: 16, display: 'inline-flex', alignItems: 'center', gap: 8 }}>
              <ArrowLeft size={16} />
              <span>Kembali ke Daftar Proyek</span>
            </Link>
          </div>
        </div>
      </div>
    );
  }

  const margin = (project.revenue_recognized || 0) - (project.actual_cost || 0);
  const marginPct = (project.revenue_recognized || 0) > 0 ? ((margin / project.revenue_recognized) * 100).toFixed(1) : '0.0';

  return (
    <div className="erp-page">
      <LoadingOverlay loading={loading} text="Memuat data proyek..." />

      {toast && (
        <div className={`erp-toast ${toast.ok ? 'success' : 'error'}`} style={{ position: 'fixed', top: 20, right: 20, zIndex: 9999 }}>
          {toast.ok ? <CheckCircle2 size={14} /> : <AlertCircle size={14} />} {toast.msg}
        </div>
      )}

      {/* Top Bar */}
      <div className="erp-topbar">
        <div style={{ display: 'flex', alignItems: 'center', gap: 12 }}>
          <Link href="/project/list" className="erp-btn-icon" title="Kembali ke Daftar">
            <ArrowLeft size={18} />
          </Link>
          <div>
            <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
              <h1 className="erp-topbar-title">{project.project_name}</h1>
              <StatusChip status={project.status} />
            </div>
            <p className="erp-topbar-sub">
              {project.project_code} • Klien: {project.customer_name || '-'} • PM: {project.project_manager_name || '-'}
            </p>
          </div>
        </div>
        <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
          {canCreate && (
            <button
              onClick={() => { setShowRunRecognitionDrawer(true); handlePreviewRecognition(); }}
              className="erp-btn"
              style={{ background: '#d1fae5', color: '#059669', border: '1px solid #05966930', fontWeight: 600, display: 'flex', alignItems: 'center', gap: 6 }}
            >
              <Sparkles size={14} />
              <span>Run PSAK 72</span>
            </button>
          )}
          {canCreate && (
            <button
              onClick={() => setShowAddCostDrawer(true)}
              className="erp-btn"
              style={{ background: '#fef3c7', color: '#d97706', border: '1px solid #d9770630', fontWeight: 600, display: 'flex', alignItems: 'center', gap: 6 }}
            >
              <Plus size={14} />
              <span>Catat Biaya</span>
            </button>
          )}
          {canCreate && (
            <button
              onClick={() => { setInvoiceForm(prev => ({ ...prev, billing_amount: project.contract_value * 0.1 })); setShowDirectInvoiceDrawer(true); }}
              className="erp-btn erp-btn-primary"
              style={{ display: 'flex', alignItems: 'center', gap: 6 }}
            >
              <DollarSign size={14} />
              <span>Buat Invoice</span>
            </button>
          )}
        </div>
      </div>

      {/* Main Content */}
      <div className="erp-scroll">
        <div style={{ display: 'flex', flexDirection: 'column', gap: 20, paddingBottom: 48 }}>
          {/* Financial KPIs Row */}
          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(150px, 1fr))', gap: 12 }}>
            {[
              { label: 'Nilai Kontrak', value: formatIDR(project.contract_value), color: 'var(--text-main)' },
              { label: 'Progres Fisik', value: `${project.progress_percent}%`, color: '#2563eb' },
              { label: 'Biaya Aktual', value: formatIDR(project.actual_cost), color: '#d97706' },
              { label: 'Revenue PSAK 72', value: formatIDR(project.revenue_recognized), color: '#059669' },
              { label: 'Ditagihkan', value: formatIDR(project.amount_billed), color: '#4f46e5' },
              { label: 'Gross Margin', value: `${formatIDR(margin)} (${marginPct}%)`, color: margin >= 0 ? '#7c3aed' : '#dc2626' },
            ].map((kpi, i) => (
              <div key={i} className="erp-card" style={{ padding: 12, textAlign: 'center' }}>
                <span style={{ fontSize: 11, fontWeight: 700, textTransform: 'uppercase', letterSpacing: '0.5px', color: '#94a3b8', display: 'block' }}>{kpi.label}</span>
                <strong style={{ fontSize: 13, fontWeight: 700, color: kpi.color, marginTop: 4, display: 'block', fontFamily: 'monospace' }}>{kpi.value}</strong>
              </div>
            ))}
          </div>

          {/* Navigation Tabs */}
          <div style={{ display: 'flex', borderBottom: '1px solid var(--border)', gap: 4, overflowX: 'auto' }}>
            {[
              { id: 'overview', label: 'Ringkasan', icon: Briefcase },
              { id: 'budgets', label: 'Budget vs Actual', icon: PieChart },
              { id: 'costs', label: `Biaya (${costs.length || '...'})`, icon: DollarSign },
              { id: 'milestones', label: `Milestone (${project.milestones.length})`, icon: Calendar },
              { id: 'timesheets', label: `Timesheet (${project.timesheets.length})`, icon: Clock },
              { id: 'billing', label: `Invoice (${invoices.length || '...'})`, icon: FileText },
              { id: 'revenue', label: 'PSAK 72', icon: TrendingUp },
            ].map(tab => {
              const Icon = tab.icon;
              const isActive = activeTab === tab.id;
              return (
                <button
                  key={tab.id}
                  onClick={() => setActiveTab(tab.id)}
                  style={{
                    display: 'flex', alignItems: 'center', gap: 6, padding: '10px 14px', fontSize: 12, fontWeight: 600,
                    borderBottom: `2px solid ${isActive ? '#2563eb' : 'transparent'}`,
                    color: isActive ? '#2563eb' : '#94a3b8',
                    whiteSpace: 'nowrap', transition: 'all 0.15s',
                  }}
                >
                  <Icon size={14} />
                  <span>{tab.label}</span>
                </button>
              );
            })}
          </div>

          {/* TAB: OVERVIEW */}
          {activeTab === 'overview' && (
            <div style={{ display: 'grid', gridTemplateColumns: '2fr 1fr', gap: 20 }}>
              <div className="erp-card" style={{ padding: 24 }}>
                <div className="erp-card-label" style={{ marginBottom: 16 }}>
                  <Briefcase size={15} style={{ color: '#2563eb' }} />
                  <span>Detail & Ruang Lingkup Proyek</span>
                </div>
                <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 16, fontSize: 12 }}>
                  {[
                    { label: 'Nomor Kontrak', value: project.contract_number || '-' },
                    { label: 'Metode Billing', value: project.billing_method.replace('_', ' ') },
                    { label: 'Tanggal Mulai', value: project.start_date || '-' },
                    { label: 'Target Selesai', value: project.end_date || '-' },
                    { label: 'Estimasi Jam Kerja', value: `${project.estimated_hours} Jam (Aktual: ${project.actual_hours} Jam)` },
                    { label: 'Estimasi Biaya Budget', value: formatIDR(project.estimated_total_cost) },
                  ].map((item, i) => (
                    <div key={i}>
                      <span style={{ color: '#94a3b8', display: 'block', marginBottom: 4, fontSize: 11 }}>{item.label}:</span>
                      <strong style={{ color: 'var(--text-main)' }}>{item.value}</strong>
                    </div>
                  ))}
                </div>
                <div style={{ marginTop: 20, paddingTop: 16, borderTop: '1px solid var(--border)' }}>
                  <span style={{ fontSize: 11, fontWeight: 700, textTransform: 'uppercase', letterSpacing: '0.5px', color: '#94a3b8', display: 'block', marginBottom: 8 }}>Catatan / Deskripsi SOW</span>
                  <div style={{ padding: '12px 14px', borderRadius: 8, background: 'var(--bg-page, #f8fafc)', fontSize: 12, color: 'var(--text-main)', whiteSpace: 'pre-wrap', lineHeight: 1.6 }}>
                    {project.notes || 'Tidak ada catatan tambahan untuk proyek ini.'}
                  </div>
                </div>
              </div>

              <div className="erp-card" style={{ padding: 24 }}>
                <div className="erp-card-label" style={{ marginBottom: 16 }}>
                  <TrendingUp size={15} style={{ color: '#059669' }} />
                  <span>Status Penyelesaian & Finansial</span>
                </div>
                <div style={{ marginBottom: 16 }}>
                  <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: 12, fontWeight: 600, marginBottom: 6 }}>
                    <span>Progres Penyelesaian</span>
                    <span style={{ color: '#2563eb' }}>{project.progress_percent}%</span>
                  </div>
                  <div style={{ width: '100%', height: 8, background: 'var(--border)', borderRadius: 4, overflow: 'hidden' }}>
                    <div style={{ width: `${Math.min(100, project.progress_percent)}%`, height: '100%', background: '#2563eb', borderRadius: 4 }} />
                  </div>
                </div>
                <div style={{ paddingTop: 16, borderTop: '1px solid var(--border)', display: 'flex', flexDirection: 'column', gap: 10, fontSize: 12 }}>
                  {[
                    { label: 'Pendapatan Diakui', value: formatIDR(project.revenue_recognized), color: '#059669' },
                    { label: 'Total Invoice Diterbitkan', value: formatIDR(project.amount_billed), color: '#4f46e5' },
                    { label: 'Pembayaran Diterima', value: formatIDR(project.amount_received), color: '#2563eb' },
                    { label: 'Piutang Belum Tertagih', value: formatIDR(project.amount_billed - project.amount_received), color: '#d97706' },
                  ].map((item, i) => (
                    <div key={i} style={{ display: 'flex', justifyContent: 'space-between' }}>
                      <span style={{ color: '#94a3b8' }}>{item.label}:</span>
                      <strong style={{ color: item.color }}>{item.value}</strong>
                    </div>
                  ))}
                </div>
              </div>
            </div>
          )}

          {/* TAB: BUDGETS */}
          {activeTab === 'budgets' && (
            <div className="erp-card" style={{ overflow: 'hidden' }}>
              <div className="erp-card-header">
                <div className="erp-card-label">
                  <PieChart size={15} style={{ color: '#d97706' }} />
                  <span>Anggaran Biaya per Kategori (Budget vs Actual)</span>
                </div>
              </div>
              <div style={{ overflowX: 'auto' }}>
                <table className="erp-table">
                  <thead>
                    <tr>
                      <th>Kategori Biaya</th>
                      <th>Anggaran (Budget)</th>
                      <th>Aktual Terpakai</th>
                      <th>Sisa Anggaran</th>
                      <th>Pemakaian</th>
                    </tr>
                  </thead>
                  <tbody>
                    {project.budgets && project.budgets.length > 0 ? (
                      project.budgets.map((b) => (
                        <tr key={b.id}>
                          <td style={{ textTransform: 'capitalize', fontWeight: 600, fontSize: 12 }}>{b.cost_category.replace('_', ' ')}</td>
                          <td><strong>{formatIDR(b.budget_amount)}</strong></td>
                          <td><span style={{ color: '#d97706', fontWeight: 600 }}>{formatIDR(b.actual_amount)}</span></td>
                          <td><span style={{ fontWeight: 600, color: b.variance >= 0 ? '#059669' : '#dc2626' }}>{formatIDR(b.variance)}</span></td>
                          <td>
                            <div style={{ width: 140 }}>
                              <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: 11, marginBottom: 4 }}>
                                <span style={{ fontWeight: 700, color: b.usage_percent > 100 ? '#dc2626' : 'var(--text-main)' }}>{b.usage_percent}%</span>
                              </div>
                              <div style={{ width: '100%', height: 6, background: 'var(--border)', borderRadius: 3, overflow: 'hidden' }}>
                                <div style={{ width: `${Math.min(100, b.usage_percent)}%`, height: '100%', borderRadius: 3, background: b.usage_percent > 100 ? '#dc2626' : b.usage_percent > 80 ? '#d97706' : '#2563eb' }} />
                              </div>
                            </div>
                          </td>
                        </tr>
                      ))
                    ) : (
                      <tr><td colSpan={5} style={{ textAlign: 'center', padding: 32, color: '#94a3b8' }}>Belum ada alokasi budget kategori</td></tr>
                    )}
                  </tbody>
                </table>
              </div>
            </div>
          )}

          {/* TAB: COSTS */}
          {activeTab === 'costs' && (
            <div style={{ display: 'flex', flexDirection: 'column', gap: 16 }}>
              <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
                <div>
                  <h3 style={{ fontWeight: 700, fontSize: 14 }}>Pencatatan Biaya Proyek (Cost Ledger)</h3>
                  <p style={{ fontSize: 12, color: '#94a3b8' }}>Semua pengeluaran material, subkontraktor, dan operasional proyek</p>
                </div>
                {canCreate && (
                  <button onClick={() => setShowAddCostDrawer(true)} className="erp-btn erp-btn-primary" style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
                    <Plus size={14} />
                    <span>Tambah Biaya</span>
                  </button>
                )}
              </div>
              <div className="erp-card" style={{ overflow: 'hidden' }}>
                <div style={{ overflowX: 'auto' }}>
                  <table className="erp-table">
                    <thead>
                      <tr>
                        <th>Tanggal</th>
                        <th>Kategori</th>
                        <th>Deskripsi</th>
                        <th>Vendor</th>
                        <th>Nominal Biaya</th>
                        {canDelete && <th style={{ textAlign: 'right' }}>Aksi</th>}
                      </tr>
                    </thead>
                    <tbody>
                      {costs.length === 0 ? (
                        <tr><td colSpan={canDelete ? 6 : 5} style={{ textAlign: 'center', padding: 32, color: '#94a3b8' }}>Belum ada pencatatan biaya</td></tr>
                      ) : (
                        costs.map((c) => (
                          <tr key={c.id}>
                            <td style={{ fontFamily: 'monospace', fontSize: 12 }}>{c.cost_date}</td>
                            <td>
                              <span style={{ textTransform: 'capitalize', fontSize: 11, fontWeight: 600, padding: '2px 8px', borderRadius: 6, background: 'var(--border)' }}>
                                {c.cost_category.replace('_', ' ')}
                              </span>
                            </td>
                            <td style={{ fontWeight: 500 }}>{c.description}</td>
                            <td>{c.vendor_name || '-'}</td>
                            <td style={{ fontWeight: 700, color: '#d97706' }}>{formatIDR(c.amount)}</td>
                            {canDelete && (
                              <td style={{ textAlign: 'right' }}>
                                <button onClick={() => setShowDeleteCostConfirm(c.id)} className="erp-btn-icon" style={{ color: '#dc2626' }} title="Hapus Biaya">
                                  <Trash2 size={15} />
                                </button>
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

          {/* TAB: MILESTONES */}
          {activeTab === 'milestones' && (
            <div style={{ display: 'flex', flexDirection: 'column', gap: 16 }}>
              <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
                <div>
                  <h3 style={{ fontWeight: 700, fontSize: 14 }}>Milestone Termin & BAST Penagihan</h3>
                  <p style={{ fontSize: 12, color: '#94a3b8' }}>Tahapan pencapaian proyek dan penagihan invoice berbasis termin</p>
                </div>
                {canCreate && (
                  <button onClick={() => setShowAddMilestoneDrawer(true)} className="erp-btn erp-btn-primary" style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
                    <Plus size={14} />
                    <span>Tambah Milestone</span>
                  </button>
                )}
              </div>
              <div style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
                {project.milestones.map((m, idx) => (
                  <div key={m.id} className="erp-card" style={{ padding: 16, display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 16 }}>
                    <div style={{ display: 'flex', alignItems: 'flex-start', gap: 12 }}>
                      <div style={{
                        width: 32, height: 32, borderRadius: '50%', display: 'flex', alignItems: 'center', justifyContent: 'center',
                        fontWeight: 700, fontSize: 12,
                        background: m.status === 'Billed' ? '#059669' : m.status === 'Reached' ? '#2563eb' : 'var(--border)',
                        color: m.status === 'Billed' || m.status === 'Reached' ? '#fff' : 'var(--text-main)',
                      }}>
                        {idx + 1}
                      </div>
                      <div>
                        <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                          <h4 style={{ fontWeight: 700, fontSize: 13 }}>{m.milestone_name}</h4>
                          <StatusChip status={m.status} />
                        </div>
                        <p style={{ fontSize: 12, color: '#94a3b8', marginTop: 2 }}>
                          Target: {m.target_date || 'Belum diatur'} • Bobot: <strong>{m.billing_percent}%</strong>
                        </p>
                      </div>
                    </div>
                    <div style={{ display: 'flex', alignItems: 'center', gap: 16 }}>
                      <div style={{ textAlign: 'right' }}>
                        <span style={{ fontSize: 11, color: '#94a3b8', display: 'block' }}>Nilai Tagihan:</span>
                        <strong style={{ fontSize: 13, fontWeight: 700, color: '#2563eb' }}>{formatIDR(m.billing_amount)}</strong>
                      </div>
                      <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                        {m.status === 'Pending' && canUpdate && (
                          <button onClick={() => handleReachMilestone(m.id)} className="erp-btn" style={{ fontSize: 11, fontWeight: 600, background: '#dbeafe', color: '#2563eb' }}>
                            Mark Reached (BAST)
                          </button>
                        )}
                        {m.status === 'Reached' && canCreate && (
                          <button onClick={() => handleBillMilestone(m.id)} className="erp-btn erp-btn-primary" style={{ fontSize: 11, fontWeight: 600, display: 'flex', alignItems: 'center', gap: 4 }}>
                            <DollarSign size={13} />
                            <span>Buat Invoice</span>
                          </button>
                        )}
                        {m.status === 'Billed' && (
                          <span style={{ fontSize: 11, fontWeight: 600, color: '#059669' }}>Invoice Diterbitkan</span>
                        )}
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          )}

          {/* TAB: TIMESHEETS */}
          {activeTab === 'timesheets' && (
            <div style={{ display: 'flex', flexDirection: 'column', gap: 16 }}>
              <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
                <div>
                  <h3 style={{ fontWeight: 700, fontSize: 14 }}>Timesheet Tim Kerja Proyek</h3>
                  <p style={{ fontSize: 12, color: '#94a3b8' }}>Log waktu dan biaya tenaga kerja yang dialokasikan ke proyek</p>
                </div>
                <Link href="/project/timesheets" className="erp-btn" style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
                  <Clock size={14} />
                  <span>Ke Input Timesheet</span>
                </Link>
              </div>
              <div className="erp-card" style={{ overflow: 'hidden' }}>
                <div style={{ overflowX: 'auto' }}>
                  <table className="erp-table">
                    <thead>
                      <tr>
                        <th>Tanggal</th>
                        <th>Nama Karyawan</th>
                        <th>Deskripsi</th>
                        <th>Jam Kerja</th>
                        <th>Rate / Jam</th>
                        <th>Billable Amount</th>
                        <th>Status</th>
                      </tr>
                    </thead>
                    <tbody>
                      {project.timesheets.length === 0 ? (
                        <tr><td colSpan={7} style={{ textAlign: 'center', padding: 32, color: '#94a3b8' }}>Belum ada log timesheet</td></tr>
                      ) : (
                        project.timesheets.map((t) => (
                          <tr key={t.id}>
                            <td style={{ fontFamily: 'monospace', fontSize: 12 }}>{t.timesheet_date}</td>
                            <td style={{ fontWeight: 600 }}>{t.employee_name}</td>
                            <td>{t.description || '-'}</td>
                            <td><strong>{t.hours_worked} Jam</strong></td>
                            <td>{formatIDR(t.rate_per_hour)}</td>
                            <td style={{ fontWeight: 700, color: '#059669' }}>{formatIDR(t.billable_amount)}</td>
                            <td><StatusChip status={t.status} /></td>
                          </tr>
                        ))
                      )}
                    </tbody>
                  </table>
                </div>
              </div>
            </div>
          )}

          {/* TAB: BILLING */}
          {activeTab === 'billing' && (
            <div style={{ display: 'flex', flexDirection: 'column', gap: 16 }}>
              <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
                <div>
                  <h3 style={{ fontWeight: 700, fontSize: 14 }}>Daftar Invoice & Penagihan Proyek</h3>
                  <p style={{ fontSize: 12, color: '#94a3b8' }}>Kelola faktur termin dan tagihan progress beserta PPN 11%</p>
                </div>
                {canCreate && (
                  <button onClick={() => setShowDirectInvoiceDrawer(true)} className="erp-btn erp-btn-primary" style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
                    <Plus size={14} />
                    <span>Buat Invoice Baru</span>
                  </button>
                )}
              </div>
              <div className="erp-card" style={{ overflow: 'hidden' }}>
                <div style={{ overflowX: 'auto' }}>
                  <table className="erp-table">
                    <thead>
                      <tr>
                        <th>No. Invoice</th>
                        <th>Tanggal</th>
                        <th>Jatuh Tempo</th>
                        <th>Deskripsi</th>
                        <th>DPP</th>
                        <th>PPN 11%</th>
                        <th>Total Tagihan</th>
                        <th>Status</th>
                      </tr>
                    </thead>
                    <tbody>
                      {invoices.length === 0 ? (
                        <tr><td colSpan={8} style={{ textAlign: 'center', padding: 32, color: '#94a3b8' }}>Belum ada invoice penagihan</td></tr>
                      ) : (
                        invoices.map((inv) => (
                          <tr key={inv.id}>
                            <td style={{ fontWeight: 700, color: '#2563eb' }}>{inv.invoice_number}</td>
                            <td style={{ fontFamily: 'monospace', fontSize: 12 }}>{inv.invoice_date}</td>
                            <td style={{ fontFamily: 'monospace', fontSize: 12, color: '#94a3b8' }}>{inv.due_date || '-'}</td>
                            <td>{inv.description}</td>
                            <td>{formatIDR(inv.billing_amount)}</td>
                            <td style={{ color: '#d97706' }}>{formatIDR(inv.ppn_amount)}</td>
                            <td style={{ fontWeight: 700, color: 'var(--text-main)' }}>{formatIDR(inv.total_amount)}</td>
                            <td><StatusChip status={inv.status} /></td>
                          </tr>
                        ))
                      )}
                    </tbody>
                  </table>
                </div>
              </div>
            </div>
          )}

          {/* TAB: REVENUE */}
          {activeTab === 'revenue' && (
            <div style={{ display: 'flex', flexDirection: 'column', gap: 20 }}>
              <div className="erp-card" style={{ padding: 24, background: 'linear-gradient(to right, rgba(16,185,129,0.08), transparent)', borderColor: 'rgba(16,185,129,0.3)' }}>
                <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 16, flexWrap: 'wrap' }}>
                  <div>
                    <h3 style={{ fontSize: 13, fontWeight: 700, color: '#059669', display: 'flex', alignItems: 'center', gap: 8 }}>
                      <Sparkles size={16} />
                      <span>PSAK 72 / IFRS 15 Revenue Recognition</span>
                    </h3>
                    <p style={{ fontSize: 12, color: '#94a3b8', marginTop: 4, maxWidth: 600 }}>
                      Pendapatan diakui berdasarkan rasio biaya aktual terhadap estimasi total biaya.
                      Progres = ({formatIDR(project.actual_cost)} / {formatIDR(project.estimated_total_cost)}) × 100 = {project.progress_percent}%
                    </p>
                  </div>
                  {canCreate && (
                    <button
                      onClick={() => { setShowRunRecognitionDrawer(true); handlePreviewRecognition(); }}
                      className="erp-btn"
                      style={{ background: '#059669', color: '#fff', fontWeight: 600, display: 'flex', alignItems: 'center', gap: 6, whiteSpace: 'nowrap' }}
                    >
                      <Sparkles size={14} />
                      <span>Kalkulasi & Posting PSAK 72</span>
                    </button>
                  )}
                </div>
              </div>

              <div className="erp-card" style={{ overflow: 'hidden' }}>
                <div className="erp-card-header">
                  <div className="erp-card-label">
                    <FileText size={15} style={{ color: '#059669' }} />
                    <span>Riwayat Pengakuan Pendapatan</span>
                  </div>
                </div>
                <div style={{ overflowX: 'auto' }}>
                  <table className="erp-table">
                    <thead>
                      <tr>
                        <th>Tanggal</th>
                        <th>Deskripsi Periode</th>
                        <th>Progres</th>
                        <th>Biaya s/d Saat Ini</th>
                        <th>Pendapatan Kumulatif</th>
                        <th>Diakui Periode Ini</th>
                        <th>Status</th>
                      </tr>
                    </thead>
                    <tbody>
                      {revenueRecords.length === 0 ? (
                        <tr><td colSpan={7} style={{ textAlign: 'center', padding: 32, color: '#94a3b8' }}>Belum ada riwayat pengakuan pendapatan</td></tr>
                      ) : (
                        revenueRecords.map((rec) => (
                          <tr key={rec.id}>
                            <td style={{ fontFamily: 'monospace', fontSize: 12 }}>{rec.recognition_date}</td>
                            <td style={{ fontWeight: 600 }}>{rec.period_description}</td>
                            <td><span style={{ fontWeight: 700, color: '#2563eb' }}>{rec.progress_percent}%</span></td>
                            <td>{formatIDR(rec.cost_to_date)}</td>
                            <td>{formatIDR(rec.cumulative_revenue)}</td>
                            <td style={{ fontWeight: 700, color: '#059669' }}>+{formatIDR(rec.revenue_this_period)}</td>
                            <td><StatusChip status={rec.status} /></td>
                          </tr>
                        ))
                      )}
                    </tbody>
                  </table>
                </div>
              </div>
            </div>
          )}
        </div>
      </div>

      {/* DRAWER: ADD COST */}
      {showAddCostDrawer && (
        <div className="erp-drawer-overlay" onClick={e => e.target === e.currentTarget && setShowAddCostDrawer(false)}>
          <div className="erp-drawer erp-drawer-half" onClick={e => e.stopPropagation()}>
            <div className="erp-drawer-header">
              <span className="erp-drawer-title" style={{ fontSize: 16, fontWeight: 700 }}>Catat Biaya Proyek Baru</span>
              <button className="erp-btn-icon" onClick={() => setShowAddCostDrawer(false)}><X size={16} /></button>
            </div>
            <form onSubmit={handleAddCost}>
              <div className="erp-drawer-body">
                <div className="erp-form-row">
                  <div className="erp-field">
                    <label className="erp-label">Tanggal Pengeluaran *</label>
                    <input type="date" required value={costForm.cost_date} onChange={e => setCostForm({ ...costForm, cost_date: e.target.value })} className="erp-input" />
                  </div>
                  <div className="erp-field">
                    <label className="erp-label">Kategori Biaya *</label>
                    <select value={costForm.cost_category} onChange={e => setCostForm({ ...costForm, cost_category: e.target.value })} className="erp-select">
                      <option value="material">Material & Hardware</option>
                      <option value="tenaga_kerja">Tenaga Kerja</option>
                      <option value="subkontraktor">Subkontraktor / Vendor</option>
                      <option value="perjalanan">Perjalanan Dinas</option>
                      <option value="overhead">Overhead & Operasional</option>
                      <option value="lainnya">Lainnya</option>
                    </select>
                  </div>
                </div>
                <div className="erp-field">
                  <label className="erp-label">Deskripsi Pengeluaran *</label>
                  <input type="text" required placeholder="misal: Pembelian komponen server & sensor IoT" value={costForm.description} onChange={e => setCostForm({ ...costForm, description: e.target.value })} className="erp-input" />
                </div>
                <div className="erp-form-row">
                  <div className="erp-field">
                    <label className="erp-label">Nominal Biaya (IDR) *</label>
                    <input type="number" required min={1} value={costForm.amount || ''} onChange={e => setCostForm({ ...costForm, amount: Number(e.target.value) })} placeholder="0" className="erp-input" style={{ fontWeight: 700, fontFamily: 'monospace', color: '#d97706' }} />
                  </div>
                  <div className="erp-field">
                    <label className="erp-label">Vendor / Penerima Bayar</label>
                    <input type="text" placeholder="misal: PT Mitra Logistik" value={costForm.vendor_name} onChange={e => setCostForm({ ...costForm, vendor_name: e.target.value })} className="erp-input" />
                  </div>
                </div>
                {costForm.amount > 0 && (
                  <div style={{ padding: '10px 14px', borderRadius: 8, background: 'rgba(217,119,6,0.1)', border: '1px solid rgba(217,119,6,0.2)', fontSize: 12, display: 'flex', justifyContent: 'space-between', alignItems: 'center', color: '#d97706' }}>
                    <span style={{ fontWeight: 500 }}>Total Pengeluaran:</span>
                    <strong style={{ fontFamily: 'monospace', fontSize: 13 }}>{formatIDR(costForm.amount)}</strong>
                  </div>
                )}
              </div>
              <div className="erp-drawer-footer">
                <button type="button" className="erp-btn" onClick={() => setShowAddCostDrawer(false)}>Batal</button>
                <button type="submit" disabled={submitting} className="erp-btn erp-btn-primary">
                  {submitting ? <Loader2 size={14} className="erp-spin" /> : <Save size={14} />}
                  <span>Simpan Biaya</span>
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* DRAWER: ADD MILESTONE */}
      {showAddMilestoneDrawer && (
        <div className="erp-drawer-overlay" onClick={e => e.target === e.currentTarget && setShowAddMilestoneDrawer(false)}>
          <div className="erp-drawer erp-drawer-half" onClick={e => e.stopPropagation()}>
            <div className="erp-drawer-header">
              <span className="erp-drawer-title" style={{ fontSize: 16, fontWeight: 700 }}>Tambah Milestone Termin & BAST</span>
              <button className="erp-btn-icon" onClick={() => setShowAddMilestoneDrawer(false)}><X size={16} /></button>
            </div>
            <form onSubmit={handleAddMilestone}>
              <div className="erp-drawer-body">
                <div className="erp-field">
                  <label className="erp-label">Nama Milestone / Termin *</label>
                  <input type="text" required placeholder="misal: Termin 3 - UAT Signoff & Handover" value={milestoneForm.milestone_name} onChange={e => setMilestoneForm({ ...milestoneForm, milestone_name: e.target.value })} className="erp-input" />
                </div>
                <div className="erp-form-row">
                  <div className="erp-field">
                    <label className="erp-label">Target Tanggal Penyelesaian</label>
                    <input type="date" value={milestoneForm.target_date} onChange={e => setMilestoneForm({ ...milestoneForm, target_date: e.target.value })} className="erp-input" />
                  </div>
                  <div className="erp-field">
                    <label className="erp-label">Bobot Persentase Penagihan (%) *</label>
                    <input type="number" required min={1} max={100} value={milestoneForm.billing_percent} onChange={e => setMilestoneForm({ ...milestoneForm, billing_percent: Number(e.target.value) })} className="erp-input" style={{ fontWeight: 700, fontFamily: 'monospace' }} />
                  </div>
                </div>
                <div style={{ padding: '10px 14px', borderRadius: 8, background: 'rgba(37,99,235,0.1)', border: '1px solid rgba(37,99,235,0.2)', fontSize: 12, display: 'flex', justifyContent: 'space-between', alignItems: 'center', color: '#2563eb' }}>
                  <span>Estimasi Nilai Termin ({milestoneForm.billing_percent}% dari Kontrak):</span>
                  <strong style={{ fontFamily: 'monospace', fontSize: 13 }}>{formatIDR((project.contract_value * (milestoneForm.billing_percent || 0)) / 100)}</strong>
                </div>
              </div>
              <div className="erp-drawer-footer">
                <button type="button" className="erp-btn" onClick={() => setShowAddMilestoneDrawer(false)}>Batal</button>
                <button type="submit" disabled={submitting} className="erp-btn erp-btn-primary">
                  {submitting ? <Loader2 size={14} className="erp-spin" /> : <Save size={14} />}
                  <span>Tambah Milestone</span>
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* DRAWER: DIRECT INVOICE */}
      {showDirectInvoiceDrawer && (
        <div className="erp-drawer-overlay" onClick={e => e.target === e.currentTarget && setShowDirectInvoiceDrawer(false)}>
          <div className="erp-drawer erp-drawer-half" onClick={e => e.stopPropagation()}>
            <div className="erp-drawer-header">
              <span className="erp-drawer-title" style={{ fontSize: 16, fontWeight: 700 }}>Buat Invoice Penagihan Proyek</span>
              <button className="erp-btn-icon" onClick={() => setShowDirectInvoiceDrawer(false)}><X size={16} /></button>
            </div>
            <form onSubmit={handleCreateDirectInvoice}>
              <div className="erp-drawer-body">
                <div className="erp-form-row">
                  <div className="erp-field">
                    <label className="erp-label">Tanggal Faktur Invoice *</label>
                    <input type="date" required value={invoiceForm.invoice_date} onChange={e => setInvoiceForm({ ...invoiceForm, invoice_date: e.target.value })} className="erp-input" />
                  </div>
                  <div className="erp-field">
                    <label className="erp-label">Jatuh Tempo (Due Date)</label>
                    <input type="date" value={invoiceForm.due_date} onChange={e => setInvoiceForm({ ...invoiceForm, due_date: e.target.value })} className="erp-input" />
                  </div>
                </div>
                <div className="erp-field">
                  <label className="erp-label">Nominal DPP Tagihan (IDR) *</label>
                  <input type="number" required min={1} value={invoiceForm.billing_amount || ''} onChange={e => setInvoiceForm({ ...invoiceForm, billing_amount: Number(e.target.value) })} placeholder="0" className="erp-input" style={{ fontWeight: 700, fontFamily: 'monospace', color: '#2563eb' }} />
                </div>
                <div className="erp-field">
                  <label className="erp-label">Deskripsi Faktur / Termin</label>
                  <input type="text" placeholder="misal: Tagihan Termin Progres Milestone 50%" value={invoiceForm.description} onChange={e => setInvoiceForm({ ...invoiceForm, description: e.target.value })} className="erp-input" />
                </div>
                <div style={{ padding: 16, borderRadius: 8, background: 'var(--bg-page, #f8fafc)', border: '1px solid var(--border)', fontSize: 12, display: 'flex', flexDirection: 'column', gap: 8 }}>
                  <div style={{ display: 'flex', justifyContent: 'space-between', color: '#94a3b8' }}>
                    <span>DPP (Dasar Pengenaan Pajak):</span>
                    <strong style={{ fontFamily: 'monospace', color: 'var(--text-main)' }}>{formatIDR(invoiceForm.billing_amount)}</strong>
                  </div>
                  <div style={{ display: 'flex', justifyContent: 'space-between', color: '#94a3b8' }}>
                    <span>PPN 11%:</span>
                    <strong style={{ fontFamily: 'monospace', color: '#d97706' }}>{formatIDR(invoiceForm.billing_amount * 0.11)}</strong>
                  </div>
                  <div style={{ display: 'flex', justifyContent: 'space-between', paddingTop: 8, borderTop: '1px solid var(--border)', fontWeight: 700, fontSize: 13, color: '#2563eb' }}>
                    <span>Total Tagihan (DPP + PPN):</span>
                    <span style={{ fontFamily: 'monospace' }}>{formatIDR(invoiceForm.billing_amount * 1.11)}</span>
                  </div>
                </div>
              </div>
              <div className="erp-drawer-footer">
                <button type="button" className="erp-btn" onClick={() => setShowDirectInvoiceDrawer(false)}>Batal</button>
                <button type="submit" disabled={submitting} className="erp-btn erp-btn-primary">
                  {submitting ? <Loader2 size={14} className="erp-spin" /> : <FileText size={14} />}
                  <span>Terbitkan Invoice</span>
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* DRAWER: REVENUE RECOGNITION */}
      {showRunRecognitionDrawer && (
        <div className="erp-drawer-overlay" onClick={e => e.target === e.currentTarget && setShowRunRecognitionDrawer(false)}>
          <div className="erp-drawer erp-drawer-half" onClick={e => e.stopPropagation()}>
            <div className="erp-drawer-header">
              <span className="erp-drawer-title" style={{ fontSize: 16, fontWeight: 700 }}>Pengakuan Pendapatan PSAK 72</span>
              <button className="erp-btn-icon" onClick={() => setShowRunRecognitionDrawer(false)}><X size={16} /></button>
            </div>
            <div className="erp-drawer-body">
              <div className="erp-field">
                <label className="erp-label">Keterangan Periode Pengakuan *</label>
                <input type="text" placeholder="misal: Periode Maret 2026 (Progres 65%)" value={recPeriodDesc} onChange={e => setRecPeriodDesc(e.target.value)} className="erp-input" />
              </div>

              {calcPreview ? (
                <div style={{ padding: 16, borderRadius: 8, background: 'var(--bg-page, #f8fafc)', border: '1px solid var(--border)', display: 'flex', flexDirection: 'column', gap: 12, fontSize: 12 }}>
                  <div style={{ fontWeight: 700, color: 'var(--text-main)', fontSize: 13, display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                    <span>Kalkulasi PSAK 72 (Input Method)</span>
                    <StatusChip status="Submitted" />
                  </div>
                  <div style={{ display: 'flex', flexDirection: 'column', gap: 6, paddingTop: 8, borderTop: '1px solid var(--border)' }}>
                    {[
                      { label: 'Biaya Aktual s/d Saat Ini', value: formatIDR(calcPreview.cost_to_date) },
                      { label: 'Estimasi Total Biaya', value: formatIDR(calcPreview.estimated_total_cost) },
                      { label: 'Pendapatan Kumulatif Layak', value: formatIDR(calcPreview.cumulative_revenue), color: '#2563eb' },
                      { label: 'Sudah Diakui Sebelumnya', value: formatIDR(calcPreview.previously_recognized), color: '#94a3b8' },
                    ].map((item, i) => (
                      <div key={i} style={{ display: 'flex', justifyContent: 'space-between' }}>
                        <span style={{ color: '#94a3b8' }}>{item.label}:</span>
                        <strong style={{ fontFamily: 'monospace', color: item.color }}>{item.value}</strong>
                      </div>
                    ))}
                    <div style={{ display: 'flex', justifyContent: 'space-between', paddingTop: 8, borderTop: '1px solid var(--border)', fontWeight: 700, fontSize: 13, color: '#059669' }}>
                      <span>Pendapatan Diakui Periode Ini:</span>
                      <span style={{ fontFamily: 'monospace' }}>+{formatIDR(calcPreview.revenue_this_period)}</span>
                    </div>
                  </div>

                  <div style={{ marginTop: 12, paddingTop: 12, borderTop: '1px solid var(--border)' }}>
                    <span style={{ fontWeight: 600, color: '#94a3b8', display: 'block', marginBottom: 6 }}>Draft Jurnal Akuntansi:</span>
                    <div style={{ background: 'var(--surface)', padding: '10px 12px', borderRadius: 8, border: '1px solid var(--border)', fontFamily: 'monospace', fontSize: 11, display: 'flex', flexDirection: 'column', gap: 4 }}>
                      <div style={{ display: 'flex', justifyContent: 'space-between', color: '#2563eb' }}>
                        <span>(Dr) 1-1300 Piutang Belum Ditagih</span>
                        <span>{formatIDR(calcPreview.revenue_this_period)}</span>
                      </div>
                      <div style={{ display: 'flex', justifyContent: 'space-between', color: '#059669', paddingLeft: 16 }}>
                        <span>(Cr) 4-1000 Pendapatan Proyek</span>
                        <span>{formatIDR(calcPreview.revenue_this_period)}</span>
                      </div>
                    </div>
                  </div>
                </div>
              ) : (
                <div style={{ textAlign: 'center', padding: 32, fontSize: 12, color: '#94a3b8' }}>
                  <Loader2 size={20} className="erp-spin" style={{ color: '#059669', margin: '0 auto 8px', display: 'block' }} />
                  <span>Menyiapkan preview kalkulasi PSAK 72...</span>
                </div>
              )}
            </div>
            <div className="erp-drawer-footer">
              <button type="button" className="erp-btn" onClick={() => setShowRunRecognitionDrawer(false)}>Batal</button>
              <button
                disabled={submitting || !calcPreview}
                onClick={handleRunRecognition}
                className="erp-btn"
                style={{ background: '#059669', color: '#fff', fontWeight: 600, display: 'flex', alignItems: 'center', gap: 6 }}
              >
                {submitting ? <Loader2 size={14} className="erp-spin" /> : <Sparkles size={14} />}
                <span>Posting Pengakuan Pendapatan</span>
              </button>
            </div>
          </div>
        </div>
      )}

      {/* DELETE COST CONFIRM */}
      {showDeleteCostConfirm && (
        <div className="erp-overlay">
          <div className="erp-modal" style={{ maxWidth: 420 }}>
            <div className="erp-modal-header">
              <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                <div style={{ width: 32, height: 32, borderRadius: 8, background: 'rgba(220,38,38,0.1)', color: '#dc2626', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
                  <AlertCircle size={16} />
                </div>
                <h3 className="erp-modal-title">Hapus Biaya?</h3>
              </div>
              <button className="erp-btn-icon" onClick={() => setShowDeleteCostConfirm(null)}><X size={16} /></button>
            </div>
            <div className="erp-modal-body">
              <p style={{ fontSize: 13 }}>Apakah Anda yakin ingin menghapus pencatatan biaya ini? Tindakan ini tidak dapat dibatalkan.</p>
            </div>
            <div className="erp-modal-footer">
              <button className="erp-btn" onClick={() => setShowDeleteCostConfirm(null)}>Batal</button>
              <button className="erp-btn" style={{ background: '#dc2626', color: '#fff', fontWeight: 600 }} onClick={() => handleDeleteCost(showDeleteCostConfirm)}>
                <Trash2 size={14} />
                <span>Hapus</span>
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

export default function ProjectDetailPage() {
  return (
    <Suspense fallback={null}>
      <ProjectDetailContent />
    </Suspense>
  );
}

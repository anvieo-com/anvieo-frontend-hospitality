'use client';

import React, { useState, useEffect, useCallback } from 'react';
import Link from 'next/link';
import { api } from '@/lib/api';
import { usePerm } from '@/components/PermissionGate';
import LoadingOverlay from '@/components/LoadingOverlay';
import {
  Briefcase, Plus, Search, RefreshCw,
  Edit2, Trash2, Eye, Download, X,
  AlertCircle, DollarSign, Calendar,
  TrendingUp, PieChart, Loader2, Save, CheckCircle2
} from 'lucide-react';

const fmt = (n: number | string) => new Intl.NumberFormat('id-ID', { minimumFractionDigits: 0 }).format(Number(n));
const formatIDR = (val: number) => new Intl.NumberFormat('id-ID', { style: 'currency', currency: 'IDR', maximumFractionDigits: 0 }).format(val || 0);

interface BudgetInput {
  cost_category: string;
  budget_amount: number;
  actual_amount?: number;
}

interface MilestoneInput {
  milestone_name: string;
  milestone_order: number;
  target_date: string;
  billing_percent: number;
  billing_amount: number;
  status: string;
}

interface ProjectItem {
  id: string;
  project_code: string;
  project_name: string;
  customer_name: string;
  contract_value: number;
  contract_number?: string;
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
  created_at: string;
}

const COST_CATEGORIES = [
  { value: 'tenaga_kerja', label: 'Tenaga Kerja' },
  { value: 'material', label: 'Material & Hardware' },
  { value: 'subkontraktor', label: 'Subkontraktor / Vendor' },
  { value: 'perjalanan', label: 'Perjalanan Dinas' },
  { value: 'overhead', label: 'Overhead & Operasional' },
  { value: 'lainnya', label: 'Lainnya' },
];

const STATUS_BADGES: Record<string, { bg: string; color: string; label: string }> = {
  Active: { bg: '#dbeafe', color: '#2563eb', label: 'Active' },
  Completed: { bg: '#d1fae5', color: '#059669', label: 'Completed' },
  Planning: { bg: '#ede9fe', color: '#7c3aed', label: 'Planning' },
  OnHold: { bg: '#fef3c7', color: '#d97706', label: 'On Hold' },
  Cancelled: { bg: '#fee2e2', color: '#dc2626', label: 'Cancelled' },
};

function StatusChip({ status }: { status: string }) {
  const badge = STATUS_BADGES[status] || { bg: '#f1f5f9', color: '#475569', label: status };
  return (
    <span style={{ padding: '2px 8px', borderRadius: 10, fontSize: 10, fontWeight: 700, background: badge.bg, color: badge.color }}>
      {badge.label}
    </span>
  );
}

export default function ProjectListPage() {
  const { canCreate, canUpdate, canDelete, canRead } = usePerm('/project/list');

  const [projects, setProjects] = useState<ProjectItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const [toast, setToast] = useState<{ msg: string; ok: boolean } | null>(null);
  const notify = (msg: string, ok = true) => { setToast({ msg, ok }); setTimeout(() => setToast(null), 3500); };

  const [search, setSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState('');
  const [billingMethodFilter, setBillingMethodFilter] = useState('');
  const [page, setPage] = useState(1);
  const [totalPages, setTotalPages] = useState(1);
  const [totalItems, setTotalItems] = useState(0);

  const [showDrawer, setShowDrawer] = useState(false);
  const [drawerMode, setDrawerMode] = useState<'create' | 'edit'>('create');
  const [activeFormTab, setActiveFormTab] = useState<'general' | 'budgets' | 'milestones'>('general');
  const [submitting, setSubmitting] = useState(false);
  const [selectedProjectId, setSelectedProjectId] = useState<string | null>(null);

  const [showDeleteModal, setShowDeleteModal] = useState(false);
  const [projectToDelete, setProjectToDelete] = useState<ProjectItem | null>(null);
  const [deleting, setDeleting] = useState(false);

  const [formGeneral, setFormGeneral] = useState({
    project_code: '', project_name: '', customer_name: '', contract_value: 0,
    contract_number: '', contract_date: '', start_date: '', end_date: '',
    billing_method: 'milestone', project_manager_name: '',
    estimated_total_cost: 0, estimated_hours: 0, status: 'Active', notes: '',
  });

  const [formBudgets, setFormBudgets] = useState<BudgetInput[]>([
    { cost_category: 'tenaga_kerja', budget_amount: 0 },
    { cost_category: 'material', budget_amount: 0 },
    { cost_category: 'subkontraktor', budget_amount: 0 },
    { cost_category: 'perjalanan', budget_amount: 0 },
    { cost_category: 'overhead', budget_amount: 0 },
  ]);

  const [formMilestones, setFormMilestones] = useState<MilestoneInput[]>([
    { milestone_name: 'Kickoff & Requirement Blueprint', milestone_order: 1, target_date: '', billing_percent: 20, billing_amount: 0, status: 'Pending' },
    { milestone_name: 'Core System Development & Testing', milestone_order: 2, target_date: '', billing_percent: 40, billing_amount: 0, status: 'Pending' },
    { milestone_name: 'User Acceptance Test (UAT)', milestone_order: 3, target_date: '', billing_percent: 20, billing_amount: 0, status: 'Pending' },
    { milestone_name: 'Go-Live & BAST Final Handover', milestone_order: 4, target_date: '', billing_percent: 20, billing_amount: 0, status: 'Pending' },
  ]);

  const fetchProjects = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      let query = `/project/list?page=${page}&limit=20`;
      if (statusFilter) query += `&status=${statusFilter}`;
      if (billingMethodFilter) query += `&billing_method=${billingMethodFilter}`;
      if (search) query += `&search=${encodeURIComponent(search)}`;
      const res = await api.get(query);
      if (res.success) {
        setProjects(res.data || []);
        setTotalPages(res.total_pages || 1);
        setTotalItems(res.total || 0);
      }
    } catch (err: any) {
      console.error(err);
      setError(err.message || 'Gagal memuat daftar proyek');
    } finally {
      setLoading(false);
    }
  }, [page, statusFilter, billingMethodFilter, search]);

  useEffect(() => { fetchProjects(); }, [fetchProjects]);

  const handleSearchSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    setPage(1);
    fetchProjects();
  };

  const openCreateDrawer = () => {
    setDrawerMode('create');
    setSelectedProjectId(null);
    setActiveFormTab('general');
    setFormGeneral({
      project_code: '', project_name: '', customer_name: '', contract_value: 0,
      contract_number: '', contract_date: '', start_date: new Date().toISOString().split('T')[0],
      end_date: '', billing_method: 'milestone', project_manager_name: '',
      estimated_total_cost: 0, estimated_hours: 0, status: 'Active', notes: '',
    });
    setFormBudgets([
      { cost_category: 'tenaga_kerja', budget_amount: 0 },
      { cost_category: 'material', budget_amount: 0 },
      { cost_category: 'subkontraktor', budget_amount: 0 },
      { cost_category: 'perjalanan', budget_amount: 0 },
      { cost_category: 'overhead', budget_amount: 0 },
    ]);
    setFormMilestones([
      { milestone_name: 'Kickoff & Requirement Blueprint', milestone_order: 1, target_date: '', billing_percent: 20, billing_amount: 0, status: 'Pending' },
      { milestone_name: 'Core System Development & Testing', milestone_order: 2, target_date: '', billing_percent: 40, billing_amount: 0, status: 'Pending' },
      { milestone_name: 'User Acceptance Test (UAT)', milestone_order: 3, target_date: '', billing_percent: 20, billing_amount: 0, status: 'Pending' },
      { milestone_name: 'Go-Live & BAST Final Handover', milestone_order: 4, target_date: '', billing_percent: 20, billing_amount: 0, status: 'Pending' },
    ]);
    setShowDrawer(true);
  };

  const openEditDrawer = async (project: ProjectItem) => {
    setDrawerMode('edit');
    setSelectedProjectId(project.id);
    setActiveFormTab('general');
    try {
      const res = await api.get(`/project/list/${project.id}`);
      if (res.success && res.data) {
        const d = res.data;
        setFormGeneral({
          project_code: d.project_code || '', project_name: d.project_name || '',
          customer_name: d.customer_name || '', contract_value: d.contract_value || 0,
          contract_number: d.contract_number || '', contract_date: d.contract_date || '',
          start_date: d.start_date || '', end_date: d.end_date || '',
          billing_method: d.billing_method || 'milestone',
          project_manager_name: d.project_manager_name || '',
          estimated_total_cost: d.estimated_total_cost || 0,
          estimated_hours: d.estimated_hours || 0, status: d.status || 'Active',
          notes: d.notes || '',
        });
        if (d.budgets && d.budgets.length > 0) {
          setFormBudgets(d.budgets.map((b: any) => ({ cost_category: b.cost_category, budget_amount: b.budget_amount, actual_amount: b.actual_amount })));
        }
        if (d.milestones && d.milestones.length > 0) {
          setFormMilestones(d.milestones.map((m: any) => ({
            milestone_name: m.milestone_name, milestone_order: m.milestone_order,
            target_date: m.target_date || '', billing_percent: m.billing_percent,
            billing_amount: m.billing_amount, status: m.status,
          })));
        }
        setShowDrawer(true);
      }
    } catch (err: any) { notify(err?.message || 'Gagal mengambil rincian proyek', false); }
  };

  const handleSaveProject = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!formGeneral.project_name.trim()) { notify('Nama proyek harus diisi', false); return; }
    setSubmitting(true);
    try {
      const payload: any = {
        ...formGeneral,
        contract_value: Number(formGeneral.contract_value),
        estimated_total_cost: Number(formGeneral.estimated_total_cost),
        estimated_hours: Number(formGeneral.estimated_hours),
        budgets: formBudgets.map(b => ({ cost_category: b.cost_category, budget_amount: Number(b.budget_amount) || 0 })),
        milestones: formMilestones.map((m, idx) => ({
          milestone_name: m.milestone_name, milestone_order: idx + 1,
          target_date: m.target_date || null, billing_percent: Number(m.billing_percent) || 0,
          billing_amount: (Number(formGeneral.contract_value) * (Number(m.billing_percent) || 0)) / 100,
          status: m.status || 'Pending',
        })),
      };
      if (drawerMode === 'create') {
        const res = await api.post('/project/list', payload);
        if (res.success) { setShowDrawer(false); fetchProjects(); notify('Proyek berhasil dibuat'); }
      } else {
        const res = await api.put(`/project/list/${selectedProjectId}`, payload);
        if (res.success) { setShowDrawer(false); fetchProjects(); notify('Proyek berhasil diperbarui'); }
      }
    } catch (err: any) { notify(err?.message || 'Gagal menyimpan proyek', false); }
    finally { setSubmitting(false); }
  };

  const handleDelete = async () => {
    if (!projectToDelete) return;
    setDeleting(true);
    try {
      const res = await api.delete(`/project/list/${projectToDelete.id}`);
      if (res.success) { setShowDeleteModal(false); setProjectToDelete(null); fetchProjects(); notify('Proyek berhasil dihapus'); }
    } catch (err: any) { notify(err?.message || 'Gagal menghapus proyek', false); }
    finally { setDeleting(false); }
  };

  const handleContractValueChange = (val: number) => {
    setFormGeneral(prev => ({ ...prev, contract_value: val }));
    setFormMilestones(prev => prev.map(m => ({ ...m, billing_amount: (val * (m.billing_percent || 0)) / 100 })));
  };

  const handleExportCSV = () => {
    if (!projects.length) return;
    const headers = ['Kode Proyek', 'Nama Proyek', 'Customer', 'Nilai Kontrak', 'Metode Billing', 'Progres (%)', 'Biaya Aktual', 'Revenue Diakui', 'Status'];
    const rows = projects.map(p => [
      `"${p.project_code}"`, `"${p.project_name.replace(/"/g, '""')}"`,
      `"${(p.customer_name || '').replace(/"/g, '""')}"`, p.contract_value,
      p.billing_method, p.progress_percent, p.actual_cost, p.revenue_recognized, p.status,
    ]);
    const csvContent = 'data:text/csv;charset=utf-8,' + [headers.join(','), ...rows.map(r => r.join(','))].join('\n');
    const link = document.createElement('a');
    link.setAttribute('href', encodeURI(csvContent));
    link.setAttribute('download', `Daftar_Proyek_${new Date().toISOString().split('T')[0]}.csv`);
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
  };

  const totalContract = projects.reduce((acc, p) => acc + (p.contract_value || 0), 0);
  const totalCost = projects.reduce((acc, p) => acc + (p.actual_cost || 0), 0);
  const totalRev = projects.reduce((acc, p) => acc + (p.revenue_recognized || 0), 0);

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
          <div style={{ width: 40, height: 40, borderRadius: 8, background: 'rgba(37,99,235,0.1)', color: '#2563eb', display: 'flex', alignItems: 'center', justifyContent: 'center', flexShrink: 0 }}>
            <Briefcase size={20} />
          </div>
          <div>
            <h1 className="erp-topbar-title">Daftar Proyek</h1>
            <p className="erp-topbar-sub">Kelola Proyek, Nilai Kontrak, Alokasi Budget, dan Milestone Termin BAST</p>
          </div>
        </div>
        <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
          <button onClick={handleExportCSV} className="erp-btn" style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
            <Download size={14} />
            <span>Export CSV</span>
          </button>
          {canCreate && (
            <button onClick={openCreateDrawer} className="erp-btn erp-btn-primary" style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
              <Plus size={16} />
              <span>Tambah Proyek Baru</span>
            </button>
          )}
        </div>
      </div>

      {/* Main Body */}
      <div className="erp-scroll">
        <div style={{ display: 'flex', flexDirection: 'column', gap: 20, paddingBottom: 48 }}>
          {/* Summary Cards */}
          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(200px, 1fr))', gap: 16 }}>
            {[
              { label: 'Total Nilai Kontrak', value: formatIDR(totalContract), color: '#2563eb', icon: <DollarSign size={20} /> },
              { label: 'Revenue PSAK 72', value: formatIDR(totalRev), color: '#059669', icon: <TrendingUp size={20} /> },
              { label: 'Total Biaya Aktual', value: formatIDR(totalCost), color: '#d97706', icon: <PieChart size={20} /> },
              { label: 'Total Proyek', value: `${totalItems} Proyek`, color: 'var(--text-main)', icon: <Briefcase size={20} /> },
            ].map((kpi, i) => (
              <div key={i} className="erp-card" style={{ padding: 16, display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
                <div>
                  <span style={{ fontSize: 11, fontWeight: 700, textTransform: 'uppercase', letterSpacing: '0.5px', color: '#94a3b8' }}>{kpi.label}</span>
                  <h4 style={{ fontSize: 18, fontWeight: 700, marginTop: 4, color: kpi.color, fontFamily: 'monospace' }}>{kpi.value}</h4>
                </div>
                <div style={{ width: 40, height: 40, borderRadius: 8, background: `${kpi.color}15`, color: kpi.color, display: 'flex', alignItems: 'center', justifyContent: 'center', flexShrink: 0 }}>
                  {kpi.icon}
                </div>
              </div>
            ))}
          </div>

          {/* Filter Bar */}
          <div className="erp-card" style={{ padding: 16 }}>
            <form onSubmit={handleSearchSubmit} style={{ display: 'flex', flexWrap: 'wrap', alignItems: 'center', justifyContent: 'space-between', gap: 12 }}>
              <div style={{ display: 'flex', flexWrap: 'wrap', alignItems: 'center', gap: 12, flex: 1 }}>
                <div style={{ position: 'relative', flex: 1, minWidth: 240 }}>
                  <Search size={15} style={{ position: 'absolute', left: 12, top: 10, color: '#94a3b8' }} />
                  <input type="text" placeholder="Cari kode proyek, nama, customer..." value={search} onChange={e => setSearch(e.target.value)} className="erp-input" style={{ paddingLeft: 36 }} />
                </div>
                <select value={statusFilter} onChange={e => { setStatusFilter(e.target.value); setPage(1); }} className="erp-select" style={{ width: 160 }}>
                  <option value="">Semua Status</option>
                  <option value="Active">Active</option>
                  <option value="Completed">Completed</option>
                  <option value="Planning">Planning</option>
                  <option value="OnHold">On Hold</option>
                  <option value="Cancelled">Cancelled</option>
                </select>
                <select value={billingMethodFilter} onChange={e => { setBillingMethodFilter(e.target.value); setPage(1); }} className="erp-select" style={{ width: 176 }}>
                  <option value="">Semua Metode Billing</option>
                  <option value="milestone">Milestone Termin</option>
                  <option value="progress">Progress Fisik (PSAK 72)</option>
                  <option value="time_material">Time & Material</option>
                  <option value="fixed_price">Fixed Price</option>
                </select>
              </div>
              <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                <button type="submit" className="erp-btn erp-btn-primary">Cari</button>
                <button type="button" onClick={() => { setSearch(''); setStatusFilter(''); setBillingMethodFilter(''); setPage(1); }} className="erp-btn">
                  <RefreshCw size={14} />
                  <span>Reset</span>
                </button>
              </div>
            </form>
          </div>

          {/* Table */}
          <div className="erp-card" style={{ overflow: 'hidden' }}>
            <div style={{ overflowX: 'auto' }}>
              <table className="erp-table">
                <thead>
                  <tr>
                    <th>Kode & Proyek</th>
                    <th>Customer</th>
                    <th>Nilai Kontrak</th>
                    <th>Metode Billing</th>
                    <th>Progres</th>
                    <th>Biaya Aktual</th>
                    <th>Gross Margin</th>
                    <th>Status</th>
                    <th style={{ textAlign: 'right' }}>Aksi</th>
                  </tr>
                </thead>
                <tbody>
                  {loading ? (
                    <tr><td colSpan={9} style={{ textAlign: 'center', padding: 48 }}><Loader2 size={24} className="erp-spin" style={{ color: '#2563eb', margin: '0 auto 8px', display: 'block' }} /><p style={{ fontSize: 12, color: '#94a3b8' }}>Memuat data proyek...</p></td></tr>
                  ) : projects.length === 0 ? (
                    <tr><td colSpan={9} style={{ textAlign: 'center', padding: 48 }}><p style={{ fontSize: 13, fontWeight: 600 }}>Tidak ada proyek ditemukan</p><p style={{ fontSize: 12, color: '#94a3b8', marginTop: 4 }}>Coba sesuaikan filter atau buat proyek baru</p></td></tr>
                  ) : (
                    projects.map((p) => {
                      const margin = (p.revenue_recognized || 0) - (p.actual_cost || 0);
                      const marginPct = (p.revenue_recognized || 0) > 0 ? Math.round((margin / p.revenue_recognized) * 100) : 0;
                      return (
                        <tr key={p.id}>
                          <td>
                            <div style={{ display: 'flex', flexDirection: 'column' }}>
                              <Link href={`/project/list/${p.id}`} style={{ fontWeight: 600, color: '#2563eb', textDecoration: 'none' }}>{p.project_code}</Link>
                              <span style={{ fontWeight: 500, color: 'var(--text-main)', marginTop: 2 }}>{p.project_name}</span>
                              {p.project_manager_name && <span style={{ fontSize: 11, color: '#94a3b8' }}>PM: {p.project_manager_name}</span>}
                            </div>
                          </td>
                          <td><span style={{ fontWeight: 500, color: 'var(--text-main)' }}>{p.customer_name || '-'}</span></td>
                          <td><strong style={{ color: 'var(--text-main)' }}>{formatIDR(p.contract_value)}</strong></td>
                          <td>
                            <span style={{ textTransform: 'capitalize', fontSize: 11, fontWeight: 600, padding: '2px 8px', borderRadius: 6, background: 'var(--border)' }}>
                              {p.billing_method ? p.billing_method.replace('_', ' ') : '-'}
                            </span>
                          </td>
                          <td>
                            <div style={{ width: 110 }}>
                              <div style={{ fontSize: 11, fontWeight: 700, color: '#2563eb', marginBottom: 4 }}>{p.progress_percent}%</div>
                              <div style={{ width: '100%', height: 6, background: 'var(--border)', borderRadius: 3, overflow: 'hidden' }}>
                                <div style={{ width: `${Math.min(100, p.progress_percent)}%`, height: '100%', background: '#2563eb', borderRadius: 3 }} />
                              </div>
                            </div>
                          </td>
                          <td><span style={{ color: '#d97706', fontWeight: 600 }}>{formatIDR(p.actual_cost)}</span></td>
                          <td>
                            <div style={{ display: 'flex', flexDirection: 'column' }}>
                              <span style={{ fontWeight: 600, color: margin >= 0 ? '#059669' : '#dc2626' }}>{formatIDR(margin)}</span>
                              <span style={{ fontSize: 11, color: '#94a3b8' }}>({marginPct}%)</span>
                            </div>
                          </td>
                          <td><StatusChip status={p.status} /></td>
                          <td style={{ textAlign: 'right' }}>
                            <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'flex-end', gap: 4 }}>
                              <Link href={`/project/list/${p.id}`} className="erp-btn-icon" title="Lihat Detail"><Eye size={15} /></Link>
                              {canUpdate && (
                                <button onClick={() => openEditDrawer(p)} className="erp-btn-icon" style={{ color: '#2563eb' }} title="Edit"><Edit2 size={15} /></button>
                              )}
                              {canDelete && (
                                <button onClick={() => { setProjectToDelete(p); setShowDeleteModal(true); }} className="erp-btn-icon" style={{ color: '#dc2626' }} title="Hapus"><Trash2 size={15} /></button>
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
            <div className="erp-card-footer">
              <span style={{ fontSize: 12, color: '#94a3b8' }}>
                Halaman <strong>{page}</strong> dari <strong>{totalPages}</strong> ({totalItems} Proyek)
              </span>
              <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                <button disabled={page <= 1} onClick={() => setPage(p => Math.max(1, p - 1))} className="erp-btn-icon">&lt;</button>
                <button disabled={page >= totalPages} onClick={() => setPage(p => Math.min(totalPages, p + 1))} className="erp-btn-icon">&gt;</button>
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* DRAWER: CREATE / EDIT PROJECT */}
      {showDrawer && (
        <div className="erp-drawer-overlay" onClick={e => e.target === e.currentTarget && setShowDrawer(false)}>
          <div className="erp-drawer" style={{ width: 800, minWidth: 800, maxWidth: 800 }} onClick={e => e.stopPropagation()}>
            <div className="erp-drawer-header">
              <div>
                <span className="erp-drawer-title" style={{ fontSize: 16, fontWeight: 700 }}>
                  {drawerMode === 'create' ? 'Tambah Proyek Baru' : 'Edit Data Proyek'}
                </span>
                <p style={{ fontSize: 12, color: '#94a3b8', marginTop: 2 }}>Isi informasi proyek, alokasi budget, dan target milestone</p>
              </div>
              <button className="erp-btn-icon" onClick={() => setShowDrawer(false)}><X size={18} /></button>
            </div>

            {/* Tabs */}
            <div style={{ display: 'flex', borderBottom: '1px solid var(--border)', padding: '0 24px', background: 'var(--bg-page, #f8fafc)' }}>
              {[
                { id: 'general' as const, label: '1. Informasi Umum' },
                { id: 'budgets' as const, label: '2. Anggaran Budget' },
                { id: 'milestones' as const, label: '3. Milestone Termin' },
              ].map(tab => (
                <button
                  key={tab.id}
                  type="button"
                  onClick={() => setActiveFormTab(tab.id)}
                  style={{
                    padding: '10px 16px', fontSize: 12, fontWeight: 600,
                    borderBottom: `2px solid ${activeFormTab === tab.id ? '#2563eb' : 'transparent'}`,
                    color: activeFormTab === tab.id ? '#2563eb' : '#94a3b8',
                  }}
                >
                  {tab.label}
                </button>
              ))}
            </div>

            <form onSubmit={handleSaveProject}>
              <div className="erp-drawer-body">
                {/* TAB 1: GENERAL */}
                {activeFormTab === 'general' && (
                  <div style={{ display: 'flex', flexDirection: 'column', gap: 16 }}>
                    <div className="erp-form-row">
                      <div className="erp-field">
                        <label className="erp-label">Nama Proyek *</label>
                        <input type="text" required value={formGeneral.project_name} onChange={e => setFormGeneral({ ...formGeneral, project_name: e.target.value })} placeholder="misal: Implementasi ERP 2026" className="erp-input" />
                      </div>
                      <div className="erp-field">
                        <label className="erp-label">Klien / Customer *</label>
                        <input type="text" required value={formGeneral.customer_name} onChange={e => setFormGeneral({ ...formGeneral, customer_name: e.target.value })} placeholder="misal: PT Maju Bersama" className="erp-input" />
                      </div>
                    </div>
                    <div className="erp-form-row">
                      <div className="erp-field">
                        <label className="erp-label">Nilai Kontrak (IDR) *</label>
                        <input type="number" required min={0} value={formGeneral.contract_value || ''} onChange={e => handleContractValueChange(Number(e.target.value))} placeholder="0" className="erp-input" style={{ fontWeight: 700, fontFamily: 'monospace', color: '#2563eb' }} />
                      </div>
                      <div className="erp-field">
                        <label className="erp-label">Nomor Kontrak</label>
                        <input type="text" value={formGeneral.contract_number} onChange={e => setFormGeneral({ ...formGeneral, contract_number: e.target.value })} placeholder="misal: CTR/2026/001" className="erp-input" />
                      </div>
                      <div className="erp-field">
                        <label className="erp-label">Metode Billing</label>
                        <select value={formGeneral.billing_method} onChange={e => setFormGeneral({ ...formGeneral, billing_method: e.target.value })} className="erp-select">
                          <option value="milestone">Milestone Termin</option>
                          <option value="progress">Progress Fisik (PSAK 72)</option>
                          <option value="time_material">Time & Material</option>
                          <option value="fixed_price">Fixed Price</option>
                        </select>
                      </div>
                    </div>
                    <div className="erp-form-row">
                      <div className="erp-field">
                        <label className="erp-label">Project Manager (PM)</label>
                        <input type="text" value={formGeneral.project_manager_name} onChange={e => setFormGeneral({ ...formGeneral, project_manager_name: e.target.value })} placeholder="misal: Ahmad Fadillah" className="erp-input" />
                      </div>
                      <div className="erp-field">
                        <label className="erp-label">Tanggal Mulai</label>
                        <input type="date" value={formGeneral.start_date} onChange={e => setFormGeneral({ ...formGeneral, start_date: e.target.value })} className="erp-input" />
                      </div>
                      <div className="erp-field">
                        <label className="erp-label">Tanggal Selesai</label>
                        <input type="date" value={formGeneral.end_date} onChange={e => setFormGeneral({ ...formGeneral, end_date: e.target.value })} className="erp-input" />
                      </div>
                    </div>
                    <div className="erp-form-row">
                      <div className="erp-field">
                        <label className="erp-label">Estimasi Total Biaya</label>
                        <input type="number" min={0} value={formGeneral.estimated_total_cost || ''} onChange={e => setFormGeneral({ ...formGeneral, estimated_total_cost: Number(e.target.value) })} placeholder="0" className="erp-input" style={{ fontFamily: 'monospace', fontWeight: 600 }} />
                      </div>
                      <div className="erp-field">
                        <label className="erp-label">Estimasi Jam Kerja</label>
                        <input type="number" min={0} value={formGeneral.estimated_hours || ''} onChange={e => setFormGeneral({ ...formGeneral, estimated_hours: Number(e.target.value) })} placeholder="0" className="erp-input" style={{ fontFamily: 'monospace', fontWeight: 600 }} />
                      </div>
                      <div className="erp-field">
                        <label className="erp-label">Status Proyek</label>
                        <select value={formGeneral.status} onChange={e => setFormGeneral({ ...formGeneral, status: e.target.value })} className="erp-select">
                          <option value="Active">Active</option>
                          <option value="Planning">Planning</option>
                          <option value="Completed">Completed</option>
                          <option value="OnHold">On Hold</option>
                          <option value="Cancelled">Cancelled</option>
                        </select>
                      </div>
                    </div>
                    <div className="erp-field">
                      <label className="erp-label">Catatan Proyek</label>
                      <textarea rows={3} value={formGeneral.notes} onChange={e => setFormGeneral({ ...formGeneral, notes: e.target.value })} placeholder="Deskripsi ruang lingkup, detail SOW, atau catatan penting..." className="erp-textarea" />
                    </div>
                  </div>
                )}

                {/* TAB 2: BUDGETS */}
                {activeFormTab === 'budgets' && (
                  <div style={{ display: 'flex', flexDirection: 'column', gap: 16 }}>
                    <p style={{ fontSize: 12, color: '#94a3b8' }}>Tentukan alokasi batas budget pengeluaran biaya proyek per kategori.</p>
                    <div style={{ border: '1px solid var(--border)', borderRadius: 8, overflow: 'hidden' }}>
                      <table className="erp-table">
                        <thead><tr><th>Kategori Biaya</th><th>Alokasi Anggaran (IDR)</th></tr></thead>
                        <tbody>
                          {formBudgets.map((b, idx) => (
                            <tr key={idx}>
                              <td style={{ textTransform: 'capitalize', fontWeight: 600, fontSize: 12 }}>{COST_CATEGORIES.find(c => c.value === b.cost_category)?.label || b.cost_category}</td>
                              <td>
                                <input type="number" min={0} value={b.budget_amount} onChange={e => { const updated = [...formBudgets]; updated[idx].budget_amount = Number(e.target.value); setFormBudgets(updated); }} className="erp-input" style={{ fontFamily: 'monospace', fontWeight: 600 }} />
                              </td>
                            </tr>
                          ))}
                        </tbody>
                      </table>
                    </div>
                    <div style={{ padding: '10px 14px', borderRadius: 8, background: 'rgba(37,99,235,0.1)', border: '1px solid rgba(37,99,235,0.2)', fontSize: 12, display: 'flex', justifyContent: 'space-between', alignItems: 'center', fontWeight: 600, color: '#2563eb' }}>
                      <span>Total Alokasi Anggaran:</span>
                      <strong style={{ fontFamily: 'monospace', fontSize: 13 }}>{formatIDR(formBudgets.reduce((acc, b) => acc + (b.budget_amount || 0), 0))}</strong>
                    </div>
                  </div>
                )}

                {/* TAB 3: MILESTONES */}
                {activeFormTab === 'milestones' && (
                  <div style={{ display: 'flex', flexDirection: 'column', gap: 16 }}>
                    <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
                      <p style={{ fontSize: 12, color: '#94a3b8' }}>Atur tahapan milestone penagihan dan bobot termin persentasenya.</p>
                      <button type="button" onClick={() => setFormMilestones(prev => [...prev, { milestone_name: `Milestone ${prev.length + 1}`, milestone_order: prev.length + 1, target_date: '', billing_percent: 0, billing_amount: 0, status: 'Pending' }])} className="erp-btn" style={{ fontSize: 12, fontWeight: 600, color: '#2563eb' }}>
                        + Tambah Milestone
                      </button>
                    </div>
                    <div style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
                      {formMilestones.map((m, idx) => (
                        <div key={idx} style={{ padding: 12, border: '1px solid var(--border)', borderRadius: 8, background: 'var(--bg-page, #f8fafc)', display: 'flex', flexDirection: 'column', gap: 10 }}>
                          <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
                            <span style={{ fontWeight: 600, fontSize: 12, color: '#2563eb' }}>Termin #{idx + 1}</span>
                            {formMilestones.length > 1 && (
                              <button type="button" onClick={() => setFormMilestones(formMilestones.filter((_, i) => i !== idx))} style={{ color: '#dc2626', fontSize: 12, fontWeight: 600, background: 'none', border: 'none', cursor: 'pointer' }}>Hapus</button>
                            )}
                          </div>
                          <div className="erp-form-row">
                            <div className="erp-field" style={{ gridColumn: 'span 2' }}>
                              <label className="erp-label">Nama Milestone / BAST</label>
                              <input type="text" value={m.milestone_name} onChange={e => { const updated = [...formMilestones]; updated[idx].milestone_name = e.target.value; setFormMilestones(updated); }} className="erp-input" />
                            </div>
                            <div className="erp-field">
                              <label className="erp-label">Target Tanggal</label>
                              <input type="date" value={m.target_date} onChange={e => { const updated = [...formMilestones]; updated[idx].target_date = e.target.value; setFormMilestones(updated); }} className="erp-input" />
                            </div>
                          </div>
                          <div className="erp-form-row">
                            <div className="erp-field">
                              <label className="erp-label">Bobot Persentase (%)</label>
                              <input type="number" min={0} max={100} value={m.billing_percent} onChange={e => { const pct = Number(e.target.value); const updated = [...formMilestones]; updated[idx].billing_percent = pct; updated[idx].billing_amount = (Number(formGeneral.contract_value) * pct) / 100; setFormMilestones(updated); }} className="erp-input" style={{ fontFamily: 'monospace', fontWeight: 600 }} />
                            </div>
                            <div className="erp-field">
                              <label className="erp-label">Estimasi Nilai Tagihan</label>
                              <div className="erp-input" style={{ background: 'var(--border)', fontWeight: 700, fontFamily: 'monospace', color: '#2563eb', display: 'flex', alignItems: 'center' }}>
                                {formatIDR((Number(formGeneral.contract_value) * (m.billing_percent || 0)) / 100)}
                              </div>
                            </div>
                          </div>
                        </div>
                      ))}
                    </div>
                    <div style={{ padding: '10px 14px', borderRadius: 8, background: 'rgba(217,119,6,0.1)', border: '1px solid rgba(217,119,6,0.2)', fontSize: 12, display: 'flex', justifyContent: 'space-between', alignItems: 'center', fontWeight: 600, color: '#d97706' }}>
                      <span>Total Bobot Persentase:</span>
                      <strong style={{ fontFamily: 'monospace', fontSize: 13, color: formMilestones.reduce((acc, m) => acc + (m.billing_percent || 0), 0) === 100 ? '#059669' : '#dc2626' }}>
                        {formMilestones.reduce((acc, m) => acc + (m.billing_percent || 0), 0)}% (Harus 100%)
                      </strong>
                    </div>
                  </div>
                )}
              </div>

              <div className="erp-drawer-footer">
                <button type="button" className="erp-btn" onClick={() => setShowDrawer(false)}>Batal</button>
                <button type="submit" disabled={submitting} className="erp-btn erp-btn-primary">
                  {submitting ? <Loader2 size={14} className="erp-spin" /> : <Save size={14} />}
                  <span>{drawerMode === 'create' ? 'Simpan Proyek' : 'Perbarui Proyek'}</span>
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* DELETE CONFIRM MODAL */}
      {showDeleteModal && projectToDelete && (
        <div className="erp-overlay">
          <div className="erp-modal" style={{ maxWidth: 420 }}>
            <div className="erp-modal-header">
              <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                <div style={{ width: 32, height: 32, borderRadius: 8, background: 'rgba(220,38,38,0.1)', color: '#dc2626', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
                  <AlertCircle size={16} />
                </div>
                <h3 className="erp-modal-title">Konfirmasi Hapus Proyek</h3>
              </div>
              <button className="erp-btn-icon" onClick={() => setShowDeleteModal(false)}><X size={16} /></button>
            </div>
            <div className="erp-modal-body">
              <p style={{ fontSize: 13, marginBottom: 8 }}>
                Apakah Anda yakin ingin menghapus proyek <strong style={{ color: '#dc2626' }}>{projectToDelete.project_code} - {projectToDelete.project_name}</strong>?
              </p>
              <p style={{ fontSize: 12, color: '#94a3b8' }}>
                Semua data terkait termasuk budget, milestone, timesheet, dan riwayat biaya akan ikut dihapus permanen.
              </p>
            </div>
            <div className="erp-modal-footer">
              <button className="erp-btn" onClick={() => setShowDeleteModal(false)}>Batal</button>
              <button disabled={deleting} onClick={handleDelete} className="erp-btn" style={{ background: '#dc2626', color: '#fff', fontWeight: 600 }}>
                {deleting ? <Loader2 size={14} className="erp-spin" /> : <Trash2 size={14} />}
                <span>Hapus Permanen</span>
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

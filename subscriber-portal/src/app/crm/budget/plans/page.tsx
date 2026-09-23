'use client';

import React, { useState, useEffect, useCallback } from 'react';
import { api } from '@/lib/api';
import { usePerm } from '@/components/PermissionGate';
import LoadingOverlay from '@/components/LoadingOverlay';
import {
  FileText, Plus, RefreshCw, Trash2, ChevronLeft, ChevronRight, Search, CheckCircle2,
  Clock, AlertTriangle, TrendingUp, Target, Edit, Download, X, DollarSign, Layers
} from 'lucide-react';
import { useToast } from '@/components/ToastProvider';

const fmt = (n: number | string) => new Intl.NumberFormat('id-ID', { minimumFractionDigits: 0 }).format(Number(n) || 0);
const formatIDR = (num: number) => new Intl.NumberFormat('id-ID', { style: 'currency', currency: 'IDR', maximumFractionDigits: 0 }).format(num || 0);
const fmtDate = (s?: string | null) =>
  s ? new Date(s).toLocaleDateString('id-ID', { day: 'numeric', month: 'short', year: 'numeric' }) : '-';

interface Budget {
  id: string;
  name: string;
  year: number;
  status: string;
  version: number;
  total_revenue_budget: number;
  total_cost_budget: number;
  total_campaign_budget: number;
  total_commission_budget: number;
  created_at?: string;
}

const STATUS_BADGES: Record<string, { bg: string; color: string; label: string }> = {
  draft: { bg: '#f1f5f9', color: '#475569', label: 'Draft' },
  submitted: { bg: '#fef3c7', color: '#d97706', label: 'Diajukan' },
  approved: { bg: '#d1fae5', color: '#059669', label: 'Disetujui' },
  rejected: { bg: '#fee2e2', color: '#dc2626', label: 'Ditolak' },
  closed: { bg: '#dbeafe', color: '#2563eb', label: 'Ditutup' },
};

export default function BudgetPlansPage() {
  const { canCreate, canDelete, canRead } = usePerm('/crm/budgets');

  const [budgets, setBudgets] = useState<Budget[]>([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState('');
  const [searchInput, setSearchInput] = useState('');
  const [yearFilter, setYearFilter] = useState('');
  const [statusFilter, setStatusFilter] = useState('');
  const [page, setPage] = useState(1);
  const [total, setTotal] = useState(0);
  const [totalPages, setTotalPages] = useState(1);

  // Modals & Drawers
  const [isFormOpen, setIsFormOpen] = useState(false);
  const [deleteTarget, setDeleteTarget] = useState<Budget | null>(null);
  const [editingBudget, setEditingBudget] = useState<Budget | null>(null);

  // Form State
  const [formData, setFormData] = useState({
    name: '',
    year: new Date().getFullYear(),
    version: 1,
    status: 'draft',
    total_revenue_budget: 0,
    total_cost_budget: 0,
    total_campaign_budget: 0,
    total_commission_budget: 0,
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
      if (yearFilter) params.set('year', yearFilter);
      if (statusFilter) params.set('status', statusFilter);
      const res = await api.get(`/crm/budgets?${params.toString()}`);
      setBudgets(res.data || []);
      setTotal(res.total || 0);
      setTotalPages(res.total_pages || 1);
    } catch (e: any) { notify(e?.message || 'Gagal memuat data budget', false); }
    finally { setLoading(false); }
  }, [page, search, yearFilter, statusFilter]);

  useEffect(() => { fetchData(); }, [fetchData]);

  const summary = {
    total,
    revenue: budgets.reduce((s, b) => s + Number(b.total_revenue_budget || 0), 0),
    cost: budgets.reduce((s, b) => s + Number(b.total_cost_budget || 0), 0),
    approved: budgets.filter((b) => b.status === 'approved').length,
  };

  const openCreateModal = () => {
    setEditingBudget(null);
    setFormData({
      name: `Rencana Anggaran Sales ${new Date().getFullYear()}`,
      year: new Date().getFullYear(),
      version: 1,
      status: 'draft',
      total_revenue_budget: 0,
      total_cost_budget: 0,
      total_campaign_budget: 0,
      total_commission_budget: 0,
    });
    setIsFormOpen(true);
  };

  const openEditModal = (b: Budget) => {
    setEditingBudget(b);
    setFormData({
      name: b.name || '',
      year: b.year || new Date().getFullYear(),
      version: b.version || 1,
      status: b.status || 'draft',
      total_revenue_budget: Number(b.total_revenue_budget) || 0,
      total_cost_budget: Number(b.total_cost_budget) || 0,
      total_campaign_budget: Number(b.total_campaign_budget) || 0,
      total_commission_budget: Number(b.total_commission_budget) || 0,
    });
    setIsFormOpen(true);
  };

  const handleSaveBudget = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!formData.name.trim()) return notify('Nama rencana anggaran wajib diisi', false);
    setFormSaving(true);
    try {
      const payload = {
        ...formData,
        year: Number(formData.year) || new Date().getFullYear(),
        version: Number(formData.version) || 1,
        total_revenue_budget: Number(formData.total_revenue_budget) || 0,
        total_cost_budget: Number(formData.total_cost_budget) || 0,
        total_campaign_budget: Number(formData.total_campaign_budget) || 0,
        total_commission_budget: Number(formData.total_commission_budget) || 0,
      };
      if (editingBudget) {
        await api.put(`/crm/budgets/${editingBudget.id}`, payload);
        notify('Rencana anggaran berhasil diperbarui');
      } else {
        await api.post('/crm/budgets', payload);
        notify('Rencana anggaran baru berhasil dibuat');
      }
      setIsFormOpen(false);
      fetchData();
    } catch (err: any) {
      notify(err?.message || 'Gagal menyimpan rencana anggaran', false);
    } finally {
      setFormSaving(false);
    }
  };

  const handleDelete = async () => {
    if (!deleteTarget) return;
    try {
      await api.delete(`/crm/budgets/${deleteTarget.id}`);
      notify('Rencana anggaran berhasil dihapus');
      setDeleteTarget(null);
      fetchData();
    } catch (e: any) { notify(e?.message || 'Gagal menghapus rencana anggaran', false); }
  };

  const handleExport = () => {
    try {
      const header = 'Nama Rencana,Tahun,Versi,Target Pendapatan,Biaya Operasional,Budget Campaign,Budget Komisi,Status,Dibuat\n';
      const csv = budgets.map(b =>
        [b.name, b.year, `v${b.version}`, b.total_revenue_budget, b.total_cost_budget, b.total_campaign_budget, b.total_commission_budget, b.status, b.created_at]
          .map(v => `"${String(v ?? '').replace(/"/g, '""')}"`).join(',')
      ).join('\n');
      const blob = new Blob(['\ufeff' + header + csv], { type: 'text/csv;charset=utf-8' });
      const a = document.createElement('a');
      a.href = URL.createObjectURL(blob);
      a.download = `Budget_Plans_${new Date().toISOString().slice(0, 10)}.csv`;
      a.click();
      URL.revokeObjectURL(a.href);
    } catch (e: any) { notify(e?.message || 'Gagal mengekspor', false); }
  };

  const handleSearch = (e: React.FormEvent) => {
    e.preventDefault();
    setPage(1);
    setSearch(searchInput);
  };

  return (
    <div className="erp-page">
      <LoadingOverlay loading={loading} text="Memuat data budget..." />
      <div className="erp-topbar">
        <div>
          <div className="erp-topbar-title">Rencana Anggaran & Sales Budget</div>
          <div className="erp-topbar-sub">Kelola alokasi pendapatan, biaya promosi, dan target anggaran sales</div>
        </div>
        <div style={{ display: 'flex', gap: 8 }}>
          {canCreate && (
            <button className="erp-btn erp-btn-primary" onClick={openCreateModal}>
              <Plus size={14} /> Buat Budget Baru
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
            { label: 'Total Rencana Anggaran', value: fmt(summary.total), icon: FileText, color: '#2563eb', bg: '#dbeafe' },
            { label: 'Target Pendapatan', value: formatIDR(summary.revenue), icon: TrendingUp, color: '#059669', bg: '#d1fae5' },
            { label: 'Estimasi Biaya Sales', value: formatIDR(summary.cost), icon: DollarSign, color: '#dc2626', bg: '#fee2e2' },
            { label: 'Anggaran Disetujui', value: fmt(summary.approved), icon: CheckCircle2, color: '#7c3aed', bg: '#ede9fe' },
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
          <form onSubmit={handleSearch} style={{ display: 'flex', gap: 8, flex: 1, minWidth: 240 }}>
            <input
              type="text"
              placeholder="Cari nama budget plan..."
              value={searchInput}
              onChange={(e) => setSearchInput(e.target.value)}
              className="erp-input"
            />
            <button type="submit" className="erp-btn erp-btn-primary"><Search size={14} /></button>
          </form>

          <input
            type="number"
            placeholder="Tahun..."
            value={yearFilter}
            onChange={(e) => { setYearFilter(e.target.value); setPage(1); }}
            className="erp-input"
            style={{ width: 120 }}
          />

          <select
            value={statusFilter}
            onChange={(e) => { setStatusFilter(e.target.value); setPage(1); }}
            className="erp-select"
            style={{ width: 160 }}
          >
            <option value="">Semua Status</option>
            {Object.entries(STATUS_BADGES).map(([k, v]) => (
              <option key={k} value={k}>{v.label}</option>
            ))}
          </select>

          {(search || yearFilter || statusFilter) && (
            <button
              onClick={() => { setSearch(''); setSearchInput(''); setYearFilter(''); setStatusFilter(''); setPage(1); }}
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
                  <th>Nama Anggaran</th>
                  <th style={{ textAlign: 'center' }}>Tahun & Versi</th>
                  <th>Status</th>
                  <th style={{ textAlign: 'right' }}>Target Pendapatan</th>
                  <th style={{ textAlign: 'right' }}>Biaya Operasional</th>
                  <th style={{ textAlign: 'right' }}>Budget Campaign</th>
                  <th style={{ textAlign: 'right' }}>Budget Komisi</th>
                  <th>Tanggal Dibuat</th>
                  <th style={{ textAlign: 'right', width: 100 }}>Aksi</th>
                </tr>
              </thead>
              <tbody>
                {budgets.length === 0 ? (
                  <tr>
                    <td colSpan={9} style={{ textAlign: 'center', padding: 36, color: 'var(--text-sub)' }}>
                      Tidak ada rencana anggaran ditemukan.
                    </td>
                  </tr>
                ) : (
                  budgets.map((b) => {
                    const badge = STATUS_BADGES[b.status] || { bg: '#f1f5f9', color: '#475569', label: b.status };
                    return (
                      <tr key={b.id}>
                        <td>
                          <div style={{ fontWeight: 700, fontSize: 13 }}>{b.name}</div>
                        </td>
                        <td style={{ textAlign: 'center' }}>
                          <span style={{ fontWeight: 700 }}>{b.year}</span> (v{b.version})
                        </td>
                        <td>
                          <span style={{ padding: '2px 8px', borderRadius: 10, fontSize: 10, fontWeight: 700, background: badge.bg, color: badge.color }} className="dark-keep-bg">
                            {badge.label}
                          </span>
                        </td>
                        <td style={{ textAlign: 'right', fontWeight: 700, color: '#16a34a' }}>
                          {formatIDR(b.total_revenue_budget)}
                        </td>
                        <td style={{ textAlign: 'right', fontWeight: 600 }}>{formatIDR(b.total_cost_budget)}</td>
                        <td style={{ textAlign: 'right' }}>{formatIDR(b.total_campaign_budget)}</td>
                        <td style={{ textAlign: 'right' }}>{formatIDR(b.total_commission_budget)}</td>
                        <td style={{ fontSize: 12 }}>{fmtDate(b.created_at)}</td>
                        <td style={{ textAlign: 'right' }}>
                          <div style={{ display: 'inline-flex', gap: 4 }}>
                            <button
                              className="erp-btn-icon"
                              title="Edit Budget"
                              onClick={() => openEditModal(b)}
                            >
                              <Edit size={14} />
                            </button>
                            {canDelete && (
                              <button
                                className="erp-btn-icon"
                                title="Hapus Budget"
                                style={{ color: '#dc2626' }}
                                onClick={() => setDeleteTarget(b)}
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
          <div className="erp-drawer erp-drawer-half" onClick={e => e.stopPropagation()}>
            <div className="erp-drawer-header">
              <div style={{ fontSize: 16, fontWeight: 700 }}>
                {editingBudget ? 'Edit Rencana Anggaran' : 'Buat Rencana Anggaran Baru'}
              </div>
              <button className="erp-btn-icon" onClick={() => setIsFormOpen(false)}><X size={16} /></button>
            </div>
            <form onSubmit={handleSaveBudget} style={{ display: 'flex', flexDirection: 'column', flex: 1, minHeight: 0 }}>
              <div className="erp-drawer-body">
                <div style={{ display: 'flex', flexDirection: 'column', gap: 14 }}>
                  <div className="erp-field">
                    <label className="erp-label">Nama Rencana Anggaran *</label>
                    <input
                      className="erp-input"
                      placeholder="e.g. Sales Budget Plan 2026"
                      value={formData.name}
                      onChange={e => setFormData({ ...formData, name: e.target.value })}
                      required
                    />
                  </div>

                  <div className="erp-form-row">
                    <div className="erp-field">
                      <label className="erp-label">Tahun Fiskal</label>
                      <input
                        type="number"
                        className="erp-input"
                        value={formData.year}
                        onChange={e => setFormData({ ...formData, year: Number(e.target.value) })}
                        required
                      />
                    </div>
                    <div className="erp-field">
                      <label className="erp-label">Versi Dokumen</label>
                      <input
                        type="number"
                        min={1}
                        className="erp-input"
                        value={formData.version}
                        onChange={e => setFormData({ ...formData, version: Number(e.target.value) })}
                      />
                    </div>
                    <div className="erp-field">
                      <label className="erp-label">Status</label>
                      <select
                        className="erp-select"
                        value={formData.status}
                        onChange={e => setFormData({ ...formData, status: e.target.value })}
                      >
                        {Object.entries(STATUS_BADGES).map(([k, v]) => (
                          <option key={k} value={k}>{v.label}</option>
                        ))}
                      </select>
                    </div>
                  </div>

                  <div className="erp-form-row">
                    <div className="erp-field">
                      <label className="erp-label">Target Total Pendapatan (Revenue)</label>
                      <input
                        type="number"
                        className="erp-input"
                        placeholder="e.g. 5000000000"
                        value={formData.total_revenue_budget}
                        onChange={e => setFormData({ ...formData, total_revenue_budget: Number(e.target.value) })}
                      />
                    </div>
                    <div className="erp-field">
                      <label className="erp-label">Total Biaya Operasional Sales</label>
                      <input
                        type="number"
                        className="erp-input"
                        placeholder="e.g. 800000000"
                        value={formData.total_cost_budget}
                        onChange={e => setFormData({ ...formData, total_cost_budget: Number(e.target.value) })}
                      />
                    </div>
                  </div>

                  <div className="erp-form-row">
                    <div className="erp-field">
                      <label className="erp-label">Alokasi Budget Campaign & Promosi</label>
                      <input
                        type="number"
                        className="erp-input"
                        placeholder="e.g. 300000000"
                        value={formData.total_campaign_budget}
                        onChange={e => setFormData({ ...formData, total_campaign_budget: Number(e.target.value) })}
                      />
                    </div>
                    <div className="erp-field">
                      <label className="erp-label">Alokasi Budget Komisi & Bonus</label>
                      <input
                        type="number"
                        className="erp-input"
                        placeholder="e.g. 200000000"
                        value={formData.total_commission_budget}
                        onChange={e => setFormData({ ...formData, total_commission_budget: Number(e.target.value) })}
                      />
                    </div>
                  </div>
                </div>
              </div>
              <div className="erp-drawer-footer">
                <button type="button" className="erp-btn" onClick={() => setIsFormOpen(false)}>Batal</button>
                <button type="submit" className="erp-btn erp-btn-primary" disabled={formSaving}>
                  {formSaving ? 'Menyimpan...' : (editingBudget ? 'Simpan Perubahan' : 'Buat Budget')}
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
              <span className="erp-modal-title">Hapus Rencana Anggaran</span>
              <button className="erp-btn-icon" onClick={() => setDeleteTarget(null)}><X size={16} /></button>
            </div>
            <div className="erp-modal-body">
              <p style={{ fontSize: 13 }}>
                Apakah Anda yakin ingin menghapus rencana anggaran <strong>{deleteTarget.name}</strong>?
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

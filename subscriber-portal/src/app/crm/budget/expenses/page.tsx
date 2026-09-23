'use client';

import React, { useState, useEffect, useCallback } from 'react';
import Link from 'next/link';
import { api } from '@/lib/api';
import { usePerm } from '@/components/PermissionGate';
import LoadingOverlay from '@/components/LoadingOverlay';
import {
  FileText, Plus, RefreshCw, Trash2, ChevronLeft, ChevronRight, Search, CheckCircle2, XCircle,
  Clock, AlertTriangle, Eye,
} from 'lucide-react';
import { useToast } from '@/components/ToastProvider';

const fmt = (n: number | string) => new Intl.NumberFormat('id-ID', { minimumFractionDigits: 0 }).format(Number(n));
const formatIDR = (num: number) => new Intl.NumberFormat('id-ID', { style: 'currency', currency: 'IDR', maximumFractionDigits: 0 }).format(num || 0);

interface Expense {
  id: string;
  employee_id: string;
  team_id?: string;
  budget_item_id?: string;
  expense_type: string;
  description?: string;
  amount: number;
  expense_date: string;
  receipt_url?: string;
  status: string;
  created_at?: string;
}

const STATUS_BADGES: Record<string, { bg: string; color: string; label: string }> = {
  draft: { bg: '#f1f5f9', color: '#475569', label: 'Draft' },
  submitted: { bg: '#fef3c7', color: '#d97706', label: 'Diajukan' },
  approved: { bg: '#d1fae5', color: '#059669', label: 'Disetujui' },
  rejected: { bg: '#fee2e2', color: '#dc2626', label: 'Ditolak' },
  reimbursed: { bg: '#dbeafe', color: '#2563eb', label: 'Dibayar' },
};

function Chip({ status }: { status: string }) {
  const s = STATUS_BADGES[status] || { bg: '#f1f5f9', color: '#475569', label: status };
  return <span style={{ padding: '2px 8px', borderRadius: 10, fontSize: 10, fontWeight: 700, background: s.bg, color: s.color }}>{s.label}</span>;
}

export default function ExpensesPage() {
  const { canCreate, canDelete, canRead } = usePerm('/crm/budgets');

  const [expenses, setExpenses] = useState<Expense[]>([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState('');
  const [searchInput, setSearchInput] = useState('');
  const [statusFilter, setStatusFilter] = useState('');
  const [typeFilter, setTypeFilter] = useState('');
  const [page, setPage] = useState(1);
  const [total, setTotal] = useState(0);
  const [totalPages, setTotalPages] = useState(1);
  const [deleteTarget, setDeleteTarget] = useState<Expense | null>(null);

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
      if (typeFilter) params.set('expense_type', typeFilter);
      const res = await api.get(`/crm/expenses?${params.toString()}`);
      setExpenses(res.data || []);
      setTotal(res.total || 0);
      setTotalPages(res.total_pages || 1);
    } catch (e: any) { notify(e?.message || 'Gagal memuat data expense', false); }
    finally { setLoading(false); }
  }, [page, search, statusFilter, typeFilter]);

  useEffect(() => { fetchData(); }, [fetchData]);

  const summary = {
    total: expenses.reduce((s, e) => s + Number(e.amount || 0), 0),
    approved: expenses.filter(e => e.status === 'approved').reduce((s, e) => s + Number(e.amount || 0), 0),
    pending: expenses.filter(e => e.status === 'submitted' || e.status === 'draft').reduce((s, e) => s + Number(e.amount || 0), 0),
    rejected: expenses.filter(e => e.status === 'rejected').reduce((s, e) => s + Number(e.amount || 0), 0),
  };

  const handleDelete = async () => {
    if (!deleteTarget) return;
    try {
      await api.delete(`/crm/expenses/${deleteTarget.id}`);
      notify('Expense berhasil dihapus');
      setDeleteTarget(null);
      fetchData();
    } catch (e: any) { notify(e?.message || 'Gagal menghapus expense', false); }
  };

  const handleSearch = (e: React.FormEvent) => {
    e.preventDefault();
    setPage(1);
    setSearch(searchInput);
  };

  const expenseTypeLabel = (t: string) => t.replace('_', ' ');

  if (!canRead && loading) {
    return <div className="erp-page"><LoadingOverlay loading text="Memuat expenses..." /></div>;
  }

  return (
    <div className="erp-page">
      <LoadingOverlay loading={loading} text="Memuat expenses..." />
      <div className="erp-topbar">
        <div>
          <div className="erp-topbar-title">Expenses</div>
          <div className="erp-topbar-sub">Kelola pengeluaran penjualan</div>
        </div>
        <div style={{ display: 'flex', gap: 8 }}>
          {canCreate && (
            <Link href="/crm/budget/expenses/create" className="erp-btn erp-btn-primary">
              <Plus size={15} /> Expense Baru
            </Link>
          )}
        </div>
      </div>

      <div className="erp-scroll">
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(180px, 1fr))', gap: 12, marginBottom: 20 }}>
          {[
            { label: 'Total Pengeluaran', value: formatIDR(summary.total), color: '#2563eb' },
            { label: 'Disetujui', value: formatIDR(summary.approved), color: '#059669' },
            { label: 'Menunggu', value: formatIDR(summary.pending), color: '#d97706' },
            { label: 'Ditolak', value: formatIDR(summary.rejected), color: '#dc2626' },
          ].map((card, i) => (
            <div key={i} className="erp-card" style={{ padding: 14, textAlign: 'center' }}>
              <div style={{ fontSize: 10, fontWeight: 700, textTransform: 'uppercase', color: '#94a3b8', marginBottom: 4 }}>{card.label}</div>
              <div style={{ fontSize: 14, fontWeight: 700, color: card.color }}>{card.value}</div>
            </div>
          ))}
        </div>

        <div className="erp-card" style={{ padding: 14, marginBottom: 16, display: 'flex', gap: 10, flexWrap: 'wrap', alignItems: 'center' }}>
          <form onSubmit={handleSearch} style={{ display: 'flex', gap: 8, flex: 1, minWidth: 220 }}>
            <div style={{ position: 'relative', flex: 1, maxWidth: 340 }}>
              <Search size={14} style={{ position: 'absolute', left: 10, top: 10, color: '#94a3b8' }} />
              <input className="erp-input" placeholder="Cari deskripsi..." style={{ paddingLeft: 32 }} value={searchInput} onChange={(e) => setSearchInput(e.target.value)} />
            </div>
            <button type="submit" className="erp-btn">Cari</button>
          </form>
          <select className="erp-select" style={{ width: 160 }} value={statusFilter} onChange={(e) => { setStatusFilter(e.target.value); setPage(1); }}>
            <option value="">Semua Status</option>
            {Object.keys(STATUS_BADGES).map((s) => <option key={s} value={s}>{STATUS_BADGES[s].label}</option>)}
          </select>
          <select className="erp-select" style={{ width: 160 }} value={typeFilter} onChange={(e) => { setTypeFilter(e.target.value); setPage(1); }}>
            <option value="">Semua Tipe</option>
            <option value="travel">Travel</option>
            <option value="entertainment">Entertainment</option>
            <option value="tools">Tools</option>
            <option value="training">Training</option>
            <option value="other">Other</option>
          </select>
          <button className="erp-btn-icon" onClick={fetchData} title="Refresh"><RefreshCw size={14} /></button>
        </div>

        <div className="erp-card" style={{ overflow: 'hidden' }}>
          <table className="erp-table">
            <thead>
              <tr>
                <th>Tipe</th>
                <th>Deskripsi</th>
                <th>Jumlah</th>
                <th>Tanggal</th>
                <th>Status</th>
                <th style={{ textAlign: 'right' }}>Aksi</th>
              </tr>
            </thead>
            <tbody>
              {expenses.length === 0 && !loading && (
                <tr>
                  <td colSpan={6} style={{ textAlign: 'center', padding: 40, color: '#94a3b8' }}>
                    <FileText size={32} style={{ margin: '0 auto 8px', display: 'block', opacity: 0.5 }} />
                    Belum ada expense
                  </td>
                </tr>
              )}
              {expenses.map((e) => (
                <tr key={e.id}>
                  <td><span style={{ padding: '2px 8px', borderRadius: 10, fontSize: 10, fontWeight: 700, background: '#f1f5f9', color: '#475569', textTransform: 'capitalize' }}>{expenseTypeLabel(e.expense_type)}</span></td>
                  <td>{e.description || '-'}</td>
                  <td style={{ fontWeight: 700 }}>{formatIDR(Number(e.amount || 0))}</td>
                  <td>{e.expense_date ? new Date(e.expense_date).toLocaleDateString('id-ID') : '-'}</td>
                  <td><Chip status={e.status} /></td>
                  <td style={{ textAlign: 'right' }}>
                    <Link href={`/crm/budget/expenses/${e.id}`} className="erp-btn-icon" title="Detail"><Eye size={14} /></Link>
                    {canDelete && <button className="erp-btn-icon" onClick={() => setDeleteTarget(e)} title="Hapus"><Trash2 size={14} style={{ color: '#dc2626' }} /></button>}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>

        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginTop: 14 }}>
          <span style={{ fontSize: 12, color: '#94a3b8' }}>Menampilkan {expenses.length} dari {fmt(total)} expense</span>
          <div style={{ display: 'flex', gap: 6, alignItems: 'center' }}>
            <button className="erp-btn-icon" disabled={page <= 1} onClick={() => setPage((p) => p - 1)}><ChevronLeft size={14} /></button>
            <span style={{ fontSize: 12, fontWeight: 600 }}>{page} / {totalPages}</span>
            <button className="erp-btn-icon" disabled={page >= totalPages} onClick={() => setPage((p) => p + 1)}><ChevronRight size={14} /></button>
          </div>
        </div>
      </div>

      {deleteTarget && (
        <div className="erp-overlay" onClick={(e) => e.target === e.currentTarget && setDeleteTarget(null)}>
          <div className="erp-modal" style={{ width: 380, padding: 24 }}>
            <h3 style={{ fontSize: 15, fontWeight: 700, marginBottom: 8 }}>Hapus Expense</h3>
            <p style={{ fontSize: 13, color: '#94a3b8', marginBottom: 20 }}>Yakin ingin menghapus expense ini?</p>
            <div style={{ display: 'flex', gap: 8, justifyContent: 'flex-end' }}>
              <button className="erp-btn" onClick={() => setDeleteTarget(null)}>Batal</button>
              <button className="erp-btn erp-btn-primary" onClick={handleDelete} style={{ background: '#dc2626' }}>Hapus</button>
            </div>
          </div>
        </div>
      )}
</div>
  );
}

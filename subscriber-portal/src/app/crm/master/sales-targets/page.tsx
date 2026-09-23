'use client';

import React, { useState, useEffect, useCallback, useMemo } from 'react';
import Link from 'next/link';
import { api } from '@/lib/api';
import { useCrmPerm } from '@/components/CrmPermissionGate';
import LoadingOverlay from '@/components/LoadingOverlay';
import {
  Target, Search, Plus, RefreshCw, Trash2, ChevronLeft, ChevronRight,
  BarChart3, Calendar, Layers,
} from 'lucide-react';
import { useToast } from '@/components/ToastProvider';

const fmt = (n: number | string) => new Intl.NumberFormat('id-ID', { minimumFractionDigits: 0 }).format(Number(n) || 0);
const formatIDR = (num: number | string | null | undefined) => new Intl.NumberFormat('id-ID', { style: 'currency', currency: 'IDR', maximumFractionDigits: 0 }).format(Number(num) || 0);
const fmtDate = (d?: string) => (d ? new Date(d).toLocaleDateString('id-ID', { day: 'numeric', month: 'short', year: 'numeric' }) : '-');

interface SalesTargetPlan {
  id: string;
  name: string;
  year: number;
  plan_type: string;
  status: string;
  total_revenue_target?: number;
  total_revenue_actual?: number;
  total_deal_count_target?: number;
  total_deal_count_actual?: number;
  achievement_percent?: number;
  item_count?: number;
  created_at?: string;
  updated_at?: string;
}

const PLAN_TYPE_LABELS: Record<string, string> = {
  annual: 'Tahunan',
  quarterly: 'Kuartalan',
  monthly: 'Bulanan',
};
const PLAN_TYPE_COLORS: Record<string, { bg: string; color: string }> = {
  annual: { bg: '#dbeafe', color: '#2563eb' },
  quarterly: { bg: '#d1fae5', color: '#059669' },
  monthly: { bg: '#ede9fe', color: '#7c3aed' },
};
const STATUS_LABELS: Record<string, { bg: string; color: string; label: string }> = {
  draft: { bg: '#f3f4f6', color: '#374151', label: 'Draft' },
  active: { bg: '#d1fae5', color: '#059669', label: 'Aktif' },
  closed: { bg: '#e0e7ff', color: '#2563eb', label: 'Ditutup' },
};

export default function SalesTargetsPage() {
  const { canCreate, canDelete, canRead, loading: permLoading } = useCrmPerm('targets');

  const [targets, setTargets] = useState<SalesTargetPlan[]>([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState('');
  const [searchInput, setSearchInput] = useState('');
  const [yearFilter, setYearFilter] = useState('');
  const [statusFilter, setStatusFilter] = useState('');
  const [typeFilter, setTypeFilter] = useState('');
  const [page, setPage] = useState(1);
  const [total, setTotal] = useState(0);
  const [totalPages, setTotalPages] = useState(1);
  const [deleteTarget, setDeleteTarget] = useState<SalesTargetPlan | null>(null);

  const { showToast } = useToast();
  const notify = (msg: string, ok = true) => showToast(msg, ok ? 'success' : 'error');
const fetchData = useCallback(async () => {
    if (!canRead) return;
    setLoading(true);
    try {
      const params = new URLSearchParams();
      params.set('page', String(page));
      params.set('limit', '20');
      if (search) params.set('search', search);
      if (yearFilter) params.set('year', yearFilter);
      if (statusFilter) params.set('status', statusFilter);
      if (typeFilter) params.set('plan_type', typeFilter);
      const res = await api.get(`/crm/sales-targets?${params.toString()}`);
      const data = Array.isArray(res.data) ? res.data : [];
      setTargets(data);
      setTotal(res.total || data.length);
      setTotalPages(res.total_pages || 1);
    } catch (e: any) { notify(e?.message || 'Gagal memuat data target penjualan', false); }
    finally { setLoading(false); }
  }, [page, search, yearFilter, statusFilter, typeFilter, canRead]);

  useEffect(() => { fetchData(); }, [fetchData]);

  const summary = useMemo(() => {
    const totalTarget = targets.reduce((s, t) => s + Number(t.total_revenue_target || 0), 0);
    const totalActual = targets.reduce((s, t) => s + Number(t.total_revenue_actual || 0), 0);
    const activePlans = targets.filter((t) => t.status === 'active').length;
    const avgPct = targets.length > 0
      ? targets.reduce((s, t) => s + Number(t.achievement_percent || 0), 0) / targets.length
      : 0;
    return {
      count: targets.length,
      totalTarget,
      totalActual,
      activePlans,
      avgPct,
    };
  }, [targets]);

  const handleSearch = (e: React.FormEvent) => {
    e.preventDefault();
    setPage(1);
    setSearch(searchInput);
  };

  const handleDelete = async () => {
    if (!deleteTarget) return;
    try {
      await api.delete(`/crm/sales-targets/${deleteTarget.id}`);
      notify('Target penjualan berhasil dihapus');
      setDeleteTarget(null);
      fetchData();
    } catch (e: any) { notify(e?.message || 'Gagal menghapus target penjualan', false); }
  };

  const currentYear = new Date().getFullYear();
  const years = Array.from({ length: 5 }, (_, i) => currentYear - 2 + i);

  if (permLoading || (loading && targets.length === 0)) {
    return <div className="erp-page"><LoadingOverlay loading text="Memuat target penjualan..." /></div>;
  }

  if (!canRead) {
    return (
      <div className="erp-page">
        <div className="erp-scroll" style={{ display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
          <div className="erp-card" style={{ padding: 32, textAlign: 'center' }}>Anda tidak memiliki izin melihat target penjualan.</div>
        </div>
      </div>
    );
  }

  return (
    <div className="erp-page">
      <LoadingOverlay loading={loading} text="Memuat target penjualan..." />
      <div className="erp-topbar">
        <div>
          <div className="erp-topbar-title">Target Penjualan</div>
          <div className="erp-topbar-sub">Kelola rencana &amp; pencapaian target penjualan</div>
        </div>
        <div style={{ display: 'flex', gap: 8 }}>
          <Link href="/crm/master/sales-targets/reports" className="erp-btn">
            <BarChart3 size={15} /> Laporan
          </Link>
          {canCreate && (
            <Link href="/crm/master/sales-targets/create" className="erp-btn erp-btn-primary">
              <Plus size={15} /> Target Baru
            </Link>
          )}
        </div>
      </div>

      <div className="erp-scroll">
        {/* SUMMARY CARDS */}
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(200px, 1fr))', gap: 12, marginBottom: 20 }}>
          {[
            { label: 'Total Target', value: formatIDR(summary.totalTarget), icon: Target, color: '#2563eb' },
            { label: 'Total Actual', value: formatIDR(summary.totalActual), icon: BarChart3, color: '#059669' },
            { label: 'Rata-rata Capaian', value: `${fmt(summary.avgPct)}%`, icon: Layers, color: '#7c3aed' },
            { label: 'Target Aktif', value: fmt(summary.activePlans), icon: Calendar, color: '#d97706' },
          ].map((card, i) => {
            const Icon = card.icon;
            return (
              <div key={i} className="erp-card" style={{ padding: 16, display: 'flex', alignItems: 'center', gap: 14 }}>
                <div style={{ width: 42, height: 42, borderRadius: 10, display: 'flex', alignItems: 'center', justifyContent: 'center', background: `${card.color}1a` }}>
                  <Icon size={20} style={{ color: card.color }} />
                </div>
                <div>
                  <div style={{ fontSize: 11, fontWeight: 600, color: '#94a3b8', textTransform: 'uppercase', letterSpacing: '0.5px' }}>{card.label}</div>
                  <div style={{ fontSize: 20, fontWeight: 700, color: 'var(--text-main)' }}>{card.value}</div>
                </div>
              </div>
            );
          })}
        </div>

        {/* FILTER BAR */}
        <div className="erp-card" style={{ padding: 14, marginBottom: 16, display: 'flex', gap: 10, flexWrap: 'wrap', alignItems: 'center' }}>
          <form onSubmit={handleSearch} style={{ display: 'flex', gap: 8, flex: 1, minWidth: 220 }}>
            <div style={{ position: 'relative', flex: 1, maxWidth: 340 }}>
              <Search size={14} style={{ position: 'absolute', left: 10, top: 10, color: '#94a3b8' }} />
              <input
                className="erp-input"
                placeholder="Cari nama target..."
                style={{ paddingLeft: 32 }}
                value={searchInput}
                onChange={(e) => setSearchInput(e.target.value)}
              />
            </div>
            <button type="submit" className="erp-btn">Cari</button>
          </form>
          <select className="erp-select" style={{ width: 130 }} value={yearFilter} onChange={(e) => { setYearFilter(e.target.value); setPage(1); }}>
            <option value="">Semua Tahun</option>
            {years.map((y) => <option key={y} value={y}>{y}</option>)}
          </select>
          <select className="erp-select" style={{ width: 140 }} value={statusFilter} onChange={(e) => { setStatusFilter(e.target.value); setPage(1); }}>
            <option value="">Semua Status</option>
            {Object.entries(STATUS_LABELS).map(([k, v]) => <option key={k} value={k}>{v.label}</option>)}
          </select>
          <select className="erp-select" style={{ width: 140 }} value={typeFilter} onChange={(e) => { setTypeFilter(e.target.value); setPage(1); }}>
            <option value="">Semua Tipe</option>
            {Object.entries(PLAN_TYPE_LABELS).map(([k, v]) => <option key={k} value={k}>{v}</option>)}
          </select>
          <button className="erp-btn-icon" onClick={fetchData} title="Refresh"><RefreshCw size={14} /></button>
        </div>

        {/* TABLE */}
        <div className="erp-card" style={{ overflow: 'hidden' }}>
          <table className="erp-table">
            <thead>
              <tr>
                <th>Nama Target</th>
                <th>Tahun</th>
                <th>Tipe</th>
                <th>Status</th>
                <th style={{ textAlign: 'right' }}>Target</th>
                <th style={{ textAlign: 'right' }}>Actual</th>
                <th style={{ textAlign: 'right' }}>Achievement</th>
                <th>Items</th>
                <th>Dibuat</th>
                <th style={{ textAlign: 'right' }}>Aksi</th>
              </tr>
            </thead>
            <tbody>
              {targets.length === 0 && !loading && (
                <tr>
                  <td colSpan={10} style={{ textAlign: 'center', padding: 40, color: '#94a3b8' }}>
                    <Target size={32} style={{ margin: '0 auto 8px', display: 'block', opacity: 0.5 }} />
                    Belum ada data target penjualan
                  </td>
                </tr>
              )}
              {targets.map((t) => {
                const st = STATUS_LABELS[t.status] || { bg: '#f1f5f9', color: '#475569', label: t.status };
                const lv = PLAN_TYPE_COLORS[t.plan_type] || { bg: '#f1f5f9', color: '#475569' };
                return (
                  <tr key={t.id}>
                    <td>
                      <Link href={`/crm/master/sales-targets/${t.id}`} style={{ fontWeight: 700, color: '#2563eb', textDecoration: 'none' }}>
                        {t.name}
                      </Link>
                    </td>
                    <td>{t.year}</td>
                    <td>
                      <span style={{ padding: '2px 8px', borderRadius: 10, fontSize: 10, fontWeight: 700, background: lv.bg, color: lv.color }} className="dark-keep-bg">
                        {PLAN_TYPE_LABELS[t.plan_type] || t.plan_type}
                      </span>
                    </td>
                    <td>
                      <span style={{ padding: '2px 8px', borderRadius: 10, fontSize: 10, fontWeight: 700, background: st.bg, color: st.color }} className="dark-keep-bg">
                        {st.label}
                      </span>
                    </td>
                    <td style={{ textAlign: 'right', fontFamily: 'monospace', fontSize: 11 }}>{fmt(Number(t.total_revenue_target || 0))}</td>
                    <td style={{ textAlign: 'right' }}>{fmt(Number(t.total_revenue_actual || 0))}</td>
                    <td style={{ textAlign: 'right' }}>
                      <span style={{
                        padding: '2px 8px', borderRadius: 10, fontSize: 10, fontWeight: 700,
                        background: Number(t.achievement_percent || 0) >= 100 ? '#d1fae5' : Number(t.achievement_percent || 0) >= 80 ? '#fef3c7' : '#fee2e2',
                        color: Number(t.achievement_percent || 0) >= 100 ? '#059669' : Number(t.achievement_percent || 0) >= 80 ? '#d97706' : '#dc2626',
                      }} className="dark-keep-bg">
                        {fmt(Number(t.achievement_percent || 0))}%
                      </span>
                    </td>
                    <td>{fmt(t.item_count || 0)}</td>
                    <td>{fmtDate(t.created_at)}</td>
                    <td style={{ textAlign: 'right' }}>
                      <div style={{ display: 'flex', gap: 4, justifyContent: 'flex-end' }}>
                        {canDelete && (
                          <button className="erp-btn-icon" onClick={() => setDeleteTarget(t)} title="Hapus">
                            <Trash2 size={14} style={{ color: '#dc2626' }} />
                          </button>
                        )}
                      </div>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>

        {/* PAGINATION */}
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginTop: 14 }}>
          <span style={{ fontSize: 12, color: '#94a3b8' }}>
            Menampilkan {targets.length} dari {fmt(total)} target penjualan
          </span>
          <div style={{ display: 'flex', gap: 6, alignItems: 'center' }}>
            <button className="erp-btn-icon" disabled={page <= 1} onClick={() => setPage((p) => p - 1)}><ChevronLeft size={14} /></button>
            <span style={{ fontSize: 12, fontWeight: 600 }}>{page} / {totalPages}</span>
            <button className="erp-btn-icon" disabled={page >= totalPages} onClick={() => setPage((p) => p + 1)}><ChevronRight size={14} /></button>
          </div>
        </div>
      </div>

      {/* DELETE CONFIRM */}
      {deleteTarget && (
        <div className="erp-overlay" onClick={(e) => e.target === e.currentTarget && setDeleteTarget(null)}>
          <div className="erp-modal" style={{ width: 380, padding: 24 }}>
            <h3 style={{ fontSize: 15, fontWeight: 700, marginBottom: 8 }}>Hapus Target Penjualan</h3>
            <p style={{ fontSize: 13, color: '#94a3b8', marginBottom: 20 }}>
              Yakin ingin menghapus target <strong>{deleteTarget.name}</strong> (Tahun {deleteTarget.year})?
            </p>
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

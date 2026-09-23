'use client';

import React, { useState, useEffect, useCallback, useMemo } from 'react';
import Link from 'next/link';
import { useParams, useRouter } from 'next/navigation';
import { api } from '@/lib/api';
import { useCrmPerm } from '@/components/CrmPermissionGate';
import LoadingOverlay from '@/components/LoadingOverlay';
import {
  ArrowLeft, Target, Edit3, Trash2, AlertCircle, Save,
  Calendar, Layers, Users, DollarSign, BarChart3, Percent,
  History, Edit,
} from 'lucide-react';
import { useToast } from '@/components/ToastProvider';

const fmt = (n: number | string) => new Intl.NumberFormat('id-ID', { minimumFractionDigits: 0 }).format(Number(n) || 0);
const formatIDR = (num: number | string | null | undefined) => new Intl.NumberFormat('id-ID', { style: 'currency', currency: 'IDR', maximumFractionDigits: 0 }).format(Number(num) || 0);
const fmtDate = (d?: string) => (d ? new Date(d).toLocaleDateString('id-ID', { day: 'numeric', month: 'short', year: 'numeric' }) : '-');

interface TargetItem {
  id: string;
  target_type: string;
  employee_id?: string;
  employee_name?: string;
  team_id?: string;
  team_name?: string;
  territory_id?: string;
  territory_name?: string;
  period_type: string;
  period_start: string;
  period_end: string;
  revenue_target: number | string;
  deal_count_target: number;
  new_customer_target: number;
  pipeline_target: number | string;
  min_calls_per_week: number;
  min_meetings_per_week: number;
  min_proposals_per_month: number;
  stretch_revenue_target?: number | string;
  actual_revenue?: number | string;
  actual_deals?: number;
  actual_new_customers?: number;
  actual_pipeline_value?: number | string;
  achievement_percent?: number | string;
}

interface SalesTargetPlan {
  id: string;
  name: string;
  year: number;
  plan_type: string;
  status: string;
  items: TargetItem[];
  created_at?: string;
  updated_at?: string;
}

const TARGET_TYPE_LABELS: Record<string, string> = {
  individual: 'Individu',
  team: 'Tim',
  territory: 'Wilayah',
  company: 'Perusahaan',
};
const STATUS_LABELS: Record<string, { bg: string; color: string; label: string }> = {
  draft: { bg: '#f3f4f6', color: '#374151', label: 'Draft' },
  active: { bg: '#d1fae5', color: '#059669', label: 'Aktif' },
  closed: { bg: '#6366f1', color: '#fff', label: 'Ditutup' },
};
const PERIOD_TYPE_LABELS: Record<string, string> = {
  annual: 'Tahunan',
  quarterly: 'Kuartalan',
  monthly: 'Bulanan',
};

function Chip({ bg, color, label }: { bg: string; color: string; label: string }) {
  return <span style={{ padding: '2px 8px', borderRadius: 10, fontSize: 10, fontWeight: 700, background: bg, color }} className="dark-keep-bg">{label}</span>;
}

export default function SalesTargetDetailPage() {
  const params = useParams();
  const router = useRouter();
  const planId = params.id as string;
  const { canUpdate, canDelete, canRead, loading: permLoading } = useCrmPerm('targets');

  const [plan, setPlan] = useState<SalesTargetPlan | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [activeTab, setActiveTab] = useState('items');

  const [editItems, setEditItems] = useState<TargetItem[]>([]);
  const [savingItems, setSavingItems] = useState(false);

  const [showEditPlan, setShowEditPlan] = useState(false);
  const [planForm, setPlanForm] = useState({ name: '', year: 0, plan_type: 'annual', status: 'draft' });
  const [savingPlan, setSavingPlan] = useState(false);
  const [deleteConfirm, setDeleteConfirm] = useState(false);

  const [distributeForm, setDistributeForm] = useState({ team_id: '', distribution_method: 'even', revenue_target: '', deal_count_target: '', period_start: '', period_end: '' });
  const [distributing, setDistributing] = useState(false);

  const [teams, setTeams] = useState<any[]>([]);
  const { showToast } = useToast();
  const notify = (msg: string, ok = true) => showToast(msg, ok ? 'success' : 'error');
const fetchDetail = useCallback(async () => {
    if (!canRead) return;
    setLoading(true);
    setError(null);
    try {
      const res = await api.get(`/crm/sales-targets/${planId}`);
      if (res.success && res.data) {
        const d = res.data;
        setPlan(d);
        setEditItems(d.items || []);
        setPlanForm({
          name: d.name || '',
          year: d.year || new Date().getFullYear(),
          plan_type: d.plan_type || 'annual',
          status: d.status || 'draft',
        });
      } else {
        setError('Target penjualan tidak ditemukan');
      }
    } catch (e: any) { setError(e?.message || 'Gagal memuat detail target'); }
    finally { setLoading(false); }
  }, [planId, canRead]);

  useEffect(() => { fetchDetail(); }, [fetchDetail]);

  useEffect(() => {
    api.get('/crm/sales-teams?limit=100')
      .then((res: any) => setTeams(Array.isArray(res.data) ? res.data : []))
      .catch(() => { });
  }, []);

  const setItem = (idx: number, field: string, value: string) => {
    const next = [...editItems];
    (next[idx] as any)[field] = value;
    setEditItems(next);
  };

  const saveItem = async (idx: number) => {
    const item = editItems[idx];
    if (!item) return;
    setSavingItems(true);
    try {
      await api.put(`/crm/sales-targets/${planId}/items/${item.id}`, {
        target_type: item.target_type,
        employee_id: item.employee_id || null,
        team_id: item.team_id || null,
        territory_id: item.territory_id || null,
        period_start: item.period_start,
        period_end: item.period_end,
        revenue_target: Number(item.revenue_target) || 0,
        deal_count_target: Number(item.deal_count_target) || 0,
        new_customer_target: Number(item.new_customer_target) || 0,
        pipeline_target: Number(item.pipeline_target) || 0,
        min_calls_per_week: Number(item.min_calls_per_week) || 0,
        min_meetings_per_week: Number(item.min_meetings_per_week) || 0,
        min_proposals_per_month: Number(item.min_proposals_per_month) || 0,
      });
      notify(`Item ${idx + 1} berhasil disimpan`);
      fetchDetail();
    } catch (e: any) { notify(e?.message || 'Gagal menyimpan item target', false); }
    finally { setSavingItems(false); }
  };

  const handleSavePlan = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!planForm.name.trim()) { notify('Nama target wajib diisi', false); return; }
    setSavingPlan(true);
    try {
      await api.put(`/crm/sales-targets/${planId}`, {
        name: planForm.name.trim(),
        year: Number(planForm.year),
        plan_type: planForm.plan_type,
        status: planForm.status,
      });
      notify('Target penjualan berhasil diperbarui');
      setShowEditPlan(false);
      fetchDetail();
    } catch (e: any) { notify(e?.message || 'Gagal memperbarui target', false); }
    finally { setSavingPlan(false); }
  };

  const handleDistribute = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!distributeForm.team_id) { notify('Tim wajib dipilih', false); return; }
    if (!distributeForm.revenue_target) { notify('Target revenue wajib diisi', false); return; }
    setDistributing(true);
    try {
      await api.post(`/crm/sales-targets/${planId}/distribute`, {
        team_id: distributeForm.team_id,
        distribution_method: distributeForm.distribution_method,
        revenue_target: Number(distributeForm.revenue_target),
        deal_count_target: Number(distributeForm.deal_count_target) || 0,
        period_start: distributeForm.period_start,
        period_end: distributeForm.period_end,
      });
      notify('Target berhasil didistribusikan');
      setActiveTab('items');
      setDistributeForm({ team_id: '', distribution_method: 'even', revenue_target: '', deal_count_target: '', period_start: '', period_end: '' });
      fetchDetail();
    } catch (e: any) { notify(e?.message || 'Gagal mendistribusikan target', false); }
    finally { setDistributing(false); }
  };

  const handleDelete = async () => {
    try {
      await api.delete(`/crm/sales-targets/${planId}`);
      notify('Target penjualan berhasil dihapus');
      router.push('/crm/master/sales-targets');
    } catch (e: any) { notify(e?.message || 'Gagal menghapus target penjualan', false); }
  };

  const aggregateStats = useMemo(() => {
    const items = plan?.items || [];
    const revenueTarget = items.reduce((s, i) => s + Number(i.revenue_target || 0), 0);
    const revenueActual = items.reduce((s, i) => s + Number(i.actual_revenue || 0), 0);
    const dealTarget = items.reduce((s, i) => s + Number(i.deal_count_target || 0), 0);
    const dealActual = items.reduce((s, i) => s + Number(i.actual_deals || 0), 0);
    const avgAchievement = items.length > 0
      ? items.reduce((s, i) => s + Number(i.achievement_percent || 0), 0) / items.length
      : 0;
    return { revenueTarget, revenueActual, dealTarget, dealActual, avgAchievement, itemCount: items.length };
  }, [plan]);

  if (permLoading || (loading && !plan)) {
    return <div className="erp-page"><LoadingOverlay loading text="Memuat target penjualan..." /></div>;
  }

  if (error || !plan) {
    return (
      <div className="erp-page">
        <div className="erp-scroll" style={{ display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
          <div className="erp-card" style={{ padding: 32, textAlign: 'center', maxWidth: 420 }}>
            <AlertCircle size={40} style={{ color: '#dc2626', margin: '0 auto 12px' }} />
            <h3 style={{ fontSize: 16, fontWeight: 700, marginBottom: 8 }}>{error || 'Target penjualan tidak ditemukan'}</h3>
            <Link href="/crm/master/sales-targets" className="erp-btn erp-btn-primary" style={{ display: 'inline-flex', textDecoration: 'none' }}>
              Kembali ke Daftar Target
            </Link>
          </div>
        </div>
      </div>
    );
  }

  const st = STATUS_LABELS[plan.status] || { bg: '#f1f5f9', color: '#475569', label: plan.status };

  return (
    <div className="erp-page">
      <LoadingOverlay loading={loading || permLoading || savingItems || savingPlan || distributing} text="Memuat..." />
      <div className="erp-topbar">
        <div style={{ display: 'flex', alignItems: 'center', gap: 12 }}>
          <button className="erp-btn-icon" onClick={() => router.push('/crm/master/sales-targets')}><ArrowLeft size={15} /></button>
          <div>
            <div className="erp-topbar-title">{plan.name}</div>
            <div className="erp-topbar-sub">Tahun {plan.year} — {fmtDate(plan.created_at)}</div>
          </div>
        </div>
        <div style={{ display: 'flex', gap: 8 }}>
          {canUpdate && <button className="erp-btn" onClick={() => setShowEditPlan(true)}><Edit3 size={14} /> Edit</button>}
          {canDelete && <button className="erp-btn" onClick={() => setDeleteConfirm(true)}><Trash2 size={14} style={{ color: '#dc2626' }} /> Hapus</button>}
        </div>
      </div>

      <div className="erp-scroll">
        {/* HEADER CARD */}
        <div className="erp-card" style={{ padding: 20, marginBottom: 16, display: 'flex', gap: 16, alignItems: 'center', flexWrap: 'wrap' }}>
          <div style={{ width: 56, height: 56, borderRadius: 14, display: 'flex', alignItems: 'center', justifyContent: 'center', background: '#2563eb1a' }}>
            <Target size={26} style={{ color: '#2563eb' }} />
          </div>
          <div style={{ flex: 1, minWidth: 200 }}>
            <div style={{ fontSize: 18, fontWeight: 700, color: 'var(--text-main)' }}>{plan.name}</div>
            <div style={{ display: 'flex', gap: 8, marginTop: 8, flexWrap: 'wrap' }}>
              <Chip bg={st.bg} color={st.color} label={st.label} />
              <span className="dark-keep-bg" style={{ padding: '2px 8px', borderRadius: 10, fontSize: 10, fontWeight: 700, background: '#ede9fe', color: '#7c3aed' }}>
                {PERIOD_TYPE_LABELS[plan.plan_type] || plan.plan_type}
              </span>
            </div>
          </div>
          <div style={{ textAlign: 'right' }}>
            <div style={{ fontSize: 10.5, fontWeight: 700, textTransform: 'uppercase', color: '#94a3b8', letterSpacing: '0.5px' }}>Achievement</div>
            <div style={{ fontSize: 22, fontWeight: 700, color: '#059669' }}>{fmt(aggregateStats.avgAchievement)}%</div>
            <div style={{ fontSize: 11, color: '#94a3b8', marginTop: 2 }}>{aggregateStats.itemCount} item target</div>
          </div>
        </div>

        {/* STATS */}
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(180px, 1fr))', gap: 12, marginBottom: 16 }}>
          {[
            { label: 'Total Target', value: formatIDR(aggregateStats.revenueTarget), color: '#2563eb', icon: Target },
            { label: 'Total Actual', value: formatIDR(aggregateStats.revenueActual), color: '#059669', icon: DollarSign },
            { label: 'Target Deal', value: fmt(aggregateStats.dealTarget), color: '#7c3aed', icon: BarChart3 },
            { label: 'Actual Deal', value: fmt(aggregateStats.dealActual), color: '#d97706', icon: Layers },
          ].map((s, i) => {
            const Icon = s.icon;
            return (
              <div key={i} className="erp-card" style={{ padding: 14 }}>
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 6 }}>
                  <span style={{ fontSize: 10.5, fontWeight: 700, textTransform: 'uppercase', letterSpacing: '0.5px', color: '#94a3b8' }}>{s.label}</span>
                  <Icon size={14} style={{ color: s.color }} />
                </div>
                <div style={{ fontSize: 15, fontWeight: 700, color: 'var(--text-main)' }}>{s.value}</div>
              </div>
            );
          })}
        </div>

        {/* TABS */}
        <div className="erp-card" style={{ padding: 0, overflow: 'hidden' }}>
          <div style={{ display: 'flex', borderBottom: '1px solid var(--border)', gap: 4, overflowX: 'auto' }}>
            {[
              { id: 'items', label: `Item Target (${editItems.length})`, icon: Target },
              { id: 'achievement', label: 'Achievement', icon: Percent },
              { id: 'distribute', label: 'Distribusi', icon: Users },
              { id: 'timeline', label: 'Timeline', icon: History },
            ].map((tab) => {
              const Icon = tab.icon;
              const isActive = activeTab === tab.id;
              return (
                <button
                  key={tab.id}
                  onClick={() => setActiveTab(tab.id)}
                  style={{
                    display: 'flex', alignItems: 'center', gap: 6, padding: '10px 14px', fontSize: 12, fontWeight: 600,
                    borderBottom: `2px solid ${isActive ? '#2563eb' : 'transparent'}`,
                    color: isActive ? '#2563eb' : '#94a3b8', whiteSpace: 'nowrap', cursor: 'pointer',
                    background: 'transparent', border: 'none', transition: 'all 0.15s',
                  }}
                >
                  <Icon size={14} />
                  <span>{tab.label}</span>
                </button>
              );
            })}
          </div>

          <div style={{ padding: 0 }}>
            {/* TAB: ITEMS — INLINE EDIT */}
            {activeTab === 'items' && (
              <div style={{ overflowX: 'auto' }}>
                <table className="erp-table" style={{ minWidth: 1000 }}>
                  <thead>
                    <tr>
                      <th>Tipe</th>
                      <th>Tim / Wilayah / Individu</th>
                      <th>Periode</th>
                      <th style={{ textAlign: 'right' }}>Revenue Target</th>
                      <th style={{ textAlign: 'right' }}>Revenue Actual</th>
                      <th style={{ textAlign: 'right' }}>Deal Target</th>
                      <th style={{ textAlign: 'right' }}>Deal Actual</th>
                      <th style={{ textAlign: 'right' }}>Achievement</th>
                      <th style={{ textAlign: 'right' }}>Aksi</th>
                    </tr>
                  </thead>
                  <tbody>
                    {editItems.length === 0 && (
                      <tr><td colSpan={9} style={{ textAlign: 'center', padding: 32, color: '#94a3b8' }}>Belum ada item target</td></tr>
                    )}
                    {editItems.map((item, idx) => {
                      const ach = Number(item.achievement_percent || 0);
                      const isDirty = JSON.stringify(editItems[idx]) !== JSON.stringify(plan?.items?.[idx]);
                      return (
                        <tr key={item.id}>
                          <td>
                            <span style={{ padding: '2px 8px', borderRadius: 10, fontSize: 10, fontWeight: 700, background: '#ede9fe', color: '#7c3aed' }} className="dark-keep-bg">
                              {TARGET_TYPE_LABELS[item.target_type] || item.target_type}
                            </span>
                          </td>
                          <td>
                            {item.team_name && <span style={{ fontWeight: 600, color: 'var(--text-main)' }}>{item.team_name}</span>}
                            {item.territory_name && <span style={{ fontSize: 11, color: '#94a3b8' }}>{item.territory_name}</span>}
                            {item.employee_name && <span style={{ fontSize: 11, color: '#94a3b8' }}>{item.employee_name}</span>}
                            {!item.team_name && !item.territory_name && !item.employee_name && <span style={{ color: '#94a3b8' }}>-</span>}
                          </td>
                          <td style={{ fontSize: 11 }}>
                            {fmtDate(item.period_start)} – {fmtDate(item.period_end)}
                          </td>
                          <td style={{ textAlign: 'right' }}>
                            <input
                              className="erp-input"
                              type="number"
                              style={{ width: '100%', textAlign: 'right', padding: '2px 6px', fontSize: 11, height: 28 }}
                              value={item.revenue_target}
                              onChange={(e) => setItem(idx, 'revenue_target', e.target.value)}
                            />
                          </td>
                          <td style={{ textAlign: 'right', fontFamily: 'monospace' }}>{fmt(Number(item.actual_revenue || 0))}</td>
                          <td style={{ textAlign: 'right' }}>{fmt(item.deal_count_target || 0)}</td>
                          <td style={{ textAlign: 'right' }}>{fmt(item.actual_deals || 0)}</td>
                          <td style={{ textAlign: 'right' }}>
                            <span style={{
                              padding: '2px 8px', borderRadius: 10, fontSize: 10, fontWeight: 700,
                              background: ach >= 100 ? '#d1fae5' : ach >= 80 ? '#fef3c7' : '#fee2e2',
                              color: ach >= 100 ? '#059669' : ach >= 80 ? '#d97706' : '#dc2626',
                            }} className="dark-keep-bg">
                              {fmt(ach)}%
                            </span>
                          </td>
                          <td style={{ textAlign: 'center' }}>
                            {canUpdate && (
                              <button
                                className="erp-btn-icon"
                                style={{ opacity: isDirty ? 1 : 0.35 }}
                                onClick={() => saveItem(idx)}
                                title="Simpan item"
                                disabled={savingItems || !isDirty}
                              >
                                <Save size={13} style={{ color: '#059669' }} />
                              </button>
                            )}
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>
            )}

            {/* TAB: ACHIEVEMENT */}
            {activeTab === 'achievement' && (
              <div style={{ padding: 20 }}>
                <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(160px, 1fr))', gap: 16, marginBottom: 20 }}>
                  {[
                    { label: 'Revenue Target', value: formatIDR(aggregateStats.revenueTarget), color: '#2563eb' },
                    { label: 'Revenue Actual', value: formatIDR(aggregateStats.revenueActual), color: '#059669' },
                    { label: 'Avg Achievement', value: `${fmt(aggregateStats.avgAchievement)}%`, color: '#7c3aed' },
                    { label: 'Deal Target', value: fmt(aggregateStats.dealTarget), color: '#d97706' },
                  ].map((s, i) => (
                    <div key={i} className="erp-card" style={{ padding: 16, textAlign: 'center' }}>
                      <div style={{ fontSize: 10.5, fontWeight: 700, textTransform: 'uppercase', letterSpacing: '0.5px', color: '#94a3b8', marginBottom: 6 }}>{s.label}</div>
                      <div style={{ fontSize: 16, fontWeight: 700, color: s.color }}>{s.value}</div>
                    </div>
                  ))}
                </div>
                <div style={{ fontSize: 11, color: '#94a3b8' }}>
                  Berdasarkan {aggregateStats.itemCount} item target pada rencana ini.
                  Actual values diisi oleh sistem perhitungan otomatis.
                </div>
              </div>
            )}

            {/* TAB: DISTRIBUTE */}
            {activeTab === 'distribute' && (
              <div style={{ padding: 20 }}>
                <div style={{ marginBottom: 16, fontSize: 12, color: '#94a3b8' }}>
                  Distribusikan target rencana ini ke tim atau individu.
                </div>
                <div className="erp-form-row">
                  <div className="erp-field">
                    <label className="erp-label">Tim</label>
                    <select className="erp-select" value={distributeForm.team_id} onChange={(e) => setDistributeForm((f) => ({ ...f, team_id: e.target.value }))}>
                      <option value="">— Pilih Tim —</option>
                      {teams.map((t) => <option key={t.id} value={t.id}>{t.name} ({t.code})</option>)}
                    </select>
                  </div>
                  <div className="erp-field">
                    <label className="erp-label">Metode Distribusi</label>
                    <select className="erp-select" value={distributeForm.distribution_method} onChange={(e) => setDistributeForm((f) => ({ ...f, distribution_method: e.target.value }))}>
                      <option value="even">Rata-rata (Even)</option>
                      <option value="weighted">Berdasarkan Bobot (Weighted)</option>
                      <option value="manual">Manual</option>
                    </select>
                  </div>
                </div>
                <div className="erp-form-row">
                  <div className="erp-field">
                    <label className="erp-label">Revenue Target</label>
                    <input className="erp-input" type="number" value={distributeForm.revenue_target} onChange={(e) => setDistributeForm((f) => ({ ...f, revenue_target: e.target.value }))} placeholder="0" />
                  </div>
                  <div className="erp-field">
                    <label className="erp-label">Deal Count Target</label>
                    <input className="erp-input" type="number" value={distributeForm.deal_count_target} onChange={(e) => setDistributeForm((f) => ({ ...f, deal_count_target: e.target.value }))} placeholder="0" />
                  </div>
                </div>
                <div className="erp-form-row">
                  <div className="erp-field">
                    <label className="erp-label">Periode Mulai</label>
                    <input className="erp-input" type="date" value={distributeForm.period_start} onChange={(e) => setDistributeForm((f) => ({ ...f, period_start: e.target.value }))} />
                  </div>
                  <div className="erp-field">
                    <label className="erp-label">Periode Selesai</label>
                    <input className="erp-input" type="date" value={distributeForm.period_end} onChange={(e) => setDistributeForm((f) => ({ ...f, period_end: e.target.value }))} />
                  </div>
                </div>
                <div style={{ display: 'flex', gap: 8, marginTop: 16, justifyContent: 'flex-end' }}>
                  <button className="erp-btn" onClick={() => setActiveTab('items')}>Batal</button>
                  <button className="erp-btn erp-btn-primary" onClick={handleDistribute} disabled={distributing}>
                    {distributing ? 'Mendistribusikan...' : 'Distribusikan'}
                  </button>
                </div>
              </div>
            )}

            {/* TAB: TIMELINE */}
            {activeTab === 'timeline' && (
              <div style={{ padding: 20 }}>
                <div style={{ display: 'flex', flexDirection: 'column', gap: 12, fontSize: 12 }}>
                  <div style={{ display: 'flex', gap: 8, alignItems: 'center' }}>
                    <Calendar size={13} style={{ color: '#94a3b8' }} />
                    <span>Dibuat: {fmtDate(plan.created_at)}</span>
                  </div>
                  <div style={{ display: 'flex', gap: 8, alignItems: 'center' }}>
                    <Edit size={13} style={{ color: '#94a3b8' }} />
                    <span>Diperbarui: {fmtDate(plan.updated_at)}</span>
                  </div>
                  <div style={{ display: 'flex', gap: 8, alignItems: 'center' }}>
                    <Target size={13} style={{ color: '#94a3b8' }} />
                    <span>Plan Type: {PERIOD_TYPE_LABELS[plan.plan_type] || plan.plan_type}</span>
                  </div>
                </div>
              </div>
            )}
          </div>
        </div>

        <div style={{ marginTop: 12, fontSize: 11, color: '#94a3b8', display: 'flex', gap: 16 }}>
          <span>Dibuat: {fmtDate(plan.created_at)}</span>
          <span>Diperbarui: {fmtDate(plan.updated_at)}</span>
          <Link href="/crm/master/sales-targets/reports" className="erp-btn" style={{ fontSize: 10, padding: '4px 10px', textDecoration: 'none' }}><BarChart3 size={11} /> Laporan Target</Link>
        </div>
      </div>

      {/* EDIT PLAN DRAWER */}
      {showEditPlan && (
        <div className="erp-drawer-overlay" onClick={(e) => e.target === e.currentTarget && setShowEditPlan(false)}>
          <div className="erp-drawer" style={{ width: 560 }}>
            <div className="erp-drawer-header">
              <span className="erp-drawer-title">Edit Target Penjualan</span>
              <button className="erp-btn-icon" onClick={() => setShowEditPlan(false)}>×</button>
            </div>
            <form onSubmit={handleSavePlan}>
              <div className="erp-drawer-body">
                <div className="erp-form-row">
                  <div className="erp-field">
                    <label className="erp-label">Nama Target *</label>
                    <input className="erp-input" value={planForm.name} onChange={(e) => setPlanForm((f) => ({ ...f, name: e.target.value }))} />
                  </div>
                  <div className="erp-field">
                    <label className="erp-label">Tahun *</label>
                    <input className="erp-input" type="number" value={planForm.year} onChange={(e) => setPlanForm((f) => ({ ...f, year: Number(e.target.value) || new Date().getFullYear() }))} />
                  </div>
                </div>
                <div className="erp-form-row">
                  <div className="erp-field">
                    <label className="erp-label">Tipe Rencana</label>
                    <select className="erp-select" value={planForm.plan_type} onChange={(e) => setPlanForm((f) => ({ ...f, plan_type: e.target.value }))}>
                      <option value="annual">Tahunan</option>
                      <option value="quarterly">Kuartalan</option>
                      <option value="monthly">Bulanan</option>
                    </select>
                  </div>
                  <div className="erp-field">
                    <label className="erp-label">Status</label>
                    <select className="erp-select" value={planForm.status} onChange={(e) => setPlanForm((f) => ({ ...f, status: e.target.value }))}>
                      <option value="draft">Draft</option>
                      <option value="active">Aktif</option>
                      <option value="closed">Ditutup</option>
                    </select>
                  </div>
                </div>
              </div>
              <div className="erp-drawer-footer">
                <button type="button" className="erp-btn" onClick={() => setShowEditPlan(false)}>Batal</button>
                <button type="submit" className="erp-btn erp-btn-primary" disabled={savingPlan}>
                  {savingPlan ? 'Menyimpan...' : 'Simpan Perubahan'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* DELETE CONFIRM */}
      {deleteConfirm && (
        <div className="erp-overlay" onClick={(e) => e.target === e.currentTarget && setDeleteConfirm(false)}>
          <div className="erp-modal" style={{ width: 380, padding: 24 }}>
            <h3 style={{ fontSize: 15, fontWeight: 700, marginBottom: 8 }}>Hapus Target Penjualan</h3>
            <p style={{ fontSize: 13, color: '#94a3b8', marginBottom: 20 }}>
              Yakin ingin menghapus target <strong>{plan.name}</strong> (Tahun {plan.year})? Semua item target terkait akan dihapus.
            </p>
            <div style={{ display: 'flex', gap: 8, justifyContent: 'flex-end' }}>
              <button className="erp-btn" onClick={() => setDeleteConfirm(false)}>Batal</button>
              <button className="erp-btn erp-btn-primary" onClick={handleDelete} style={{ background: '#dc2626' }}>Hapus</button>
            </div>
          </div>
        </div>
      )}
</div>
  );
}

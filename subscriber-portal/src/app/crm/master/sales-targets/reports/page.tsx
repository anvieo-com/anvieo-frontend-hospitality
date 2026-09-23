'use client';

import { useState, useEffect, useCallback, useMemo } from 'react';
import Link from 'next/link';
import { api } from '@/lib/api';
import { useCrmPerm } from '@/components/CrmPermissionGate';
import LoadingOverlay from '@/components/LoadingOverlay';
import {
  ArrowLeft, Target, TrendingUp, Users, MapPin,
  AlertTriangle, RefreshCw, CheckCircle, UserCheck,
} from 'lucide-react';
import { useToast } from '@/components/ToastProvider';

const fmt = (n: number | string) => new Intl.NumberFormat('id-ID', { minimumFractionDigits: 0 }).format(Number(n) || 0);

interface SalesTargetPlan {
  id: string;
  name: string;
  year: number;
  plan_type: string;
  status: string;
  items: TargetItem[];
  created_at?: string;
}

interface TargetItem {
  id: string;
  target_type: string;
  employee_id?: string;
  employee_name?: string;
  team_id?: string;
  team_name?: string;
  territory_id?: string;
  territory_name?: string;
  period_start: string;
  period_end: string;
  revenue_target: number | string;
  deal_count_target?: number;
  new_customer_target?: number;
  actual_revenue?: number | string;
  actual_deals?: number;
  achievement_percent?: number | string;
  updated_at?: string;
}

const TARGET_TYPE_LABELS: Record<string, string> = {
  individual: 'Individu',
  team: 'Tim',
  territory: 'Wilayah',
  company: 'Perusahaan',
};

export default function SalesTargetReportsPage() {
  const { canRead, loading: permLoading } = useCrmPerm('targets');

  const [plans, setPlans] = useState<SalesTargetPlan[]>([]);
  const [loading, setLoading] = useState(true);
  const [yearFilter, setYearFilter] = useState(new Date().getFullYear());
  const { showToast } = useToast();
  const notify = (msg: string, ok = true) => showToast(msg, ok ? 'success' : 'error');
const fetchData = useCallback(async () => {
    if (!canRead) return;
    setLoading(true);
    try {
      const pages = await Promise.all([
        api.get(`/crm/sales-targets?year=${yearFilter}&limit=100`),
        api.get(`/crm/sales-targets?year=${yearFilter - 1}&limit=100`).catch(() => ({ data: [] })),
        api.get(`/crm/sales-targets?year=${yearFilter + 1}&limit=100`).catch(() => ({ data: [] })),
      ]);
      const raw = pages.flatMap((p: any) => Array.isArray(p.data) ? p.data : []);
      setPlans(raw);
    } catch (e: any) { notify(e?.message || 'Gagal memuat data laporan target', false); }
    finally { setLoading(false); }
  }, [canRead, yearFilter]);

  useEffect(() => { fetchData(); }, [fetchData]);

  // 1) ACHIEVEMENT BY TEAM / INDIVIDUAL / TERRITORY
  const byTeam = useMemo(() => {
    const map = new Map<string, { label: string; target: number; actual: number }>();
    plans.forEach((p) => {
      p.items?.forEach((i) => {
        if (i.target_type === 'team' && i.team_name) {
          const key = i.team_name;
          const cur = map.get(key) || { label: key, target: 0, actual: 0 };
          cur.target += Number(i.revenue_target || 0);
          cur.actual += Number(i.actual_revenue || 0);
          map.set(key, cur);
        }
      });
    });
    return [...map.values()].sort((a, b) => b.target - a.target).slice(0, 10).map((t) => ({
      ...t,
      pct: t.target ? (t.actual / t.target) * 100 : 0,
    }));
  }, [plans]);

  const byIndividual = useMemo(() => {
    const map = new Map<string, { label: string; target: number; actual: number }>();
    plans.forEach((p) => {
      p.items?.forEach((i) => {
        if (i.target_type === 'individual' && i.employee_name) {
          const key = i.employee_name;
          const cur = map.get(key) || { label: key, target: 0, actual: 0 };
          cur.target += Number(i.revenue_target || 0);
          cur.actual += Number(i.actual_revenue || 0);
          map.set(key, cur);
        }
      });
    });
    return [...map.values()].sort((a, b) => b.target - a.target).slice(0, 10).map((t) => ({
      ...t,
      pct: t.target ? (t.actual / t.target) * 100 : 0,
    }));
  }, [plans]);

  const byTerritory = useMemo(() => {
    const map = new Map<string, { label: string; target: number; actual: number }>();
    plans.forEach((p) => {
      p.items?.forEach((i) => {
        if (i.target_type === 'territory' && i.territory_name) {
          const key = i.territory_name;
          const cur = map.get(key) || { label: key, target: 0, actual: 0 };
          cur.target += Number(i.revenue_target || 0);
          cur.actual += Number(i.actual_revenue || 0);
          map.set(key, cur);
        }
      });
    });
    return [...map.values()].sort((a, b) => b.target - a.target).slice(0, 10).map((t) => ({
      ...t,
      pct: t.target ? (t.actual / t.target) * 100 : 0,
    }));
  }, [plans]);

  // 2) MONTHLY TREND
  const monthlyTrend = useMemo(() => {
    const months: { key: string; label: string; target: number; actual: number }[] = [];
    const now = new Date();
    for (let i = 5; i >= 0; i--) {
      const d = new Date(now.getFullYear(), now.getMonth() - i, 1);
      const key = `${d.getFullYear()}-${d.getMonth() + 1}`;
      months.push({ key, label: d.toLocaleDateString('id-ID', { month: 'short' }), target: 0, actual: 0 });
    }
    plans.forEach((p) => {
      p.items?.forEach((i) => {
        if (!i.period_start) return;
        const d = new Date(i.period_start);
        const key = `${d.getFullYear()}-${d.getMonth() + 1}`;
        const m = months.find((x) => x.key === key);
        if (!m) return;
        m.target += Number(i.revenue_target || 0);
        m.actual += Number(i.actual_revenue || 0);
      });
    });
    return months;
  }, [plans]);
  const maxTrend = Math.max(1, ...monthlyTrend.map((m) => Math.max(m.target, m.actual)));

  // 3) AT-RISK DASHBOARD
  const atRiskItems = useMemo(() => {
    const now = new Date();
    const result: {
      id: string;
      name: string;
      target_type: string;
      owner: string;
      target: number;
      actual: number;
      pct: number;
      daysLeft: number;
      risk: 'high' | 'medium' | 'low';
    }[] = [];
    plans.forEach((p) => {
      p.items?.forEach((i) => {
        const pct = Number(i.achievement_percent || (i.revenue_target ? (Number(i.actual_revenue || 0) / Number(i.revenue_target)) * 100 : 0));
        const end = new Date(i.period_end);
        const daysLeft = Math.ceil((end.getTime() - now.getTime()) / (1000 * 60 * 60 * 24));
        const owner = i.team_name || i.employee_name || i.territory_name || '-';
        const risk = pct < 50 && daysLeft < 30 ? 'high' : pct < 70 && daysLeft < 45 ? 'medium' : 'low';
        if (risk !== 'low' || pct < 100) {
          result.push({
            id: i.id,
            name: p.name,
            target_type: TARGET_TYPE_LABELS[i.target_type] || i.target_type,
            owner,
            target: Number(i.revenue_target || 0),
            actual: Number(i.actual_revenue || 0),
            pct,
            daysLeft,
            risk,
          });
        }
      });
    });
    return result.sort((a, b) => a.pct - b.pct);
  }, [plans]);

  if (!canRead && permLoading) {
    return <div className="erp-page"><LoadingOverlay loading text="Menyusun laporan..." /></div>;
  }

  if (!canRead) {
    return (
      <div className="erp-page">
        <div className="erp-scroll" style={{ display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
          <div className="erp-card" style={{ padding: 32, textAlign: 'center' }}>Anda tidak memiliki izin melihat laporan.</div>
        </div>
      </div>
    );
  }

  const RISK_LABELS: Record<string, { bg: string; color: string; label: string }> = {
    high: { bg: '#fee2e2', color: '#dc2626', label: 'Tinggi' },
    medium: { bg: '#fef3c7', color: '#d97706', label: 'Sedang' },
    low: { bg: '#d1fae5', color: '#059669', label: 'Rendah' },
  };

  return (
    <div className="erp-page">
      <LoadingOverlay loading={loading} text="Menyusun laporan..." />
      <div className="erp-topbar">
        <div style={{ display: 'flex', alignItems: 'center', gap: 12 }}>
          <Link href="/crm/master/sales-targets" className="erp-btn-icon" style={{ textDecoration: 'none' }}><ArrowLeft size={15} /></Link>
          <div>
            <div className="erp-topbar-title">Laporan Target Penjualan</div>
            <div className="erp-topbar-sub">Analisis capaian target per tim, individu, wilayah &amp; tren bulanan</div>
          </div>
        </div>
        <div style={{ display: 'flex', gap: 8, alignItems: 'center' }}>
          <select className="erp-select" style={{ width: 120 }} value={yearFilter} onChange={(e) => setYearFilter(Number(e.target.value))}>
            <option value={2024}>2024</option>
            <option value={2025}>2025</option>
            <option value={2026}>2026</option>
            <option value={2027}>2027</option>
          </select>
          <button className="erp-btn" onClick={fetchData}><RefreshCw size={14} /> Refresh</button>
        </div>
      </div>

      <div className="erp-scroll">
        {/* 1) ACHIEVEMENT BY TEAM / INDIVIDUAL / TERRITORY */}
        <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr 1fr', gap: 16, marginBottom: 16 }}>
          {/* BY TEAM */}
          <div className="erp-card" style={{ padding: 20 }}>
            <div className="erp-card-label" style={{ marginBottom: 16 }}>
              <Users size={15} style={{ color: '#2563eb' }} />
              <span>Achievement per Tim</span>
            </div>
            {byTeam.length === 0 && (
              <div style={{ textAlign: 'center', padding: 24, color: '#94a3b8', fontSize: 12 }}>Belum ada data</div>
            )}
            {byTeam.map((t, i) => (
              <div key={i} style={{ marginBottom: 10 }}>
                <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: 11.5, marginBottom: 4 }}>
                  <span style={{ fontWeight: 600, color: 'var(--text-main)' }}>{t.label}</span>
                  <span style={{ fontWeight: 700, color: '#2563eb' }}>{t.pct.toFixed(1)}%</span>
                </div>
                <div style={{ height: 8, borderRadius: 4, background: 'var(--border, #e2e8f0)', overflow: 'hidden' }}>
                  <div className="dark-keep-bg" style={{ height: '100%', width: `${Math.min(100, t.pct)}%`, background: t.pct >= 100 ? '#059669' : t.pct >= 80 ? '#d97706' : '#dc2626', borderRadius: 4 }} />
                </div>
              </div>
            ))}
          </div>

          {/* BY INDIVIDUAL */}
          <div className="erp-card" style={{ padding: 20 }}>
            <div className="erp-card-label" style={{ marginBottom: 16 }}>
              <UserCheck size={15} style={{ color: '#059669' }} />
              <span>Achievement per Individu</span>
            </div>
            {byIndividual.length === 0 && (
              <div style={{ textAlign: 'center', padding: 24, color: '#94a3b8', fontSize: 12 }}>Belum ada data</div>
            )}
            {byIndividual.map((t, i) => (
              <div key={i} style={{ marginBottom: 10 }}>
                <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: 11.5, marginBottom: 4 }}>
                  <span style={{ fontWeight: 600, color: 'var(--text-main)' }}>{t.label}</span>
                  <span style={{ fontWeight: 700, color: '#059669' }}>{t.pct.toFixed(1)}%</span>
                </div>
                <div style={{ height: 8, borderRadius: 4, background: 'var(--border, #e2e8f0)', overflow: 'hidden' }}>
                  <div className="dark-keep-bg" style={{ height: '100%', width: `${Math.min(100, t.pct)}%`, background: t.pct >= 100 ? '#059669' : t.pct >= 80 ? '#d97706' : '#dc2626', borderRadius: 4 }} />
                </div>
              </div>
            ))}
          </div>

          {/* BY TERRITORY */}
          <div className="erp-card" style={{ padding: 20 }}>
            <div className="erp-card-label" style={{ marginBottom: 16 }}>
              <MapPin size={15} style={{ color: '#7c3aed' }} />
              <span>Achievement per Wilayah</span>
            </div>
            {byTerritory.length === 0 && (
              <div style={{ textAlign: 'center', padding: 24, color: '#94a3b8', fontSize: 12 }}>Belum ada data</div>
            )}
            {byTerritory.map((t, i) => (
              <div key={i} style={{ marginBottom: 10 }}>
                <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: 11.5, marginBottom: 4 }}>
                  <span style={{ fontWeight: 600, color: 'var(--text-main)' }}>{t.label}</span>
                  <span style={{ fontWeight: 700, color: '#7c3aed' }}>{t.pct.toFixed(1)}%</span>
                </div>
                <div style={{ height: 8, borderRadius: 4, background: 'var(--border, #e2e8f0)', overflow: 'hidden' }}>
                  <div className="dark-keep-bg" style={{ height: '100%', width: `${Math.min(100, t.pct)}%`, background: t.pct >= 100 ? '#059669' : t.pct >= 80 ? '#d97706' : '#dc2626', borderRadius: 4 }} />
                </div>
              </div>
            ))}
          </div>
        </div>

        {/* 2) MONTHLY TREND */}
        <div className="erp-card" style={{ padding: 20, marginBottom: 16 }}>
          <div className="erp-card-label" style={{ marginBottom: 16 }}>
            <TrendingUp size={15} style={{ color: '#2563eb' }} />
            <span>Tren Capaian Target per Bulan (6 Bulan)</span>
          </div>
          {monthlyTrend.length === 0 && (
            <div style={{ textAlign: 'center', padding: 24, color: '#94a3b8', fontSize: 12 }}>Belum ada data</div>
          )}
          <div style={{ display: 'flex', alignItems: 'flex-end', gap: 10, height: 150 }}>
            {monthlyTrend.map((m, i) => (
              <div key={i} style={{ flex: 1, display: 'flex', flexDirection: 'column', alignItems: 'center', gap: 4, height: '100%', justifyContent: 'flex-end' }}>
                <span style={{ fontSize: 10, fontWeight: 700, color: 'var(--text-main)' }}>{m.target > 0 ? `${fmt((m.actual / m.target * 100))} %` : '-'}</span>
                <div style={{ display: 'flex', gap: 2, alignItems: 'flex-end', height: '100%', width: '100%', justifyContent: 'center' }}>
                  <div className="dark-keep-bg" style={{ width: 12, height: `${(m.target / maxTrend) * 100}%`, minHeight: m.target > 0 ? 4 : 2, background: '#94a3b8', borderRadius: '3px 3px 0 0', opacity: 0.5 }} />
                  <div className="dark-keep-bg" style={{ width: 12, height: `${(m.actual / maxTrend) * 100}%`, minHeight: m.actual > 0 ? 4 : 2, background: '#2563eb', borderRadius: '3px 3px 0 0', opacity: 0.85 }} />
                </div>
                <span style={{ fontSize: 10, color: '#94a3b8' }}>{m.label}</span>
              </div>
            ))}
          </div>
          <div style={{ display: 'flex', gap: 16, marginTop: 10, justifyContent: 'center', fontSize: 10.5 }}>
            <span style={{ display: 'flex', alignItems: 'center', gap: 6 }}><span className="dark-keep-bg" style={{ width: 10, height: 10, borderRadius: 3, background: '#94a3b8' }} /> Target</span>
            <span style={{ display: 'flex', alignItems: 'center', gap: 6 }}><span className="dark-keep-bg" style={{ width: 10, height: 10, borderRadius: 3, background: '#2563eb' }} /> Actual</span>
          </div>
        </div>

        {/* 3) AT-RISK DASHBOARD */}
        <div className="erp-card" style={{ overflow: 'hidden' }}>
          <div style={{ padding: '16px 20px', borderBottom: '1px solid var(--border)', display: 'flex', alignItems: 'center', gap: 8 }}>
            <AlertTriangle size={15} style={{ color: '#dc2626' }} />
            <span style={{ fontSize: 13, fontWeight: 700 }}>Target di Risiko — Achievement &lt; 100% ({atRiskItems.length})</span>
          </div>
          <table className="erp-table">
            <thead>
              <tr>
                <th>Rencana</th>
                <th>Tipe</th>
                <th>Owner</th>
                <th style={{ textAlign: 'right' }}>Target</th>
                <th style={{ textAlign: 'right' }}>Actual</th>
                <th style={{ textAlign: 'right' }}>Achievement</th>
                <th>Hari Tersisa</th>
                <th>Risiko</th>
              </tr>
            </thead>
            <tbody>
              {atRiskItems.length === 0 && (
                <tr>
                  <td colSpan={8} style={{ textAlign: 'center', padding: 32, color: '#94a3b8' }}>
                    <CheckCircle size={28} style={{ margin: '0 auto 8px', display: 'block', opacity: 0.5 }} />
                    Semua target berada di jalur baik (≥ 100%)
                  </td>
                </tr>
              )}
              {atRiskItems.slice(0, 30).map((item, i) => {
                const riskInfo = RISK_LABELS[item.risk] || RISK_LABELS.low;
                return (
                  <tr key={item.id}>
                    <td style={{ fontWeight: 600, color: 'var(--text-main)' }}>{item.name}</td>
                    <td>
                      <span style={{ padding: '2px 8px', borderRadius: 10, fontSize: 10, fontWeight: 700, background: '#ede9fe', color: '#7c3aed' }} className="dark-keep-bg">
                        {item.target_type}
                      </span>
                    </td>
                    <td>{item.owner}</td>
                    <td style={{ textAlign: 'right', fontFamily: 'monospace', fontSize: 11 }}>{fmt(item.target)}</td>
                    <td style={{ textAlign: 'right' }}>{fmt(item.actual)}</td>
                    <td style={{ textAlign: 'right' }}>
                      <span style={{
                        padding: '2px 8px', borderRadius: 10, fontSize: 10, fontWeight: 700,
                        background: item.pct >= 100 ? '#d1fae5' : item.pct >= 80 ? '#fef3c7' : '#fee2e2',
                        color: item.pct >= 100 ? '#059669' : item.pct >= 80 ? '#d97706' : '#dc2626',
                      }} className="dark-keep-bg">
                        {item.pct.toFixed(0)}%
                      </span>
                    </td>
                    <td>
                      {item.daysLeft > 0 ? (
                        <span style={{ fontSize: 11, color: '#d97706' }}>{item.daysLeft} hari</span>
                      ) : (
                        <span style={{ fontSize: 11, color: '#dc2626' }}>Berakhir</span>
                      )}
                    </td>
                    <td>
                      <Chip bg={riskInfo.bg} color={riskInfo.color} label={riskInfo.label} />
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>

        <div style={{ marginTop: 16, fontSize: 11, color: '#94a3b8', display: 'flex', gap: 24, flexWrap: 'wrap' }}>
          <span><Target size={12} style={{ display: 'inline', marginRight: 4 }} />Total rencana: {fmt(plans.length)}</span>
          <span><Target size={12} style={{ display: 'inline', marginRight: 4 }} />Total item: {fmt(plans.reduce((s, p) => s + (p.items?.length || 0), 0))}</span>
          <span><AlertTriangle size={12} style={{ display: 'inline', marginRight: 4 }} />Di risiko: {fmt(atRiskItems.length)}</span>
        </div>
      </div>
</div>
  );
}

function Chip({ bg, color, label }: { bg: string; color: string; label: string }) {
  return <span style={{ padding: '2px 8px', borderRadius: 10, fontSize: 10, fontWeight: 700, background: bg, color }} className="dark-keep-bg">{label}</span>;
}

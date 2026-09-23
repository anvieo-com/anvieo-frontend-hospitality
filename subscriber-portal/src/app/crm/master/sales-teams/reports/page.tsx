'use client';

import React, { useState, useEffect, useCallback, useMemo } from 'react';
import Link from 'next/link';
import { api } from '@/lib/api';
import { useCrmPerm } from '@/components/CrmPermissionGate';
import LoadingOverlay from '@/components/LoadingOverlay';
import {
  ArrowLeft, Users, BarChart3, GitBranch, Shield, MapPin, UserCheck,
  RefreshCw, Trophy, Target, DollarSign, Percent,
} from 'lucide-react';
import { useToast } from '@/components/ToastProvider';

const fmt = (n: number | string) => new Intl.NumberFormat('id-ID', { minimumFractionDigits: 0 }).format(Number(n) || 0);
const formatIDR = (num: number | string | null | undefined) => new Intl.NumberFormat('id-ID', { style: 'currency', currency: 'IDR', maximumFractionDigits: 0 }).format(Number(num) || 0);
const fmtDate = (d?: string) => (d ? new Date(d).toLocaleDateString('id-ID', { day: 'numeric', month: 'short', year: 'numeric' }) : '-');

interface SalesTeam {
  id: string;
  name: string;
  code: string;
  team_level: string;
  territory_name?: string;
  team_leader_name?: string;
  member_count?: number;
  revenue_target?: number;
  revenue_actual?: number;
  deal_count?: number;
  achievement_percent?: number;
  created_at?: string;
}

interface TeamMember {
  id: string;
  employee_name?: string;
  employee_id?: string;
  team_name?: string;
  territory_name?: string;
  revenue_actual?: number;
  revenue_target?: number;
  deal_count?: number;
  achievement_percent?: number;
  last_activity?: string;
}

const TEAM_LEVEL_LABELS: Record<string, string> = {
  region: 'Region',
  team: 'Team',
  pod: 'Pod',
};
const CHART_COLORS = ['#2563eb', '#059669', '#d97706', '#7c3aed', '#dc2626', '#0891b2', '#db2777', '#65a30d', '#ea580c', '#4f46e5'];
const MEDAL_COLORS = ['#d97706', '#94a3b8', '#b45309'];

export default function SalesTeamReportsPage() {
  const { canRead, loading: permLoading } = useCrmPerm('teams');

  const [teams, setTeams] = useState<SalesTeam[]>([]);
  const [members, setMembers] = useState<TeamMember[]>([]);
  const [territories, setTerritories] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [territoryFilter, setTerritoryFilter] = useState('');
  const { showToast } = useToast();
  const notify = (msg: string, ok = true) => showToast(msg, ok ? 'success' : 'error');
const fetchData = useCallback(async () => {
    if (!canRead) return;
    setLoading(true);
    try {
      const tRes = await api.get('/crm/sales-teams?limit=100');
      const tData = Array.isArray(tRes.data) ? tRes.data : [];
      setTeams(tData);

      const mRes = await api.get('/crm/analytics/leaderboard?limit=200&metric=revenue');
      const mData = Array.isArray(mRes.data) ? mRes.data : [];
      setMembers(mData);

      const terRes = await api.get('/crm/master/territories?limit=100');
      setTerritories(Array.isArray(terRes.data) ? terRes.data : []);
    } catch (e: any) { notify(e?.message || 'Gagal memuat data laporan', false); }
    finally { setLoading(false); }
  }, [canRead]);

  useEffect(() => { fetchData(); }, [fetchData]);

  // 1) TEAM COMPARISON — revenue achievement per team (top 10)
  const teamComparison = useMemo(() => {
    const filtered = territoryFilter
      ? teams.filter((t) => t.territory_name)
      : teams;
    return [...filtered]
      .sort((a, b) => Number(b.revenue_actual || 0) - Number(a.revenue_actual || 0))
      .slice(0, 10)
      .map((t) => ({
        name: t.name,
        code: t.code,
        target: Number(t.revenue_target || 0),
        actual: Number(t.revenue_actual || 0),
        pct: Number(t.achievement_percent || (t.revenue_target ? (t.revenue_actual || 0) / t.revenue_target * 100 : 0)),
        level: t.team_level,
      }));
  }, [teams, territoryFilter]);
  const maxTeamTarget = Math.max(1, ...teamComparison.map((t) => t.target), ...teamComparison.map((t) => t.actual));

  // 2) MEMBER PERFORMANCE MATRIX
  const memberMatrix = useMemo(() => {
    const filtered = territoryFilter && members.length
      ? members // territory filtering would require territory info per member
      : members;
    return [...filtered]
      .sort((a, b) => Number(b.revenue_actual || 0) - Number(a.revenue_actual || 0))
      .slice(0, 20)
      .map((m, i) => ({
        rank: i + 1,
        name: m.employee_name || `Employee ${String(m.employee_id || '').slice(0, 8)}`,
        team: m.team_name || '-',
        territory: m.territory_name || '-',
        target: Number(m.revenue_target || 0),
        actual: Number(m.revenue_actual || 0),
        deals: Number(m.deal_count || 0),
        pct: Number(m.achievement_percent || (m.revenue_target ? (m.revenue_actual || 0) / m.revenue_target * 100 : 0)),
        lastActivity: m.last_activity,
      }));
  }, [members, territoryFilter]);
  const maxMemberTarget = Math.max(1, ...memberMatrix.map((m) => m.target), 1);

  // 3) TERRITORY COVERAGE
  const territoryCoverage = useMemo(() => {
    const map = new Map<string, { name: string; teams: number; members: number; revenue: number; target: number }>();
    teams.forEach((t) => {
      const key = t.territory_name || 'Tanpa Wilayah';
      const cur = map.get(key) || { name: key, teams: 0, members: 0, revenue: 0, target: 0 };
      cur.teams += 1;
      cur.members += Number(t.member_count || 0);
      cur.revenue += Number(t.revenue_actual || 0);
      cur.target += Number(t.revenue_target || 0);
      map.set(key, cur);
    });
    return [...map.values()]
      .sort((a, b) => (b.target || 1) - (a.target || 1))
      .map((t) => ({ ...t, pct: t.target ? (t.revenue / t.target) * 100 : 0 }));
  }, [teams]);
  const maxTerritoryRevenue = Math.max(1, ...territoryCoverage.map((t) => t.revenue));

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

  return (
    <div className="erp-page">
      <LoadingOverlay loading={loading} text="Menyusun laporan..." />
      <div className="erp-topbar">
        <div style={{ display: 'flex', alignItems: 'center', gap: 12 }}>
          <Link href="/crm/master/sales-teams" className="erp-btn-icon" style={{ textDecoration: 'none' }}><ArrowLeft size={15} /></Link>
          <div>
            <div className="erp-topbar-title">Laporan Tim Penjualan</div>
            <div className="erp-topbar-sub">Analisis performa tim, matrix anggota, &amp; cakupan wilayah (maks. 100 data)</div>
          </div>
        </div>
        <div style={{ display: 'flex', gap: 8, alignItems: 'center' }}>
          <select
            className="erp-select"
            style={{ width: 200 }}
            value={territoryFilter}
            onChange={(e) => setTerritoryFilter(e.target.value)}
          >
            <option value="">Semua Wilayah</option>
            {territories.map((t) => (
              <option key={t.id} value={t.id}>{t.name}</option>
            ))}
          </select>
          <button className="erp-btn" onClick={fetchData}><RefreshCw size={14} /> Refresh</button>
        </div>
      </div>

      <div className="erp-scroll">
        {/* 1) TEAM COMPARISON CHART */}
        <div className="erp-card" style={{ padding: 20, marginBottom: 16 }}>
          <div className="erp-card-label" style={{ marginBottom: 16 }}>
            <BarChart3 size={15} style={{ color: '#2563eb' }} />
            <span>Perbandingan Tim — Revenue Target vs Actual</span>
          </div>
          {teamComparison.length === 0 && (
            <div style={{ textAlign: 'center', padding: 32, color: '#94a3b8', fontSize: 12 }}>
              <Trophy size={28} style={{ margin: '0 auto 8px', display: 'block', opacity: 0.5 }} />
              Belum ada data perbandingan tim
            </div>
          )}
          {teamComparison.map((t, i) => {
            const medal = i < 3 ? MEDAL_COLORS[i] : '#cbd5e1';
            return (
              <div key={i} style={{ marginBottom: i < teamComparison.length - 1 ? 14 : 0 }}>
                <div style={{ display: 'flex', alignItems: 'center', gap: 8, marginBottom: 4 }}>
                  <span className="dark-keep-bg" style={{ width: 26, height: 26, borderRadius: 8, display: 'inline-flex', alignItems: 'center', justifyContent: 'center', fontWeight: 700, fontSize: 11, color: i < 3 ? '#fff' : '#64748b', background: medal }}>
                    {i < 3 ? <Trophy size={14} /> : (i + 1)}
                  </span>
                  <span style={{ fontSize: 12, fontWeight: 700, minWidth: 120, color: 'var(--text-main)' }}>{t.name}</span>
                  <span style={{ fontFamily: 'monospace', fontSize: 10, color: '#94a3b8' }}>({t.code})</span>
                  <span style={{ fontSize: 11, color: '#94a3b8', marginLeft: 'auto' }}>{t.pct.toFixed(1)}%</span>
                </div>
                <div style={{ display: 'flex', alignItems: 'flex-end', gap: 4, height: 24, paddingLeft: 34 }}>
                  <div className="dark-keep-bg" style={{ flex: 1, height: `${(t.target / maxTeamTarget) * 100}%`, minHeight: 4, background: '#e2e8f0', borderRadius: 3 }} />
                  <div className="dark-keep-bg" style={{ flex: 1, height: `${(t.actual / maxTeamTarget) * 100}%`, minHeight: t.actual > 0 ? 4 : 2, background: CHART_COLORS[i % CHART_COLORS.length], borderRadius: 3 }} />
                </div>
                <div style={{ display: 'flex', gap: 16, marginTop: 2, fontSize: 10.5, color: '#94a3b8', paddingLeft: 34 }}>
                  <span>Target: {formatIDR(t.target)}</span>
                  <span>Actual: {formatIDR(t.actual)}</span>
                </div>
              </div>
            );
          })}
        </div>

        <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 16, marginBottom: 16 }}>
          {/* 2) MEMBER PERFORMANCE MATRIX */}
          <div className="erp-card" style={{ overflow: 'hidden' }}>
            <div style={{ padding: '16px 20px', borderBottom: '1px solid var(--border)', display: 'flex', alignItems: 'center', gap: 8 }}>
              <UserCheck size={15} style={{ color: '#059669' }} />
              <span style={{ fontSize: 13, fontWeight: 700 }}>Matrix Performa Anggota (Top 20)</span>
            </div>
            <div style={{ overflowX: 'auto' }}>
              <table className="erp-table" style={{ minWidth: 640 }}>
                <thead>
                  <tr>
                    <th>#</th>
                    <th>Nama</th>
                    <th>Tim</th>
                    <th>Wilayah</th>
                    <th style={{ textAlign: 'right' }}>Target</th>
                    <th style={{ textAlign: 'right' }}>Actual</th>
                    <th style={{ textAlign: 'right' }}>Achievement</th>
                  </tr>
                </thead>
                <tbody>
                  {memberMatrix.length === 0 && (
                    <tr><td colSpan={7} style={{ textAlign: 'center', padding: 32, color: '#94a3b8' }}>Belum ada data performa anggota</td></tr>
                  )}
                  {memberMatrix.map((m, i) => (
                    <tr key={i}>
                      <td>
                        <span className="dark-keep-bg" style={{ width: 28, height: 28, borderRadius: 8, display: 'inline-flex', alignItems: 'center', justifyContent: 'center', fontWeight: 700, fontSize: 11, background: i < 3 ? MEDAL_COLORS[i] : '#e2e8f0', color: i < 3 ? '#fff' : '#64748b' }}>{m.rank}</span>
                      </td>
                      <td style={{ fontWeight: i < 3 ? 700 : 500 }}>{m.name}</td>
                      <td>{m.team}</td>
                      <td><MapPin size={11} style={{ display: 'inline', marginRight: 4 }} />{m.territory}</td>
                      <td style={{ textAlign: 'right', fontFamily: 'monospace', fontSize: 11 }}>{fmt(m.target)}</td>
                      <td style={{ textAlign: 'right', fontWeight: 600 }}>{fmt(m.actual)}</td>
                      <td style={{ textAlign: 'right' }}>
                        <span style={{
                          padding: '2px 8px', borderRadius: 10, fontSize: 10, fontWeight: 700,
                          background: m.pct >= 100 ? '#d1fae5' : m.pct >= 80 ? '#fef3c7' : '#fee2e2',
                          color: m.pct >= 100 ? '#059669' : m.pct >= 80 ? '#d97706' : '#dc2626',
                        }} className="dark-keep-bg">
                          {m.pct.toFixed(0)}%
                        </span>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>

          {/* 3) TERRITORY COVERAGE */}
          <div className="erp-card" style={{ padding: 20 }}>
            <div className="erp-card-label" style={{ marginBottom: 16 }}>
              <MapPin size={15} style={{ color: '#7c3aed' }} />
              <span>Cakupan Wilayah</span>
            </div>
            {territoryCoverage.length === 0 && (
              <div style={{ textAlign: 'center', padding: 24, color: '#94a3b8', fontSize: 12 }}>
                Belum ada data wilayah
              </div>
            )}
            {territoryCoverage.map((t, i) => (
              <div key={i} style={{ marginBottom: 12 }}>
                <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: 11.5, marginBottom: 4 }}>
                  <span style={{ fontWeight: 600, color: 'var(--text-main)' }}>{t.name}</span>
                  <span style={{ color: '#94a3b8' }}>{t.teams} tim · {t.members} anggota</span>
                </div>
                <div style={{ display: 'flex', gap: 6, alignItems: 'center' }}>
                  <div style={{ flex: 1, height: 8, borderRadius: 4, background: 'var(--border, #e2e8f0)', overflow: 'hidden' }}>
                    <div className="dark-keep-bg" style={{ height: '100%', width: `${(t.revenue / maxTerritoryRevenue) * 100}%`, background: CHART_COLORS[i % CHART_COLORS.length], borderRadius: 4 }} />
                  </div>
                  <span style={{ fontSize: 10.5, fontFamily: 'monospace', minWidth: 120, textAlign: 'right', color: 'var(--text-main)' }}>{formatIDR(t.revenue)}</span>
                </div>
                <div style={{ display: 'flex', gap: 16, marginTop: 2, fontSize: 10, color: '#94a3b8' }}>
                  <span>Target: {formatIDR(t.target)}</span>
                  <span>Target: {formatIDR(t.target)}</span>
                  <span>Achievement: {t.pct.toFixed(1)}%</span>
                </div>
              </div>
            ))}
          </div>
        </div>

        {/* SUMMARY FOOTER */}
        <div style={{ marginTop: 16, fontSize: 11, color: '#94a3b8', display: 'flex', gap: 24, flexWrap: 'wrap' }}>
          <span><Shield size={12} style={{ display: 'inline', marginRight: 4 }} />Total tim: {fmt(teams.length)}</span>
          <span><Users size={12} style={{ display: 'inline', marginRight: 4 }} />Total anggota: {fmt(members.length)}</span>
          <span><Target size={12} style={{ display: 'inline', marginRight: 4 }} />Target tim: {formatIDR(teams.reduce((s, t) => s + Number(t.revenue_target || 0), 0))}</span>
          <span><DollarSign size={12} style={{ display: 'inline', marginRight: 4 }} />Actual: {formatIDR(teams.reduce((s, t) => s + Number(t.revenue_actual || 0), 0))}</span>
          <span><Percent size={12} style={{ display: 'inline', marginRight: 4 }} />Achievement: {teams.reduce((s, t) => s + Number(t.achievement_percent || 0), 0) / Math.max(1, teams.length) || 0}%</span>
        </div>
      </div>
</div>
  );
}

'use client';

import React, { useState, useEffect, useCallback, useMemo } from 'react';
import Link from 'next/link';
import { useParams, useRouter } from 'next/navigation';
import { api } from '@/lib/api';
import { useCrmPerm } from '@/components/CrmPermissionGate';
import LoadingOverlay from '@/components/LoadingOverlay';
import {
  ArrowLeft, Shield, Users, MapPin, UserCheck, Calendar, History,
  TrendingUp, DollarSign, Target, Edit3, Trash2, AlertCircle,
  Activity, BarChart3, GitBranch,
} from 'lucide-react';
import { useToast } from '@/components/ToastProvider';

const fmt = (n: number | string) => new Intl.NumberFormat('id-ID', { minimumFractionDigits: 0 }).format(Number(n) || 0);
const formatIDR = (num: number | string | null | undefined) => new Intl.NumberFormat('id-ID', { style: 'currency', currency: 'IDR', maximumFractionDigits: 0 }).format(Number(num) || 0);
const fmtDate = (d?: string) => (d ? new Date(d).toLocaleDateString('id-ID', { day: 'numeric', month: 'short', year: 'numeric' }) : '-');

interface SalesTeamDetail {
  id: string;
  name: string;
  code: string;
  team_level: string;
  parent_team_id?: string;
  parent_team_name?: string;
  territory_id?: string;
  territory_name?: string;
  team_leader_id?: string;
  team_leader_name?: string;
  manager_id?: string;
  manager_name?: string;
  member_count: number;
  sub_team_count: number;
  created_at?: string;
  updated_at?: string;
}

interface TeamMember {
  id: string;
  employee_id: string;
  employee_name?: string;
  role: string;
  can_approve_discount: boolean;
  max_discount_percent?: number | string;
  can_view_team_pipeline: boolean;
  can_view_all_pipelines: boolean;
  created_at?: string;
}

interface SubTeam {
  id: string;
  name: string;
  code: string;
  team_level: string;
  member_count: number;
}

const TEAM_LEVEL_LABELS: Record<string, string> = {
  region: 'Region',
  team: 'Team',
  pod: 'Pod',
};
const TEAM_LEVEL_COLORS: Record<string, { bg: string; color: string }> = {
  region: { bg: '#dbeafe', color: '#2563eb' },
  team: { bg: '#d1fae5', color: '#059669' },
  pod: { bg: '#ede9fe', color: '#7c3aed' },
};

const ROLE_LABELS: Record<string, string> = {
  manager: 'Manager',
  team_lead: 'Team Lead',
  senior_rep: 'Senior Rep',
  rep: 'Sales Rep',
  sdr: 'SDR',
  bdr: 'BDR',
};
const ROLE_COLORS: Record<string, { bg: string; color: string }> = {
  manager: { bg: '#ede9fe', color: '#7c3aed' },
  team_lead: { bg: '#fef3c7', color: '#d97706' },
  senior_rep: { bg: '#dbeafe', color: '#2563eb' },
  rep: { bg: '#f1f5f9', color: '#475569' },
  sdr: { bg: '#d1fae5', color: '#059669' },
  bdr: { bg: '#ffedd5', color: '#ea580c' },
};

function Chip({ bg, color, label }: { bg: string; color: string; label: string }) {
  return <span style={{ padding: '2px 8px', borderRadius: 10, fontSize: 10, fontWeight: 700, background: bg, color }} className="dark-keep-bg">{label}</span>;
}

export default function SalesTeamDetailPage() {
  const params = useParams();
  const router = useRouter();
  const teamId = params.id as string;
  const { canUpdate, canDelete, canRead, loading: permLoading } = useCrmPerm('teams');

  const [team, setTeam] = useState<SalesTeamDetail | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [activeTab, setActiveTab] = useState('members');
  const [tabLoading, setTabLoading] = useState(false);

  const [members, setMembers] = useState<TeamMember[]>([]);
  const [subTeams, setSubTeams] = useState<SubTeam[]>([]);
  const [stats, setStats] = useState<any>({});

  const [showEdit, setShowEdit] = useState(false);
  const [editForm, setEditForm] = useState({ name: '', code: '', team_level: 'team', territory_id: '', team_leader_id: '', manager_id: '' });
  const [saving, setSaving] = useState(false);
  const [deleteConfirm, setDeleteConfirm] = useState(false);

  const [territories, setTerritories] = useState<any[]>([]);
  const { showToast } = useToast();
  const notify = (msg: string, ok = true) => showToast(msg, ok ? 'success' : 'error');
const fetchDetail = useCallback(async () => {
    if (!canRead) return;
    setLoading(true);
    setError(null);
    try {
      const res = await api.get(`/crm/sales-teams/${teamId}`);
      if (res.success && res.data) {
        const d = res.data;
        setTeam(d);
        setEditForm({
          name: d.name || '',
          code: d.code || '',
          team_level: d.team_level || 'team',
          territory_id: d.territory_id || '',
          team_leader_id: d.team_leader_id || '',
          manager_id: d.manager_id || '',
        });
      } else {
        setError('Tim penjualan tidak ditemukan');
      }
    } catch (e: any) { setError(e?.message || 'Gagal memuat detail tim'); }
    finally { setLoading(false); }
  }, [teamId, canRead]);

  useEffect(() => { fetchDetail(); }, [fetchDetail]);

  const fetchTabData = useCallback(async (tab: string) => {
    if (!canRead) return;
    setTabLoading(true);
    try {
      if (tab === 'members') {
        const res = await api.get(`/crm/sales-teams/${teamId}/members?limit=100`);
        const data = Array.isArray(res.data) ? res.data : [];
        setMembers(data);
      } else if (tab === 'sub-teams') {
        const params = new URLSearchParams();
        params.set('limit', '100');
        params.set('team_level', 'pod');
        const res = await api.get(`/crm/sales-teams?${params.toString()}`);
        const data = Array.isArray(res.data) ? res.data.filter((t: any) => t.parent_team_id === teamId) : [];
        setSubTeams(data);
      } else if (tab === 'performance') {
        try {
          const res = await api.get(`/crm/analytics/targets?team_id=${teamId}`);
          setStats(res.data || {});
        } catch {
          setStats({});
        }
      }
    } catch (e: any) { notify(e?.message || 'Gagal memuat data tab', false); }
    finally { setTabLoading(false); }
  }, [teamId, canRead]);

  useEffect(() => { fetchTabData(activeTab); }, [activeTab, fetchTabData]);

  useEffect(() => {
    api.get('/crm/master/territories?limit=100')
      .then((res: any) => setTerritories(Array.isArray(res.data) ? res.data : []))
      .catch(() => { });
  }, []);

  const teamLevel = team ? TEAM_LEVEL_COLORS[team.team_level] || { bg: '#f1f5f9', color: '#475569' } : { bg: '#f1f5f9', color: '#475569' };

  const handleSaveEdit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!editForm.name.trim() || !editForm.code.trim()) { notify('Nama dan kode tim wajib diisi', false); return; }
    setSaving(true);
    try {
      await api.put(`/crm/sales-teams/${teamId}`, {
        name: editForm.name.trim(),
        code: editForm.code.trim(),
        team_level: editForm.team_level,
        territory_id: editForm.territory_id || null,
        team_leader_id: editForm.team_leader_id || null,
        manager_id: editForm.manager_id || null,
      });
      notify('Tim penjualan berhasil diperbarui');
      setShowEdit(false);
      fetchDetail();
    } catch (e: any) { notify(e?.message || 'Gagal memperbarui tim penjualan', false); }
    finally { setSaving(false); }
  };

  const handleDelete = async () => {
    try {
      await api.delete(`/crm/sales-teams/${teamId}`);
      notify('Tim penjualan berhasil dihapus');
      router.push('/crm/master/sales-teams');
    } catch (e: any) { notify(e?.message || 'Gagal menghapus tim penjualan', false); }
  };

  if (permLoading || (loading && !team)) {
    return <div className="erp-page"><LoadingOverlay loading text="Memuat tim penjualan..." /></div>;
  }

  if (error || !team) {
    return (
      <div className="erp-page">
        <div className="erp-scroll" style={{ display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
          <div className="erp-card" style={{ padding: 32, textAlign: 'center', maxWidth: 420 }}>
            <AlertCircle size={40} style={{ color: '#dc2626', margin: '0 auto 12px' }} />
            <h3 style={{ fontSize: 16, fontWeight: 700, marginBottom: 8 }}>{error || 'Tim penjualan tidak ditemukan'}</h3>
            <Link href="/crm/master/sales-teams" className="erp-btn erp-btn-primary" style={{ display: 'inline-flex', textDecoration: 'none' }}>
              Kembali ke Daftar Tim
            </Link>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="erp-page">
      <LoadingOverlay loading={loading || tabLoading || permLoading} text={loading ? 'Memuat tim...' : 'Memuat...'} />
      <div className="erp-topbar">
        <div style={{ display: 'flex', alignItems: 'center', gap: 12 }}>
          <button className="erp-btn-icon" onClick={() => router.push('/crm/master/sales-teams')}><ArrowLeft size={15} /></button>
          <div>
            <div className="erp-topbar-title">{team.name}</div>
            <div className="erp-topbar-sub">Kode: {team.code} — {TEAM_LEVEL_LABELS[team.team_level] || team.team_level}</div>
          </div>
        </div>
        <div style={{ display: 'flex', gap: 8 }}>
          {canUpdate && <button className="erp-btn" onClick={() => setShowEdit(true)}><Edit3 size={14} /> Edit</button>}
          {canDelete && <button className="erp-btn" onClick={() => setDeleteConfirm(true)}><Trash2 size={14} style={{ color: '#dc2626' }} /> Hapus</button>}
        </div>
      </div>

      <div className="erp-scroll">
        <div style={{ display: 'grid', gridTemplateColumns: '2fr 1fr', gap: 16, alignItems: 'start' }}>
          {/* KOLOM UTAMA */}
          <div>
            {/* HEADER CARD */}
            <div className="erp-card" style={{ padding: 20, marginBottom: 16, display: 'flex', gap: 16, alignItems: 'center', flexWrap: 'wrap' }}>
              <div style={{ width: 56, height: 56, borderRadius: 14, display: 'flex', alignItems: 'center', justifyContent: 'center', background: `${teamLevel.color}1a` }}>
                <Shield size={26} style={{ color: teamLevel.color }} />
              </div>
              <div style={{ flex: 1, minWidth: 200 }}>
                <div style={{ fontSize: 18, fontWeight: 700, color: 'var(--text-main)' }}>{team.name}</div>
                <div style={{ display: 'flex', gap: 8, marginTop: 8, flexWrap: 'wrap' }}>
                  <Chip bg={teamLevel.bg} color={teamLevel.color} label={TEAM_LEVEL_LABELS[team.team_level] || team.team_level || '-'} />
                  {team.territory_name && <Chip bg="#fef3c7" color="#d97706" label={team.territory_name} />}
                  {team.team_level === 'region' && <Chip bg="#ede9fe" color="#7c3aed" label="Region" />}
                </div>
                <div style={{ display: 'flex', gap: 16, flexWrap: 'wrap', marginTop: 10, fontSize: 12, color: '#94a3b8' }}>
                  <span style={{ display: 'flex', alignItems: 'center', gap: 4 }}><UserCheck size={12} /> Leader: {team.team_leader_name || '-'}</span>
                  <span style={{ display: 'flex', alignItems: 'center', gap: 4 }}><UserCheck size={12} /> Manager: {team.manager_name || '-'}</span>
                </div>
              </div>
              <Chip bg="#2563eb1a" color="#2563eb" label={team.code} />
            </div>

            {/* STATS */}
            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(160px, 1fr))', gap: 12, marginBottom: 16 }}>
              {[
                { label: 'Anggota', value: fmt(team.member_count || members.length), color: '#2563eb', icon: Users },
                { label: 'Sub-Tim', value: fmt(team.sub_team_count || subTeams.length), color: '#7c3aed', icon: GitBranch },
                { label: 'Pipeline', value: formatIDR(stats.pipeline || 0), color: '#d97706', icon: TrendingUp },
                { label: 'Revenue', value: formatIDR(stats.revenue || 0), color: '#059669', icon: DollarSign },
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
                  { id: 'members', label: `Anggota (${members.length})`, icon: Users },
                  { id: 'sub-teams', label: `Sub-Tim (${subTeams.length})`, icon: GitBranch },
                  { id: 'performance', label: 'Performa', icon: BarChart3 },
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
                {/* TAB: MEMBERS */}
                {activeTab === 'members' && (
                  <table className="erp-table">
                    <thead>
                      <tr><th>Nama</th><th>Role</th><th>Approve Discount</th><th>max Disc %</th><th>Team View</th><th>All Pipelines</th><th>Bergabung</th></tr>
                    </thead>
                    <tbody>
                      {members.length === 0 && (
                        <tr><td colSpan={7} style={{ textAlign: 'center', padding: 32, color: '#94a3b8' }}>Belum ada anggota tim</td></tr>
                      )}
                      {members.map((m) => {
                        const roleInfo = ROLE_COLORS[m.role] || { bg: '#f1f5f9', color: '#475569' };
                        return (
                          <tr key={m.id}>
                            <td style={{ fontWeight: 600 }}>{m.employee_name || '-'}</td>
                            <td><Chip bg={roleInfo.bg} color={roleInfo.color} label={ROLE_LABELS[m.role] || m.role} /></td>
                            <td>{m.can_approve_discount ? <Chip bg="#d1fae5" color="#059669" label="Ya" /> : <Chip bg="#fee2e2" color="#dc2626" label="Tidak" />}</td>
                            <td>{fmt(m.max_discount_percent || 0)}%</td>
                            <td>{m.can_view_team_pipeline ? <Chip bg="#dbeafe" color="#2563eb" label="Team" /> : '-'}</td>
                            <td>{m.can_view_all_pipelines ? <Chip bg="#ede9fe" color="#7c3aed" label="All" /> : '-'}</td>
                            <td>{fmtDate(m.created_at)}</td>
                          </tr>
                        );
                      })}
                    </tbody>
                  </table>
                )}

                {/* TAB: SUB-TEAMS */}
                {activeTab === 'sub-teams' && (
                  <table className="erp-table">
                    <thead><tr><th>Nama Tim</th><th>Kode</th><th>Level</th><th>Anggota</th></tr></thead>
                    <tbody>
                      {subTeams.length === 0 && (
                        <tr><td colSpan={4} style={{ textAlign: 'center', padding: 32, color: '#94a3b8' }}>Tidak ada sub-tim</td></tr>
                      )}
                      {subTeams.map((t) => (
                        <tr key={t.id}>
                          <td>
                            <Link href={`/crm/master/sales-teams/${t.id}`} style={{ fontWeight: 600, color: '#2563eb', textDecoration: 'none' }}>{t.name}</Link>
                          </td>
                          <td style={{ fontFamily: 'monospace', fontSize: 11 }}>{t.code}</td>
                          <td>
                            <Chip bg={TEAM_LEVEL_COLORS[t.team_level]?.bg || '#f1f5f9'} color={TEAM_LEVEL_COLORS[t.team_level]?.color || '#475569'} label={TEAM_LEVEL_LABELS[t.team_level] || t.team_level} />
                          </td>
                          <td>{fmt(t.member_count)}</td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                )}

                {/* TAB: PERFORMANCE */}
                {activeTab === 'performance' && (
                  <div style={{ padding: 20 }}>
                    {stats === null || Object.keys(stats).length === 0 ? (
                      <div style={{ textAlign: 'center', padding: 40, color: '#94a3b8' }}>
                        <BarChart3 size={32} style={{ margin: '0 auto 8px', display: 'block', opacity: 0.5 }} />
                        Belum ada data performa
                      </div>
                    ) : (
                      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(180px, 1fr))', gap: 16 }}>
                        {[
                          { label: 'Revenue Target', value: formatIDR(stats.revenue_target || 0), color: '#2563eb' },
                          { label: 'Revenue Actual', value: formatIDR(stats.revenue_actual || 0), color: '#059669' },
                          { label: 'Achievement', value: `${fmt(stats.achievement_percent || 0)}%`, color: '#7c3aed' },
                          { label: 'Total Deals', value: fmt(stats.deal_count || 0), color: '#d97706' },
                        ].map((s, i) => (
                          <div key={i} className="erp-card" style={{ padding: 16, textAlign: 'center' }}>
                            <div style={{ fontSize: 10.5, fontWeight: 700, textTransform: 'uppercase', letterSpacing: '0.5px', color: '#94a3b8', marginBottom: 6 }}>{s.label}</div>
                            <div style={{ fontSize: 16, fontWeight: 700, color: s.color }}>{s.value}</div>
                          </div>
                        ))}
                      </div>
                    )}
                  </div>
                )}

                {/* TAB: TIMELINE */}
                {activeTab === 'timeline' && (
                  <div style={{ padding: 20 }}>
                    <div style={{ fontSize: 11, color: '#94a3b8', marginBottom: 12 }}>
                      <Calendar size={12} style={{ display: 'inline', marginRight: 4 }} /> Dibuat: {fmtDate(team.created_at)} | Diperbarui: {fmtDate(team.updated_at)}
                    </div>
                    <div style={{ display: 'flex', flexDirection: 'column', gap: 12, fontSize: 12, color: '#94a3b8' }}>
                      <div>Team: {team.name} (Code: {team.code})</div>
                      <div>Level: {TEAM_LEVEL_LABELS[team.team_level] || team.team_level}</div>
                      {team.parent_team_name && <div>Parent: {team.parent_team_name}</div>}
                      {team.territory_name && <div>Territory: {team.territory_name}</div>}
                      {team.team_leader_name && <div>Team Leader: {team.team_leader_name}</div>}
                      {team.manager_name && <div>Manager: {team.manager_name}</div>}
                    </div>
                  </div>
                )}
              </div>
            </div>

            <div style={{ marginTop: 12, fontSize: 11, color: '#94a3b8', display: 'flex', gap: 16 }}>
              <span>Dibuat: {fmtDate(team.created_at)}</span>
              <span>Diperbarui: {fmtDate(team.updated_at)}</span>
              <Link href="/crm/master/sales-teams/reports" className="erp-btn" style={{ fontSize: 10, padding: '4px 10px', textDecoration: 'none' }}><BarChart3 size={11} /> Laporan Tim</Link>
            </div>
          </div>

          {/* SIDEBAR */}
          <div style={{ display: 'flex', flexDirection: 'column', gap: 16 }}>
            <div className="erp-card" style={{ padding: 20 }}>
              <div className="erp-card-label" style={{ marginBottom: 14 }}>
                <Activity size={15} style={{ color: '#2563eb' }} />
                <span>Aksi Tim</span>
              </div>
              <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
                {canUpdate && <button className="erp-btn" style={{ justifyContent: 'flex-start' }} onClick={() => setShowEdit(true)}><Edit3 size={14} /> Edit Tim</button>}
                {canRead && <Link href="/crm/master/sales-teams/org-chart" className="erp-btn" style={{ justifyContent: 'flex-start', textDecoration: 'none' }}><GitBranch size={14} /> Org Chart</Link>}
                <Link href={`/crm/master/sales-targets?team_id=${team.id}`} className="erp-btn" style={{ justifyContent: 'flex-start', textDecoration: 'none' }}><Target size={14} /> Target Tim</Link>
                {canDelete && <button className="erp-btn" style={{ justifyContent: 'flex-start' }} onClick={() => setDeleteConfirm(true)}><Trash2 size={14} style={{ color: '#dc2626' }} /> Hapus Tim</button>}
              </div>
            </div>
          </div>
        </div>

        {/* EDIT DRAWER */}
        {showEdit && (
          <div className="erp-drawer-overlay" onClick={(e) => e.target === e.currentTarget && setShowEdit(false)}>
            <div className="erp-drawer" style={{ width: 560 }}>
              <div className="erp-drawer-header">
                <span className="erp-drawer-title">Edit Tim Penjualan</span>
                <button className="erp-btn-icon" onClick={() => setShowEdit(false)}>×</button>
              </div>
              <form onSubmit={handleSaveEdit}>
                <div className="erp-drawer-body">
                  <div className="erp-form-row">
                    <div className="erp-field">
                      <label className="erp-label">Nama Tim *</label>
                      <input className="erp-input" value={editForm.name} onChange={(e) => setEditForm((f) => ({ ...f, name: e.target.value }))} />
                    </div>
                    <div className="erp-field">
                      <label className="erp-label">Kode *</label>
                      <input className="erp-input" value={editForm.code} onChange={(e) => setEditForm((f) => ({ ...f, code: e.target.value }))} />
                    </div>
                  </div>
                  <div className="erp-form-row">
                    <div className="erp-field">
                      <label className="erp-label">Level</label>
                      <select className="erp-select" value={editForm.team_level} onChange={(e) => setEditForm((f) => ({ ...f, team_level: e.target.value }))}>
                        <option value="region">Region</option>
                        <option value="team">Team</option>
                        <option value="pod">Pod</option>
                      </select>
                    </div>
                    <div className="erp-field">
                      <label className="erp-label">Wilayah</label>
                      <select className="erp-select" value={editForm.territory_id} onChange={(e) => setEditForm((f) => ({ ...f, territory_id: e.target.value }))}>
                        <option value="">— Pilih Wilayah —</option>
                        {territories.map((t) => (
                          <option key={t.id} value={t.id}>{t.name}</option>
                        ))}
                      </select>
                    </div>
                  </div>
                  <div className="erp-form-row">
                    <div className="erp-field">
                      <label className="erp-label">Team Leader ID</label>
                      <input className="erp-input" value={editForm.team_leader_id} onChange={(e) => setEditForm((f) => ({ ...f, team_leader_id: e.target.value }))} placeholder="UUID employee" />
                    </div>
                    <div className="erp-field">
                      <label className="erp-label">Manager ID</label>
                      <input className="erp-input" value={editForm.manager_id} onChange={(e) => setEditForm((f) => ({ ...f, manager_id: e.target.value }))} placeholder="UUID employee" />
                    </div>
                  </div>
                </div>
                <div className="erp-drawer-footer">
                  <button type="button" className="erp-btn" onClick={() => setShowEdit(false)}>Batal</button>
                  <button type="submit" className="erp-btn erp-btn-primary" disabled={saving}>
                    {saving ? 'Menyimpan...' : 'Simpan Perubahan'}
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
              <h3 style={{ fontSize: 15, fontWeight: 700, marginBottom: 8 }}>Hapus Tim Penjualan</h3>
              <p style={{ fontSize: 13, color: '#94a3b8', marginBottom: 20 }}>
                Yakin ingin menghapus tim <strong>{team.name}</strong> ({team.code})?
              </p>
              <div style={{ display: 'flex', gap: 8, justifyContent: 'flex-end' }}>
                <button className="erp-btn" onClick={() => setDeleteConfirm(false)}>Batal</button>
                <button className="erp-btn erp-btn-primary" onClick={handleDelete} style={{ background: '#dc2626' }}>Hapus</button>
              </div>
            </div>
          </div>
        )}
</div>
    </div>
  );
}

'use client';

import React, { useState, useEffect, useCallback } from 'react';
import Link from 'next/link';
import { api } from '@/lib/api';
import { useCrmPerm } from '@/components/CrmPermissionGate';
import LoadingOverlay from '@/components/LoadingOverlay';
import {
  Shield, Search, Plus, RefreshCw, Trash2, ChevronLeft, ChevronRight,
  BarChart3, GitBranch, MapPin, UserCheck, Users,
} from 'lucide-react';
import { useToast } from '@/components/ToastProvider';

const fmt = (n: number | string) => new Intl.NumberFormat('id-ID', { minimumFractionDigits: 0 }).format(Number(n) || 0);
const fmtDate = (d?: string) => (d ? new Date(d).toLocaleDateString('id-ID', { day: 'numeric', month: 'short', year: 'numeric' }) : '-');

interface SalesTeam {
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
  member_count?: number;
  sub_team_count?: number;
  created_at?: string;
  updated_at?: string;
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

export default function SalesTeamsPage() {
  const { canCreate, canDelete, canRead, loading: permLoading } = useCrmPerm('teams');

  const [teams, setTeams] = useState<SalesTeam[]>([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState('');
  const [searchInput, setSearchInput] = useState('');
  const [levelFilter, setLevelFilter] = useState('');
  const [territoryFilter, setTerritoryFilter] = useState('');
  const [territories, setTerritories] = useState<any[]>([]);
  const [page, setPage] = useState(1);
  const [total, setTotal] = useState(0);
  const [totalPages, setTotalPages] = useState(1);
  const [deleteTarget, setDeleteTarget] = useState<SalesTeam | null>(null);

  const [showForm, setShowForm] = useState(false);
  const [form, setForm] = useState({ name: '', code: '', team_level: 'team', territory_id: '', team_leader_id: '', manager_id: '' });
  const [saving, setSaving] = useState(false);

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
      if (levelFilter) params.set('team_level', levelFilter);
      if (territoryFilter) params.set('territory_id', territoryFilter);
      const res = await api.get(`/crm/sales-teams?${params.toString()}`);
      const data = Array.isArray(res.data) ? res.data : [];
      setTeams(data);
      setTotal(res.total || data.length);
      setTotalPages(res.total_pages || 1);
    } catch (e: any) { notify(e?.message || 'Gagal memuat data tim penjualan', false); }
    finally { setLoading(false); }
  }, [page, search, levelFilter, territoryFilter, canRead]);

  useEffect(() => { fetchData(); }, [fetchData]);

  useEffect(() => {
    api.get('/crm/master/territories?limit=100')
      .then((res: any) => setTerritories(Array.isArray(res.data) ? res.data : []))
      .catch(() => { });
  }, []);

  const summary = {
    total,
    totalMembers: teams.reduce((s, t) => s + Number(t.member_count || 0), 0),
    territories: new Set(teams.map((t) => t.territory_id).filter(Boolean)).size,
    avgMembers: total > 0 ? (teams.reduce((s, t) => s + Number(t.member_count || 0), 0) / total).toFixed(1) : '0',
  };

  const handleSearch = (e: React.FormEvent) => {
    e.preventDefault();
    setPage(1);
    setSearch(searchInput);
  };

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!form.name.trim() || !form.code.trim()) { notify('Nama dan kode tim wajib diisi', false); return; }
    setSaving(true);
    try {
      await api.post('/crm/sales-teams', {
        name: form.name.trim(),
        code: form.code.trim(),
        team_level: form.team_level,
        territory_id: form.territory_id || undefined,
        team_leader_id: form.team_leader_id || undefined,
        manager_id: form.manager_id || undefined,
      });
      notify('Tim penjualan berhasil dibuat');
      setShowForm(false);
      setForm({ name: '', code: '', team_level: 'team', territory_id: '', team_leader_id: '', manager_id: '' });
      fetchData();
    } catch (e: any) { notify(e?.message || 'Gagal menyimpan tim penjualan', false); }
    finally { setSaving(false); }
  };

  const handleDelete = async () => {
    if (!deleteTarget) return;
    try {
      await api.delete(`/crm/sales-teams/${deleteTarget.id}`);
      notify('Tim penjualan berhasil dihapus');
      setDeleteTarget(null);
      fetchData();
    } catch (e: any) { notify(e?.message || 'Gagal menghapus tim penjualan', false); }
  };

  if (permLoading || (loading && teams.length === 0)) {
    return <div className="erp-page"><LoadingOverlay loading text="Memuat tim penjualan..." /></div>;
  }

  if (!canRead) {
    return (
      <div className="erp-page">
        <div className="erp-scroll" style={{ display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
          <div className="erp-card" style={{ padding: 32, textAlign: 'center' }}>Anda tidak memiliki izin melihat tim penjualan.</div>
        </div>
      </div>
    );
  }

  return (
    <div className="erp-page">
      <LoadingOverlay loading={loading} text="Memuat tim penjualan..." />
      <div className="erp-topbar">
        <div>
          <div className="erp-topbar-title">Tim Penjualan</div>
          <div className="erp-topbar-sub">Kelola struktur tim &amp; hierarki penjualan</div>
        </div>
        <div style={{ display: 'flex', gap: 8 }}>
          <Link href="/crm/master/sales-teams/reports" className="erp-btn">
            <BarChart3 size={15} /> Laporan
          </Link>
          <Link href="/crm/master/sales-teams/org-chart" className="erp-btn">
            <GitBranch size={15} /> Org Chart
          </Link>
          {canCreate && (
            <button className="erp-btn erp-btn-primary" onClick={() => setShowForm(true)}>
              <Plus size={15} /> Tim Baru
            </button>
          )}
        </div>
      </div>

      <div className="erp-scroll">
        {/* SUMMARY CARDS */}
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(200px, 1fr))', gap: 12, marginBottom: 20 }}>
          {[
            { label: 'Total Tim', value: fmt(summary.total), icon: Shield, color: '#2563eb' },
            { label: 'Total Anggota', value: fmt(summary.totalMembers), icon: Users, color: '#059669' },
            { label: 'Rata-rata/Anggota', value: `${summary.avgMembers} org`, icon: UserCheck, color: '#7c3aed' },
            { label: 'Wilayah Aktif', value: fmt(summary.territories), icon: MapPin, color: '#d97706' },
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
                placeholder="Cari nama, kode tim..."
                style={{ paddingLeft: 32 }}
                value={searchInput}
                onChange={(e) => setSearchInput(e.target.value)}
              />
            </div>
            <button type="submit" className="erp-btn">Cari</button>
          </form>
          <select
            className="erp-select"
            style={{ width: 140 }}
            value={levelFilter}
            onChange={(e) => { setLevelFilter(e.target.value); setPage(1); }}
          >
            <option value="">Semua Level</option>
            <option value="region">Region</option>
            <option value="team">Team</option>
            <option value="pod">Pod</option>
          </select>
          <select
            className="erp-select"
            style={{ width: 200 }}
            value={territoryFilter}
            onChange={(e) => { setTerritoryFilter(e.target.value); setPage(1); }}
          >
            <option value="">Semua Wilayah</option>
            {territories.map((t) => (
              <option key={t.id} value={t.id}>{t.name}</option>
            ))}
          </select>
          <button className="erp-btn-icon" onClick={fetchData} title="Refresh"><RefreshCw size={14} /></button>
        </div>

        {/* TABLE */}
        <div className="erp-card" style={{ overflow: 'hidden' }}>
          <table className="erp-table">
            <thead>
              <tr>
                <th>Nama Tim</th>
                <th>Kode</th>
                <th>Level</th>
                <th>Wilayah</th>
                <th>Leader</th>
                <th>Anggota</th>
                <th>Sub-Tim</th>
                <th>Dibuat</th>
                <th style={{ textAlign: 'right' }}>Aksi</th>
              </tr>
            </thead>
            <tbody>
              {teams.length === 0 && !loading && (
                <tr>
                  <td colSpan={9} style={{ textAlign: 'center', padding: 40, color: '#94a3b8' }}>
                    <Shield size={32} style={{ margin: '0 auto 8px', display: 'block', opacity: 0.5 }} />
                    Belum ada data tim penjualan
                  </td>
                </tr>
              )}
              {teams.map((t) => {
                const lv = TEAM_LEVEL_COLORS[t.team_level] || { bg: '#f1f5f9', color: '#475569' };
                return (
                  <tr key={t.id}>
                    <td>
                      <Link href={`/crm/master/sales-teams/${t.id}`} style={{ fontWeight: 700, color: '#2563eb', textDecoration: 'none' }}>
                        {t.name}
                      </Link>
                    </td>
                    <td style={{ fontFamily: 'monospace', fontSize: 11 }}>{t.code}</td>
                    <td>
                      <span style={{ padding: '2px 8px', borderRadius: 10, fontSize: 10, fontWeight: 700, background: lv.bg, color: lv.color }} className="dark-keep-bg">
                        {TEAM_LEVEL_LABELS[t.team_level] || t.team_level || '-'}
                      </span>
                    </td>
                    <td>{t.territory_name || '-'}</td>
                    <td>{t.team_leader_name || '-'}</td>
                    <td>{fmt(t.member_count || 0)}</td>
                    <td>{fmt(t.sub_team_count || 0)}</td>
                    <td>{fmtDate(t.created_at)}</td>
                    <td style={{ textAlign: 'right' }}>
                      {canDelete && (
                        <button className="erp-btn-icon" onClick={() => setDeleteTarget(t)} title="Hapus">
                          <Trash2 size={14} style={{ color: '#dc2626' }} />
                        </button>
                      )}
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
            Menampilkan {teams.length} dari {fmt(total)} tim penjualan
          </span>
          <div style={{ display: 'flex', gap: 6, alignItems: 'center' }}>
            <button className="erp-btn-icon" disabled={page <= 1} onClick={() => setPage((p) => p - 1)}><ChevronLeft size={14} /></button>
            <span style={{ fontSize: 12, fontWeight: 600 }}>{page} / {totalPages}</span>
            <button className="erp-btn-icon" disabled={page >= totalPages} onClick={() => setPage((p) => p + 1)}><ChevronRight size={14} /></button>
          </div>
        </div>
      </div>

      {/* CREATE DRAWER */}
      {showForm && (
        <div className="erp-drawer-overlay" onClick={(e) => e.target === e.currentTarget && setShowForm(false)}>
          <div className="erp-drawer" style={{ width: 560 }}>
            <div className="erp-drawer-header">
              <span className="erp-drawer-title">Tim Penjualan Baru</span>
              <button className="erp-btn-icon" onClick={() => setShowForm(false)}>×</button>
            </div>
            <form onSubmit={handleSave}>
              <div className="erp-drawer-body">
                <div className="erp-form-row">
                  <div className="erp-field">
                    <label className="erp-label">Nama Tim *</label>
                    <input className="erp-input" value={form.name} onChange={(e) => setForm((f) => ({ ...f, name: e.target.value }))} placeholder="cth. Tim Jakarta" />
                  </div>
                  <div className="erp-field">
                    <label className="erp-label">Kode *</label>
                    <input className="erp-input" value={form.code} onChange={(e) => setForm((f) => ({ ...f, code: e.target.value }))} placeholder="cth. TM-JKT" />
                  </div>
                </div>
                <div className="erp-form-row">
                  <div className="erp-field">
                    <label className="erp-label">Level</label>
                    <select className="erp-select" value={form.team_level} onChange={(e) => setForm((f) => ({ ...f, team_level: e.target.value }))}>
                      <option value="region">Region</option>
                      <option value="team">Team</option>
                      <option value="pod">Pod</option>
                    </select>
                  </div>
                  <div className="erp-field">
                    <label className="erp-label">Wilayah</label>
                    <select className="erp-select" value={form.territory_id} onChange={(e) => setForm((f) => ({ ...f, territory_id: e.target.value }))}>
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
                    <input className="erp-input" value={form.team_leader_id} onChange={(e) => setForm((f) => ({ ...f, team_leader_id: e.target.value }))} placeholder="UUID employee leader" />
                  </div>
                  <div className="erp-field">
                    <label className="erp-label">Manager ID</label>
                    <input className="erp-input" value={form.manager_id} onChange={(e) => setForm((f) => ({ ...f, manager_id: e.target.value }))} placeholder="UUID employee manager" />
                  </div>
                </div>
                <div className="erp-form-row">
                  <div className="erp-field" style={{ gridColumn: '1 / -1' }}>
                    <label className="erp-label">Parent Team ID (opsional)</label>
                    <input className="erp-input" placeholder="UUID tim induk, kosongkan untuk region-level" />
                  </div>
                </div>
              </div>
              <div className="erp-drawer-footer">
                <button type="button" className="erp-btn" onClick={() => setShowForm(false)}>Batal</button>
                <button type="submit" className="erp-btn erp-btn-primary" disabled={saving}>
                  {saving ? 'Menyimpan...' : 'Simpan Tim'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* DELETE CONFIRM */}
      {deleteTarget && (
        <div className="erp-overlay" onClick={(e) => e.target === e.currentTarget && setDeleteTarget(null)}>
          <div className="erp-modal" style={{ width: 380, padding: 24 }}>
            <h3 style={{ fontSize: 15, fontWeight: 700, marginBottom: 8 }}>Hapus Tim Penjualan</h3>
            <p style={{ fontSize: 13, color: '#94a3b8', marginBottom: 20 }}>
              Yakin ingin menghapus tim <strong>{deleteTarget.name}</strong> ({deleteTarget.code})? Anggota tidak akan dihapus.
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

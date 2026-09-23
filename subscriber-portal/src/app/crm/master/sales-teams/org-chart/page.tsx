'use client';

import React, { useState, useEffect, useCallback, useMemo } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { api } from '@/lib/api';
import { useCrmPerm } from '@/components/CrmPermissionGate';
import LoadingOverlay from '@/components/LoadingOverlay';
import {
  ArrowLeft, GitBranch, Users, Shield, MapPin, UserCheck, ZoomIn, ZoomOut,
  ChevronDown, ChevronRight, RefreshCw,
} from 'lucide-react';
import { useToast } from '@/components/ToastProvider';

const fmt = (n: number | string) => new Intl.NumberFormat('id-ID', { minimumFractionDigits: 0 }).format(Number(n) || 0);

interface OrgMember {
  id: string;
  employee_id: string;
  employee_name: string;
  role: string;
  can_approve_discount: boolean;
  max_discount_percent?: number | string;
  is_leader?: boolean;
}

interface OrgNode {
  id: string;
  name: string;
  code: string;
  team_level: string;
  territory_name?: string;
  leader_name?: string;
  manager_name?: string;
  member_count: number;
  children: OrgNode[];
  members: OrgMember[];
}

const TEAM_LEVEL_LABELS: Record<string, string> = {
  region: 'Region',
  team: 'Team',
  pod: 'Pod',
};
const TEAM_LEVEL_COLORS: Record<string, string> = {
  region: '#2563eb',
  team: '#059669',
  pod: '#7c3aed',
};

const ROLE_LABELS: Record<string, string> = {
  manager: 'Manager',
  team_lead: 'Team Lead',
  senior_rep: 'Senior Rep',
  rep: 'Sales Rep',
  sdr: 'SDR',
  bdr: 'BDR',
};

export default function SalesTeamOrgChartPage() {
  const router = useRouter();
  const { canRead, loading: permLoading } = useCrmPerm('teams');

  const [tree, setTree] = useState<OrgNode[]>([]);
  const [loading, setLoading] = useState(true);
  const [expanded, setExpanded] = useState<Record<string, boolean>>({});
  const [zoom, setZoom] = useState(100);
  const { showToast } = useToast();
  const notify = (msg: string, ok = true) => showToast(msg, ok ? 'success' : 'error');
const fetchData = useCallback(async () => {
    if (!canRead) return;
    setLoading(true);
    try {
      const res = await api.get('/crm/sales-teams/org-chart');
      const raw = res.data || {};
      const parsed = Array.isArray(raw) ? raw : (raw.teams || raw.data || []);
      setTree(Array.isArray(parsed) ? parsed : []);
    } catch (e: any) { notify(e?.message || 'Gagal memuat org chart', false); }
    finally { setLoading(false); }
  }, [canRead]);

  useEffect(() => { fetchData(); }, [fetchData]);

  const allTeamIds = useMemo(() => {
    const ids: string[] = [];
    const walk = (nodes: OrgNode[]) => {
      nodes.forEach((n) => { ids.push(n.id); walk(n.children || []); });
    };
    walk(tree);
    return ids;
  }, [tree]);

  const expandAll = () => {
    const next: Record<string, boolean> = {};
    allTeamIds.forEach((id) => { next[id] = true; });
    setExpanded(next);
  };

  const collapseAll = () => setExpanded({});

  const toggleNode = (id: string) => {
    setExpanded((prev) => ({ ...prev, [id]: !prev[id] }));
  };

  if (permLoading || (loading && tree.length === 0)) {
    return <div className="erp-page"><LoadingOverlay loading text="Memuat org chart..." /></div>;
  }

  if (!canRead) {
    return (
      <div className="erp-page">
        <div className="erp-scroll" style={{ display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
          <div className="erp-card" style={{ padding: 32, textAlign: 'center' }}>Anda tidak memiliki izin melihat org chart.</div>
        </div>
      </div>
    );
  }

  const renderNode = (node: OrgNode, depth = 0) => {
    const color = TEAM_LEVEL_COLORS[node.team_level] || '#64748b';
    const label = TEAM_LEVEL_LABELS[node.team_level] || node.team_level || '-';
    const isExpanded = expanded[node.id] ?? depth < 2;
    const hasChildren = (node.children || []).length > 0;

    return (
      <div key={node.id} style={{ marginLeft: depth * 24, marginBottom: 16 }}>
        <div className="erp-card" style={{ padding: 14, borderLeft: `4px solid ${color}` }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: 10, marginBottom: 8 }}>
            {hasChildren && (
              <button
                className="erp-btn-icon"
                style={{ width: 26, height: 26 }}
                onClick={() => toggleNode(node.id)}
                title={isExpanded ? 'Collapse' : 'Expand'}
              >
                {isExpanded ? <ChevronDown size={14} /> : <ChevronRight size={14} />}
              </button>
            )}
            {!hasChildren && <div style={{ width: 26 }} />}
            <div style={{ width: 36, height: 36, borderRadius: 10, display: 'flex', alignItems: 'center', justifyContent: 'center', background: `${color}1a` }}>
              <Shield size={18} style={{ color }} />
            </div>
            <div style={{ flex: 1 }}>
              <div style={{ display: 'flex', alignItems: 'center', gap: 10, flexWrap: 'wrap' }}>
                <Link href={`/crm/master/sales-teams/${node.id}`} style={{ fontWeight: 700, color: '#2563eb', textDecoration: 'none', fontSize: 14 }}>
                  {node.name}
                </Link>
                <span style={{ fontFamily: 'monospace', fontSize: 10.5, color: '#94a3b8', background: 'var(--border, #e2e8f0)', padding: '2px 6px', borderRadius: 4 }}>{node.code}</span>
                <span style={{ padding: '2px 8px', borderRadius: 10, fontSize: 10, fontWeight: 700, background: `${color}1a`, color }} className="dark-keep-bg">{label}</span>
              </div>
              <div style={{ display: 'flex', gap: 16, flexWrap: 'wrap', marginTop: 6, fontSize: 11.5, color: '#94a3b8' }}>
                {node.territory_name && <span style={{ display: 'flex', alignItems: 'center', gap: 4 }}><MapPin size={10} /> {node.territory_name}</span>}
                {node.leader_name && <span><UserCheck size={10} style={{ display: 'inline', marginRight: 4 }} /> {node.leader_name}</span>}
                <span style={{ display: 'flex', alignItems: 'center', gap: 4 }}><Users size={10} /> {fmt(node.member_count)} anggota</span>
              </div>
            </div>
          </div>

          {/* MEMBERS */}
          {node.members && node.members.length > 0 && isExpanded && (
            <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap', paddingLeft: hasChildren ? 0 : 0 }}>
              {node.members.map((m) => {
                const mColor = m.is_leader ? '#d97706' : color;
                const roleLabel = ROLE_LABELS[m.role] || m.role || '-';
                return (
                  <div key={m.id} style={{ display: 'flex', alignItems: 'center', gap: 8, padding: '6px 10px', borderRadius: 8, background: `${mColor}1a` }}>
                    <span style={{ fontSize: 10.5, fontWeight: 600, color: mColor }} className="dark-keep-bg">{m.employee_name}</span>
                    <span style={{ fontSize: 9, color: '#94a3b8' }}>— {roleLabel}</span>
                  </div>
                );
              })}
            </div>
          )}

          {/* CHILDREN */}
          {hasChildren && isExpanded && (
            <div>
              {node.children.map((child) => renderNode(child, depth + 1))}
            </div>
          )}
        </div>
      </div>
    );
  };

  return (
    <div className="erp-page">
      <LoadingOverlay loading={loading} text="Memuat org chart..." />
      <div className="erp-topbar">
        <div style={{ display: 'flex', alignItems: 'center', gap: 12 }}>
          <button className="erp-btn-icon" onClick={() => router.push('/crm/master/sales-teams')}><ArrowLeft size={15} /></button>
          <div>
            <div className="erp-topbar-title">Organisasi Tim Penjualan</div>
            <div className="erp-topbar-sub">Struktur hierarki &amp; anggota tim</div>
          </div>
        </div>
        <div style={{ display: 'flex', gap: 8, alignItems: 'center' }}>
          <button className="erp-btn-icon" onClick={() => setZoom(Math.max(70, zoom - 10))} title="Zoom Out"><ZoomOut size={14} /></button>
          <span style={{ fontSize: 12, color: '#94a3b8', minWidth: 48, textAlign: 'center' }}>{zoom}%</span>
          <button className="erp-btn-icon" onClick={() => setZoom(Math.min(130, zoom + 10))} title="Zoom In"><ZoomIn size={14} /></button>
          <button className="erp-btn" onClick={expandAll}>Expand All</button>
          <button className="erp-btn" onClick={collapseAll}>Collapse All</button>
          <button className="erp-btn" onClick={fetchData}><RefreshCw size={14} /> Refresh</button>
        </div>
      </div>

      <div className="erp-scroll">
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(200px, 1fr))', gap: 12, marginBottom: 20 }}>
          <div className="erp-card" style={{ padding: 16, display: 'flex', alignItems: 'center', gap: 14 }}>
            <div style={{ width: 42, height: 42, borderRadius: 10, display: 'flex', alignItems: 'center', justifyContent: 'center', background: '#2563eb1a' }}>
              <GitBranch size={20} style={{ color: '#2563eb' }} />
            </div>
            <div>
              <div style={{ fontSize: 11, fontWeight: 600, color: '#94a3b8', textTransform: 'uppercase', letterSpacing: '0.5px' }}>Total Tim</div>
              <div style={{ fontSize: 20, fontWeight: 700, color: 'var(--text-main)' }}>{fmt(allTeamIds.length)}</div>
            </div>
          </div>
          <div className="erp-card" style={{ padding: 16, display: 'flex', alignItems: 'center', gap: 14 }}>
            <div style={{ width: 42, height: 42, borderRadius: 10, display: 'flex', alignItems: 'center', justifyContent: 'center', background: '#0596691a' }}>
              <Users size={20} style={{ color: '#059669' }} />
            </div>
            <div>
              <div style={{ fontSize: 11, fontWeight: 600, color: '#94a3b8', textTransform: 'uppercase', letterSpacing: '0.5px' }}>Total Anggota</div>
              <div style={{ fontSize: 20, fontWeight: 700, color: 'var(--text-main)' }}>
                {fmt(tree.reduce((s, n) => s + n.member_count, 0))}
              </div>
            </div>
          </div>
          <div className="erp-card" style={{ padding: 16, display: 'flex', alignItems: 'center', gap: 14 }}>
            <div style={{ width: 42, height: 42, borderRadius: 10, display: 'flex', alignItems: 'center', justifyContent: 'center', background: '#7c3aed1a' }}>
              <Shield size={20} style={{ color: '#7c3aed' }} />
            </div>
            <div>
              <div style={{ fontSize: 11, fontWeight: 600, color: '#94a3b8', textTransform: 'uppercase', letterSpacing: '0.5px' }}>Level Struktur</div>
              <div style={{ fontSize: 20, fontWeight: 700, color: 'var(--text-main)' }}>{tree.length} Root</div>
            </div>
          </div>
        </div>

        <div className="erp-card" style={{ padding: 20 }}>
          <div style={{ transform: `scale(${zoom / 100})`, transformOrigin: 'top left' }}>
            {tree.length === 0 ? (
              <div style={{ textAlign: 'center', padding: 40, color: '#94a3b8' }}>
                <GitBranch size={32} style={{ margin: '0 auto 8px', display: 'block', opacity: 0.5 }} />
                Belum ada struktur organisasi tim penjualan
              </div>
            ) : (
              tree.map((root) => renderNode(root, 0))
            )}
          </div>
        </div>
      </div>
</div>
  );
}

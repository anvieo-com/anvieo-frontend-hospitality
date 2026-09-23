'use client';

import React, { useState, useEffect, useCallback, useMemo, useRef } from 'react';
import { useRouter } from 'next/navigation';
import { api } from '@/lib/api';
import LoadingOverlay from '@/components/LoadingOverlay';
import { useCrmPerm } from '@/components/CrmPermissionGate';
import {
  ArrowLeft, LayoutList, RefreshCw, X, Target, Percent, Gauge, GripHorizontal,
} from 'lucide-react';
import { useToast } from '@/components/ToastProvider';

interface Deal {
  id: string;
  name: string;
  company_id: string | null;
  company_name?: string | null;
  contact_name?: string | null;
  stage_id: string | null;
  stage_name?: string | null;
  stage_color?: string | null;
  expected_revenue: number | string | null;
  probability: number | null;
  owner_id: string | null;
  owner_name?: string | null;
  owner_foto?: string | null;
  deal_type: string | null;
  created_at: string;
  last_activity_at?: string | null;
}

interface Stage {
  id: string;
  name: string;
  sequence: number;
  color: string | null;
  probability: number;
  is_won: boolean;
  is_lost: boolean;
}

const fmt = (n: number | string | null | undefined) => new Intl.NumberFormat('id-ID', { minimumFractionDigits: 0 }).format(Number(n) || 0);
const fmtRp = (n: number | string | null | undefined) => `Rp ${fmt(n)}`;
const fmtCompact = (n: number | string | null | undefined) => {
  const v = Number(n) || 0;
  if (Math.abs(v) >= 1_000_000_000) return `Rp ${(v / 1_000_000_000).toLocaleString('id-ID', { maximumFractionDigits: 1 })} M`;
  if (Math.abs(v) >= 1_000_000) return `Rp ${(v / 1_000_000).toLocaleString('id-ID', { maximumFractionDigits: 1 })} jt`;
  return fmtRp(v);
};

const ageDays = (d?: string | null) => (d ? Math.floor((Date.now() - new Date(d).getTime()) / 86400000) : 0);

const DEAL_TYPES = [
  { value: 'product', label: 'Produk' },
  { value: 'service', label: 'Layanan' },
  { value: 'hybrid', label: 'Hybrid' },
  { value: 'subscription', label: 'Langganan' },
];

function OwnerAvatar({ name, foto }: { name?: string | null; foto?: string | null }) {
  const initials = (name || '?')
    .split(' ')
    .map(w => w[0])
    .slice(0, 2)
    .join('')
    .toUpperCase();
  if (foto) {
    return <img src={foto} alt={name || ''} title={name || ''} style={{ width: 24, height: 24, borderRadius: 12, objectFit: 'cover' }} />;
  }
  const hue = ((name || '').charCodeAt(0) || 0) * 37 % 360;
  return (
    <div title={name || '-'} className="dark-keep-bg" style={{
      width: 24, height: 24, borderRadius: 12, background: `hsl(${hue}, 55%, 45%)`, color: '#fff',
      fontSize: 9.5, fontWeight: 800, display: 'flex', alignItems: 'center', justifyContent: 'center',
    }}>
      {initials}
    </div>
  );
}

export default function PipelineBoardPage() {
  const router = useRouter();
  const { can } = useCrmPerm('opportunities');
  const canUpdate = can('update');

  const [stages, setStages] = useState<Stage[]>([]);
  const [deals, setDeals] = useState<Deal[]>([]);
  const [owners, setOwners] = useState<any[]>([]);
  const [territories, setTerritories] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const { showToast } = useToast();
  const notify = (msg: string, ok = true) => showToast(msg, ok ? 'success' : 'error');
// filters
  const [fOwner, setFOwner] = useState('');
  const [fTerritory, setFTerritory] = useState('');
  const [fType, setFType] = useState('');
  const [fMinValue, setFMinValue] = useState('');

  // drag & drop
  const [draggingId, setDraggingId] = useState<string | null>(null);
  const [dragOverStage, setDragOverStage] = useState<string | null>(null);
  const dragNode = useRef<HTMLElement | null>(null);

  // detail drawer
  const [drawerDeal, setDrawerDeal] = useState<Deal | null>(null);
  const [drawerDetail, setDrawerDetail] = useState<any>(null);
  const [drawerLoading, setDrawerLoading] = useState(false);

  // responsive: stack columns vertically on narrow screens
  const [isMobile, setIsMobile] = useState(false);
  useEffect(() => {
    const mq = window.matchMedia('(max-width: 768px)');
    const on = () => setIsMobile(mq.matches);
    on();
    mq.addEventListener('change', on);
    return () => mq.removeEventListener('change', on);
  }, []);

  const fetchData = useCallback(async () => {
    setLoading(true);
    try {
      const p = new URLSearchParams();
      p.set('limit', '500');
      p.set('open_only', 'true');
      if (fOwner) p.set('owner_id', fOwner);
      if (fTerritory) p.set('territory_id', fTerritory);
      if (fType) p.set('deal_type', fType);
      if (fMinValue) p.set('min_value', fMinValue);
      const [stRes, dlRes] = await Promise.all([
        api.get('/crm/opportunities/stages').catch(() => ({ data: [] })),
        api.get(`/crm/opportunities?${p}`),
      ]);
      setStages(stRes.data || []);
      setDeals(dlRes.data || []);
    } catch (e: any) { notify(e?.message || 'Gagal memuat pipeline', false); }
    finally { setLoading(false); }
  }, [fOwner, fTerritory, fType, fMinValue]);

  useEffect(() => { fetchData(); }, [fetchData]);

  useEffect(() => {
    api.get('/crm/masters/sales-reps').then(r => setOwners(r.data || [])).catch(() => setOwners([]));
    api.get('/crm/masters/territories').then(r => setTerritories(r.data || [])).catch(() => setTerritories([]));
  }, []);

  const dealsByStage = useMemo(() => {
    const map: Record<string, Deal[]> = {};
    stages.forEach(s => { map[s.id] = []; });
    deals.forEach(d => {
      const key = d.stage_id || '__none__';
      if (!map[key]) map[key] = [];
      map[key].push(d);
    });
    return map;
  }, [stages, deals]);

  const summary = useMemo(() => {
    const totalPipeline = deals.reduce((a, d) => a + (Number(d.expected_revenue) || 0), 0);
    const weighted = deals.reduce((a, d) => a + (Number(d.expected_revenue) || 0) * (Number(d.probability) || 0) / 100, 0);
    const stageCount = Math.max(1, stages.length);
    // coverage ratio: pipeline per active stage vs weighted — indicative pipeline health (target 3x weighted)
    const coverage = weighted > 0 ? totalPipeline / weighted : 0;
    return { totalPipeline, weighted, coverage };
  }, [deals, stages]);

  const openDrawer = async (d: Deal) => {
    setDrawerDeal(d);
    setDrawerDetail(null);
    setDrawerLoading(true);
    try {
      const res = await api.get(`/crm/opportunities/${d.id}`);
      setDrawerDetail(res.data || res);
    } catch { setDrawerDetail(null); }
    finally { setDrawerLoading(false); }
  };

  const moveDeal = async (dealId: string, toStageId: string) => {
    const deal = deals.find(d => d.id === dealId);
    if (!deal || deal.stage_id === toStageId) return;
    const toStage = stages.find(s => s.id === toStageId);
    // optimistic update
    setDeals(prev => prev.map(d => (d.id === dealId ? { ...d, stage_id: toStageId, stage_name: toStage?.name, stage_color: toStage?.color, probability: toStage?.probability ?? d.probability } : d)));
    try {
      await api.put(`/crm/opportunities/${dealId}`, { stage_id: toStageId });
      notify(`"${deal.name}" dipindah ke ${toStage?.name}`);
    } catch (e: any) {
      notify(e?.message || 'Gagal memindah deal', false);
      setDeals(prev => prev.map(d => (d.id === dealId ? { ...deal } : d))); // rollback
    }
  };

  const onDragStart = (e: React.DragEvent, deal: Deal) => {
    if (!canUpdate) { e.preventDefault(); return; }
    setDraggingId(deal.id);
    dragNode.current = e.currentTarget as HTMLElement;
    e.dataTransfer.effectAllowed = 'move';
    e.dataTransfer.setData('text/plain', deal.id);
    (e.currentTarget as HTMLElement).style.opacity = '0.45';
  };

  const onDragEnd = (e: React.DragEvent) => {
    (e.currentTarget as HTMLElement).style.opacity = '';
    setDraggingId(null);
    setDragOverStage(null);
    dragNode.current = null;
  };

  const onDragOver = (e: React.DragEvent, stageId: string) => {
    e.preventDefault();
    e.dataTransfer.dropEffect = 'move';
    if (dragOverStage !== stageId) setDragOverStage(stageId);
  };

  const onDrop = (e: React.DragEvent, stageId: string) => {
    e.preventDefault();
    const id = e.dataTransfer.getData('text/plain') || draggingId;
    if (id) moveDeal(id, stageId);
    setDragOverStage(null);
    setDraggingId(null);
  };

  const resetFilters = () => { setFOwner(''); setFTerritory(''); setFType(''); setFMinValue(''); };
  const hasFilters = fOwner || fTerritory || fType || fMinValue;

  const boardStyle: React.CSSProperties = isMobile
    ? { display: 'flex', flexDirection: 'column', gap: 16 }
    : { display: 'flex', gap: 14, overflowX: 'auto', paddingBottom: 8, alignItems: 'flex-start' };

  return (
    <div className="erp-page">
      <div className="erp-topbar">
        <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
          <button className="erp-btn erp-btn-icon" onClick={() => router.push('/crm/opportunities')}><ArrowLeft size={14} /></button>
          <div>
            <div className="erp-topbar-title">Pipeline Kanban</div>
            <div className="erp-topbar-sub">Seret kartu untuk memindah tahap</div>
          </div>
        </div>
        <div style={{ display: 'flex', gap: 8 }}>
          <button className="erp-btn erp-btn-icon" onClick={fetchData}><RefreshCw size={14} /></button>
          <button className="erp-btn" onClick={() => router.push('/crm/opportunities')}>
            <LayoutList size={14} /> Tampilan Tabel
          </button>
        </div>
      </div>

      <div className="erp-scroll">
        <LoadingOverlay loading={loading} />

        {/* Summary bar */}
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(200px, 1fr))', gap: 16, marginBottom: 16 }}>
          {[
            { label: 'Total Pipeline', value: fmtCompact(summary.totalPipeline), icon: Target, bg: '#dbeafe', color: '#1d4ed8' },
            { label: 'Nilai Terbobot', value: fmtCompact(summary.weighted), icon: Percent, bg: '#d1fae5', color: '#059669' },
            { label: 'Coverage Ratio', value: `${summary.coverage.toFixed(1)}x`, icon: Gauge, bg: '#ede9fe', color: '#7c3aed' },
          ].map(c => (
            <div key={c.label} className="erp-card" style={{ padding: 14, display: 'flex', alignItems: 'center', gap: 12 }}>
              <div style={{ width: 38, height: 38, borderRadius: 10, background: c.bg, color: c.color, display: 'flex', alignItems: 'center', justifyContent: 'center' }} className="dark-keep-bg">
                <c.icon size={18} />
              </div>
              <div>
                <div style={{ fontSize: 11, fontWeight: 600, color: '#64748b' }}>{c.label}</div>
                <div style={{ fontSize: 17, fontWeight: 800 }}>{c.value}</div>
              </div>
            </div>
          ))}
        </div>

        {/* Filter bar */}
        <div className="erp-card" style={{ padding: 12, marginBottom: 16, display: 'flex', flexWrap: 'wrap', gap: 10, alignItems: 'flex-end' }}>
          <div className="erp-field" style={{ minWidth: 150 }}>
            <label className="erp-label">Owner</label>
            <select className="erp-select" value={fOwner} onChange={e => setFOwner(e.target.value)}>
              <option value="">Semua</option>
              {owners.map(o => <option key={o.id} value={o.id}>{o.name || o.full_name}</option>)}
            </select>
          </div>
          <div className="erp-field" style={{ minWidth: 140 }}>
            <label className="erp-label">Territori</label>
            <select className="erp-select" value={fTerritory} onChange={e => setFTerritory(e.target.value)}>
              <option value="">Semua</option>
              {territories.map(t => <option key={t.id} value={t.id}>{t.name}</option>)}
            </select>
          </div>
          <div className="erp-field" style={{ minWidth: 130 }}>
            <label className="erp-label">Tipe Deal</label>
            <select className="erp-select" value={fType} onChange={e => setFType(e.target.value)}>
              <option value="">Semua</option>
              {DEAL_TYPES.map(t => <option key={t.value} value={t.value}>{t.label}</option>)}
            </select>
          </div>
          <div className="erp-field" style={{ width: 150 }}>
            <label className="erp-label">Nilai Minimum</label>
            <input className="erp-input" type="number" placeholder="Rp" value={fMinValue} onChange={e => setFMinValue(e.target.value)} />
          </div>
          {hasFilters && <button className="erp-btn" onClick={resetFilters}><RefreshCw size={13} /> Reset</button>}
        </div>

        {/* Board */}
        <div style={boardStyle}>
          {stages.length === 0 && !loading && (
            <div className="erp-card" style={{ padding: 32, width: '100%', textAlign: 'center', color: '#94a3b8' }}>
              Belum ada tahap pipeline. Buat tahap di pengaturan CRM.
            </div>
          )}
          {stages.map(stage => {
            const colDeals = dealsByStage[stage.id] || [];
            const colValue = colDeals.reduce((a, d) => a + (Number(d.expected_revenue) || 0), 0);
            const color = stage.color || '#64748b';
            const isDragOver = dragOverStage === stage.id && draggingId;
            return (
              <div
                key={stage.id}
                onDragOver={e => onDragOver(e, stage.id)}
                onDragLeave={() => setDragOverStage(prev => (prev === stage.id ? null : prev))}
                onDrop={e => onDrop(e, stage.id)}
                style={{
                  minWidth: isMobile ? undefined : 270,
                  width: isMobile ? '100%' : 270,
                  flexShrink: 0,
                  background: 'var(--erp-surface, #fff)',
                  border: `2px solid ${isDragOver ? color : 'var(--erp-border, #e2e8f0)'}`,
                  borderRadius: 12,
                  display: 'flex',
                  flexDirection: 'column',
                  maxHeight: isMobile ? undefined : 'calc(100vh - 320px)',
                  transition: 'border-color 0.2s ease, box-shadow 0.2s ease',
                  boxShadow: isDragOver ? `0 0 0 4px ${color}22` : 'none',
                }}
              >
                {/* Column header */}
                <div style={{ padding: '12px 14px', borderBottom: '1px solid var(--erp-border, #e2e8f0)' }}>
                  <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                    <span className="dark-keep-bg" style={{ width: 10, height: 10, borderRadius: 5, background: color }} />
                    <span style={{ fontSize: 12.5, fontWeight: 800 }}>{stage.name}</span>
                    <span style={{ marginLeft: 'auto', fontSize: 11, fontWeight: 700, color: '#64748b', background: 'var(--erp-border, #f1f5f9)', borderRadius: 8, padding: '1px 8px' }}>
                      {colDeals.length}
                    </span>
                  </div>
                  <div style={{ fontSize: 12, fontWeight: 700, color, marginTop: 4 }}>{fmtCompact(colValue)}</div>
                </div>

                {/* Cards */}
                <div style={{ padding: 10, display: 'flex', flexDirection: 'column', gap: 8, overflowY: 'auto', minHeight: 80, flex: 1 }}>
                  {colDeals.length === 0 && (
                    <div style={{ textAlign: 'center', fontSize: 11, color: '#94a3b8', padding: 16, border: '1px dashed var(--erp-border, #e2e8f0)', borderRadius: 8 }}>
                      Kosong
                    </div>
                  )}
                  {colDeals.map(d => {
                    const age = ageDays(d.created_at);
                    const prob = Number(d.probability) || 0;
                    return (
                      <div
                        key={d.id}
                        draggable={canUpdate}
                        onDragStart={e => onDragStart(e, d)}
                        onDragEnd={onDragEnd}
                        onClick={() => openDrawer(d)}
                        style={{
                          background: 'var(--erp-surface, #fff)',
                          border: '1px solid var(--erp-border, #e2e8f0)',
                          borderLeft: `3px solid ${color}`,
                          borderRadius: 10,
                          padding: 10,
                          cursor: canUpdate ? 'grab' : 'pointer',
                          transition: 'transform 0.15s ease, box-shadow 0.15s ease, opacity 0.15s ease',
                        }}
                        onMouseEnter={e => { (e.currentTarget as HTMLElement).style.transform = 'translateY(-2px)'; (e.currentTarget as HTMLElement).style.boxShadow = '0 4px 12px rgba(0,0,0,0.08)'; }}
                        onMouseLeave={e => { (e.currentTarget as HTMLElement).style.transform = ''; (e.currentTarget as HTMLElement).style.boxShadow = ''; }}
                      >
                        <div style={{ display: 'flex', alignItems: 'center', gap: 6, marginBottom: 4 }}>
                          {canUpdate && <GripHorizontal size={11} style={{ color: '#cbd5e1', flexShrink: 0 }} />}
                          <span style={{ fontSize: 12.5, fontWeight: 700, lineHeight: 1.3, flex: 1 }}>{d.name}</span>
                        </div>
                        <div style={{ fontSize: 11, color: '#64748b', marginBottom: 6, overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
                          {d.company_name || d.contact_name || '-'}
                        </div>
                        <div style={{ fontSize: 13, fontWeight: 800, marginBottom: 8, fontVariantNumeric: 'tabular-nums' }}>
                          {fmtRp(d.expected_revenue)}
                        </div>
                        <div style={{ display: 'flex', alignItems: 'center', gap: 6, flexWrap: 'wrap' }}>
                          <OwnerAvatar name={d.owner_name} foto={d.owner_foto} />
                          <span style={{
                            fontSize: 10, fontWeight: 800, padding: '1px 7px', borderRadius: 8,
                            background: age > 30 ? '#fee2e2' : '#f1f5f9',
                            color: age > 30 ? '#dc2626' : '#64748b',
                          }} data-keep-color>
                            {age} hr
                          </span>
                          <span style={{
                            fontSize: 10, fontWeight: 800, padding: '1px 7px', borderRadius: 8,
                            background: prob >= 70 ? '#d1fae5' : prob >= 40 ? '#fef3c7' : '#fee2e2',
                            color: prob >= 70 ? '#059669' : prob >= 40 ? '#b45309' : '#dc2626',
                          }} data-keep-color>
                            {prob}%
                          </span>
                        </div>
                      </div>
                    );
                  })}
                </div>
              </div>
            );
          })}
        </div>
      </div>

      {/* Detail drawer */}
      {drawerDeal && (
        <div className="erp-drawer-overlay" onClick={e => e.target === e.currentTarget && setDrawerDeal(null)}>
          <div className="erp-drawer-half" style={{ minWidth: 380 }}>
            <div className="erp-drawer-header">
              <span className="erp-drawer-title">{drawerDeal.name}</span>
              <button className="erp-btn-icon" onClick={() => setDrawerDeal(null)}>×</button>
            </div>
            <div className="erp-drawer-body">
              {drawerLoading ? (
                <LoadingOverlay loading />
              ) : (
                <>
                  {drawerDeal.stage_name && (
                    <div style={{ marginBottom: 14 }}>
                      <span style={{
                        padding: '3px 10px', borderRadius: 10, fontSize: 11, fontWeight: 800,
                        background: (drawerDeal.stage_color || '#64748b') + '22', color: drawerDeal.stage_color || '#64748b',
                      }} className="dark-keep-bg">
                        {drawerDeal.stage_name}
                      </span>
                    </div>
                  )}
                  <div className="erp-form-row" style={{ gridTemplateColumns: '1fr' }}>
                    {[
                      ['Nilai', fmtRp(drawerDeal.expected_revenue)],
                      ['Probabilitas', `${Number(drawerDeal.probability) || 0}%`],
                      ['Perusahaan', drawerDetail?.company?.name || drawerDeal.company_name || '-'],
                      ['Kontak', drawerDetail?.contact ? `${drawerDetail.contact.first_name || ''} ${drawerDetail.contact.last_name || ''}`.trim() || '-' : drawerDeal.contact_name || '-'],
                      ['Owner', drawerDeal.owner_name || '-'],
                      ['Tipe Deal', DEAL_TYPES.find(t => t.value === drawerDeal.deal_type)?.label || drawerDeal.deal_type || '-'],
                      ['Dibuat', new Date(drawerDeal.created_at).toLocaleDateString('id-ID', { day: 'numeric', month: 'long', year: 'numeric' })],
                      ['Umur', `${ageDays(drawerDeal.created_at)} hari`],
                      ['Aktivitas Terakhir', drawerDeal.last_activity_at ? new Date(drawerDeal.last_activity_at).toLocaleDateString('id-ID') : '-'],
                    ].map(([label, value]) => (
                      <div key={label} className="erp-field">
                        <label className="erp-label">{label}</label>
                        <div style={{ fontSize: 13, fontWeight: 600 }}>{value}</div>
                      </div>
                    ))}
                  </div>
                  <button className="erp-btn erp-btn-primary" style={{ width: '100%', justifyContent: 'center', marginTop: 8 }}
                    onClick={() => router.push(`/crm/opportunities/${drawerDeal.id}`)}>
                    Buka Detail Lengkap
                  </button>
                </>
              )}
            </div>
          </div>
        </div>
      )}
</div>
  );
}

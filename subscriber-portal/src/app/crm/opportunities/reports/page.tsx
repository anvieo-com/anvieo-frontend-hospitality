'use client';

import React, { useState, useEffect, useCallback, useMemo } from 'react';
import { useRouter } from 'next/navigation';
import { api } from '@/lib/api';
import LoadingOverlay from '@/components/LoadingOverlay';
import { useCrmPerm } from '@/components/CrmPermissionGate';
import { ArrowLeft, RefreshCw, Download, Layers, Users, MapPin, Clock } from 'lucide-react';
import { useToast } from '@/components/ToastProvider';

interface StageBucket { month: string; stages: { stage_name: string; stage_color?: string | null; value: number }[] }
interface OwnerRow { owner_name: string; value: number; count: number }
interface TerritoryRow { territory_name: string; value: number; count: number }
interface AgingRow { bucket: string; label: string; count: number; value: number }
interface StaleDeal { id: string; name: string; company_name?: string | null; stage_name?: string | null; stage_color?: string | null; expected_revenue: number | string | null; age_days: number | null; owner_name?: string | null }

const fmt = (n: number | string | null | undefined) => new Intl.NumberFormat('id-ID', { minimumFractionDigits: 0 }).format(Number(n) || 0);
const fmtRp = (n: number | string | null | undefined) => `Rp ${fmt(n)}`;
const fmtCompact = (n: number | string | null | undefined) => {
  const v = Number(n) || 0;
  if (Math.abs(v) >= 1_000_000_000) return `${(v / 1_000_000_000).toLocaleString('id-ID', { maximumFractionDigits: 1 })} M`;
  if (Math.abs(v) >= 1_000_000) return `${(v / 1_000_000).toLocaleString('id-ID', { maximumFractionDigits: 1 })} jt`;
  return fmt(v);
};
const fmtDate = (s?: string | null) =>
  s ? new Date(s).toLocaleDateString('id-ID', { day: 'numeric', month: 'short', year: 'numeric' }) : '-';

const MONTH_LABELS = ['Jan', 'Feb', 'Mar', 'Apr', 'Mei', 'Jun', 'Jul', 'Agu', 'Sep', 'Okt', 'Nov', 'Des'];

const COLORS = ['#2563eb', '#059669', '#d97706', '#7c3aed', '#dc2626', '#0891b2', '#65a30d', '#db2777', '#ca8a04', '#be185d'];

function StackedBarChart({ data }: { data: StageBucket[] }) {
  if (data.length === 0) return <div style={{ textAlign: 'center', color: '#94a3b8', padding: 32 }}>Tidak ada data</div>;
  const maxTotal = Math.max(1, ...data.map(d => d.stages.reduce((a, s) => a + (s.value || 0), 0)));
  const W = Math.max(600, data.length * 78);
  const H = 220, P = 28;
  const bw = Math.max(36, (W - P * 2) / data.length);
  return (
    <>
      <svg viewBox={`0 0 ${W} ${H}`} style={{ width: '100%', height: 'auto' }} data-keep-color>
        {[0, 0.5, 1].map(f => <line key={f} x1={P} x2={W - P / 2} y1={H - P - f * (H - P * 2)} y2={H - P - f * (H - P * 2)} stroke="#e2e8f0" strokeWidth="1" />)}
        {data.map((d, i) => {
          const cx = P + i * bw + bw / 2;
          let y = H - P;
          const monthTotal = d.stages.reduce((a, s) => a + (s.value || 0), 0);
          return (
            <g key={d.month}>
              {d.stages.map((s, bi) => {
                const h = ((s.value || 0) / maxTotal) * (H - P * 2);
                const ry = y - h;
                const color = s.stage_color || COLORS[bi % COLORS.length];
                if (h <= 0) { y = ry; return null; }
                return (
                  <rect key={bi} x={cx - bw / 2 + 4} y={ry} width={bw - 8} height={h} rx="3" fill={color}>
                    <title>{`${d.month} — ${s.stage_name}: ${fmt(s.value)}`}</title>
                  </rect>
                );
              })}
              <text x={cx} y={H - 10} textAnchor="middle" fontSize="9" fill="#94a3b8">
                {MONTH_LABELS[Number(d.month.slice(5, 7)) - 1] || d.month}
              </text>
              <text x={cx} y={y - 5} textAnchor="middle" fontSize="9" fill="#64748b" fontWeight={700}>
                {monthTotal >= 1_000_000 ? `${(monthTotal / 1_000_000).toFixed(1)} jt` : fmt(monthTotal)}
              </text>
            </g>
          );
        })}
      </svg>
      <div style={{ display: 'flex', gap: 8, justifyContent: 'center', flexWrap: 'wrap', marginTop: 8 }}>
        {data.slice(0, 12).flatMap(d => d.stages.map(s => ({ name: s.stage_name, color: s.stage_color }))).reduce((acc: any[], cur) => {
          if (!acc.find(x => x.name === cur.name)) acc.push(cur);
          return acc;
        }, []).slice(0, 10).map(s => (
          <span key={s.name} style={{ display: 'inline-flex', alignItems: 'center', gap: 5, fontSize: 10.5, fontWeight: 700 }}>
            <span className="dark-keep-bg" style={{ width: 10, height: 10, borderRadius: 3, background: s.color || '#94a3b8' }} />{s.name}
          </span>
        ))}
      </div>
    </>
  );
}

function BarChartSimple({ data, color = '#2563eb' }: { data: { label: string; value: number }[]; color?: string }) {
  if (data.length === 0) return <div style={{ textAlign: 'center', color: '#94a3b8', padding: 24 }}>Tidak ada data</div>;
  const max = Math.max(1, ...data.map(d => d.value));
  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
      {data.map((d, i) => (
        <div key={d.label} style={{ display: 'grid', gridTemplateColumns: '120px 1fr 80px', alignItems: 'center', gap: 10 }}>
          <span style={{ fontSize: 12, fontWeight: 600, overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }} title={d.label}>{d.label}</span>
          <div style={{ height: 18, background: 'var(--erp-border, #e2e8f0)', borderRadius: 9, overflow: 'hidden' }}>
            <div className="dark-keep-bg" style={{ height: '100%', width: `${(d.value / max) * 100}%`, background: color || COLORS[i % COLORS.length], borderRadius: 9 }} />
          </div>
          <span style={{ fontSize: 12, fontWeight: 700, textAlign: 'right' }}>{fmtCompact(d.value)}</span>
        </div>
      ))}
    </div>
  );
}

export default function OpportunityReportsPage() {
  const router = useRouter();
  const { can } = useCrmPerm('opportunities');
  const canExport = can('export');

  const [period, setPeriod] = useState('90d');
  const [loading, setLoading] = useState(true);
  const { showToast } = useToast();
  const notify = (msg: string, ok = true) => showToast(msg, ok ? 'success' : 'error');
const [monthlyStage, setMonthlyStage] = useState<StageBucket[]>([]);
  const [byOwner, setByOwner] = useState<OwnerRow[]>([]);
  const [byTerritory, setByTerritory] = useState<TerritoryRow[]>([]);
  const [aging, setAging] = useState<AgingRow[]>([]);
  const [staleDeals, setStaleDeals] = useState<StaleDeal[]>([]);

  const fetchData = useCallback(async () => {
    setLoading(true);
    try {
      const res = await api.get(`/crm/opportunities/reports?period=${period}`);
      const d = res.data || {};
      setMonthlyStage(d.monthly_stage || []);
      setByOwner(d.by_owner || []);
      setByTerritory(d.by_territory || []);
      setAging(d.aging || []);
      setStaleDeals(d.stale_deals || []);
    } catch (e: any) { notify(e?.message || 'Gagal memuat laporan pipeline', false); }
    finally { setLoading(false); }
  }, [period]);

  useEffect(() => { fetchData(); }, [fetchData]);

  const handleExport = () => {
    const lines: string[] = [];
    lines.push('PIPELINE PER STAGE PER BULAN');
    monthlyStage.forEach(m => {
      lines.push(`\n${m.month}`);
      m.stages.forEach(s => lines.push(`${s.stage_name},${fmt(s.value)}`));
    });
    lines.push('\nPIPELINE PER OWNER');
    lines.push('Owner,Nilai,Count');
    byOwner.forEach(r => lines.push(`${r.owner_name || '-'},${fmt(r.value)},${r.count}`));
    lines.push('\nPIPELINE PER TERRITORY');
    lines.push('Territory,Nilai,Count');
    byTerritory.forEach(r => lines.push(`${r.territory_name || '-'},${fmt(r.value)},${r.count}`));
    lines.push('\nAGING');
    lines.push('Bucket,Label,Count,Nilai');
    aging.forEach(a => lines.push(`${a.bucket},${a.label},${a.count},${fmt(a.value)}`));
    lines.push('\nSTALE DEALS');
    lines.push('Deal,Perusahaan,Tahap,Nilai,Umur,Owner');
    staleDeals.forEach(s => lines.push(`${s.name},${s.company_name || ''},${s.stage_name || ''},${fmt(s.expected_revenue)},${s.age_days ?? ''},${s.owner_name || ''}`));
    const blob = new Blob(['\ufeff' + lines.join('\n')], { type: 'text/csv;charset=utf-8' });
    const a = document.createElement('a');
    a.href = URL.createObjectURL(blob);
    a.download = `Pipeline_Reports_${period}.csv`;
    a.click();
    URL.revokeObjectURL(a.href);
  };

  return (
    <div className="erp-page">
      <div className="erp-topbar">
        <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
          <button className="erp-btn erp-btn-icon" onClick={() => router.push('/crm/opportunities')}><ArrowLeft size={14} /></button>
          <div>
            <div className="erp-topbar-title">Laporan Pipeline</div>
            <div className="erp-topbar-sub">Distribusi nilai deal per tahap, owner, dan territory</div>
          </div>
        </div>
        <div style={{ display: 'flex', gap: 8 }}>
          <select className="erp-select" style={{ width: 140 }} value={period} onChange={e => setPeriod(e.target.value)}>
            {['30d', '90d', '6m', '12m', 'ytd', 'all'].map(p => <option key={p} value={p}>{p}</option>)}
          </select>
          <button className="erp-btn erp-btn-icon" onClick={fetchData}><RefreshCw size={14} /></button>
          {canExport && <button className="erp-btn" onClick={handleExport}><Download size={14} /> Export</button>}
        </div>
      </div>

      <div className="erp-scroll">
        <LoadingOverlay loading={loading} />

        {/* Pipeline by stage stacked bar */}
        <div className="erp-card" style={{ padding: 20, marginBottom: 16 }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: 8, marginBottom: 14 }}>
            <Layers size={15} />
            <span style={{ fontSize: 13, fontWeight: 800 }}>Pipeline per Tahap (Stacked Bar per Bulan)</span>
          </div>
          <div style={{ overflowX: 'auto' }}>
            <StackedBarChart data={monthlyStage} />
          </div>
        </div>

        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(300px, 1fr))', gap: 16, marginBottom: 16 }}>
          {/* By owner */}
          <div className="erp-card" style={{ padding: 20 }}>
            <div style={{ display: 'flex', alignItems: 'center', gap: 8, marginBottom: 14 }}>
              <Users size={15} />
              <span style={{ fontSize: 13, fontWeight: 800 }}>Pipeline per Owner</span>
            </div>
            {byOwner.length === 0 ? (
              <div style={{ textAlign: 'center', color: '#94a3b8', padding: 24 }}>Tidak ada data</div>
            ) : (
              <BarChartSimple data={byOwner.map(r => ({ label: r.owner_name || '-', value: r.value }))} color="#2563eb" />
            )}
          </div>

          {/* By territory */}
          <div className="erp-card" style={{ padding: 20 }}>
            <div style={{ display: 'flex', alignItems: 'center', gap: 8, marginBottom: 14 }}>
              <MapPin size={15} />
              <span style={{ fontSize: 13, fontWeight: 800 }}>Pipeline per Territori</span>
            </div>
            {byTerritory.length === 0 ? (
              <div style={{ textAlign: 'center', color: '#94a3b8', padding: 24 }}>Tidak ada data</div>
            ) : (
              <BarChartSimple data={byTerritory.map(r => ({ label: r.territory_name || '-', value: r.value }))} color="#7c3aed" />
            )}
          </div>
        </div>

        {/* Aging table */}
        <div className="erp-card" style={{ marginBottom: 16, overflow: 'hidden' }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: 8, padding: '14px 20px 0' }}>
            <Clock size={15} />
            <span style={{ fontSize: 13, fontWeight: 800 }}>Pipeline Aging</span>
          </div>
          <div style={{ overflowX: 'auto', marginTop: 10 }}>
            <table className="erp-table">
              <thead>
                <tr>
                  <th>Bucket</th>
                  <th style={{ textAlign: 'right' }}>Jumlah Deal</th>
                  <th style={{ textAlign: 'right' }}>Nilai Total</th>
                  <th style={{ textAlign: 'right' }}>% dari Total</th>
                </tr>
              </thead>
              <tbody>
                {aging.length === 0 ? (
                  <tr><td colSpan={4} style={{ textAlign: 'center', padding: 20, color: '#94a3b8' }}>Tidak ada data</td></tr>
                ) : aging.map((a, i) => {
                  const totalValue = aging.reduce((s, x) => s + (x.value || 0), 0);
                  const pct = totalValue > 0 ? ((a.value || 0) / totalValue) * 100 : 0;
                  const color = a.bucket === 'gt90' ? '#dc2626' : a.bucket === '61-90' ? '#d97706' : a.bucket === '31-60' ? '#f59e0b' : '#059669';
                  return (
                    <tr key={a.bucket}>
                      <td style={{ fontWeight: 700 }}>{a.label}</td>
                      <td style={{ textAlign: 'right' }}>{fmt(a.count)}</td>
                      <td style={{ textAlign: 'right', fontWeight: 700 }}>{fmtRp(a.value)}</td>
                      <td style={{ textAlign: 'right' }}>
                        <span style={{ padding: '2px 8px', borderRadius: 10, fontSize: 10.5, fontWeight: 700, background: `${color}22`, color }} className="dark-keep-bg">
                          {pct.toFixed(1)}%
                        </span>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </div>

        {/* Stale deals */}
        <div className="erp-card" style={{ overflow: 'hidden' }}>
          <div style={{ padding: '14px 20px 8px', fontSize: 13, fontWeight: 800 }}>
            Deal Stale (tanpa aktivitas ≥ 30 hari)
          </div>
          <div style={{ overflowX: 'auto' }}>
            <table className="erp-table">
              <thead>
                <tr>
                  <th>Deal</th>
                  <th>Perusahaan</th>
                  <th>Tahap</th>
                  <th style={{ textAlign: 'right' }}>Nilai</th>
                  <th style={{ textAlign: 'right' }}>Umur (hari)</th>
                  <th>Owner</th>
                </tr>
              </thead>
              <tbody>
                {staleDeals.length === 0 ? (
                  <tr><td colSpan={6} style={{ textAlign: 'center', padding: 20, color: '#94a3b8' }}>Tidak ada deal stale</td></tr>
                ) : staleDeals.map((d, i) => {
                  const age = Number(d.age_days) || 0;
                  return (
                    <tr key={d.id} style={{ cursor: 'pointer' }} onClick={() => router.push(`/crm/opportunities/${d.id}`)}>
                      <td style={{ fontWeight: 700 }}>{d.name}</td>
                      <td>{d.company_name || '-'}</td>
                      <td>
                        {d.stage_name && (
                          <span style={{ padding: '2px 8px', borderRadius: 10, fontSize: 10, fontWeight: 700, background: (d.stage_color || '#64748b') + '22', color: d.stage_color || '#64748b' }} className="dark-keep-bg">
                            {d.stage_name}
                          </span>
                        )}
                      </td>
                      <td style={{ textAlign: 'right', fontWeight: 700 }}>{fmtRp(d.expected_revenue)}</td>
                      <td style={{ textAlign: 'right' }}>
                        <span style={{ fontSize: 12, fontWeight: 700, color: age > 60 ? '#dc2626' : age > 30 ? '#d97706' : '#64748b' }}>{age} hr</span>
                      </td>
                      <td style={{ fontSize: 12 }}>{d.owner_name || '-'}</td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </div>
      </div>
</div>
  );
}

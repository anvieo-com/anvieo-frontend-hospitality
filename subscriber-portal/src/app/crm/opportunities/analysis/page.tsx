'use client';

import React, { useState, useEffect, useCallback, useMemo } from 'react';
import { useRouter } from 'next/navigation';
import { api } from '@/lib/api';
import LoadingOverlay from '@/components/LoadingOverlay';
import { useCrmPerm } from '@/components/CrmPermissionGate';
import { ArrowLeft, RefreshCw, Download, TrendingUp, AlertTriangle, Trophy } from 'lucide-react';
import { useToast } from '@/components/ToastProvider';

interface WinRatePoint { period: string; win_rate: number; count: number }
interface ReasonBreakdown { label: string; count: number; value: number | null; pct: number }
interface CompetitorRow { competitor: string | null; lost_count: number; lost_value: number }
interface StageDropOff { stage_name: string; entered: number; lost: number; drop_off_pct: number }
interface CycleTime { won_avg_days: number | null; lost_avg_days: number | null }

const fmt = (n: number | string | null | undefined) => new Intl.NumberFormat('id-ID', { minimumFractionDigits: 0 }).format(Number(n) || 0);
const fmtRp = (n: number | string | null | undefined) => `Rp ${fmt(n)}`;
const fmtDate = (s?: string | null) =>
  s ? new Date(s).toLocaleDateString('id-ID', { day: 'numeric', month: 'short', year: 'numeric' }) : '-';

const CHART_COLORS = ['#2563eb', '#059669', '#d97706', '#7c3aed', '#dc2626', '#0891b2', '#65a30d', '#db2777'];

export default function OpportunityAnalysisPage() {
  const router = useRouter();
  const { can } = useCrmPerm('opportunities');
  const canExport = can('export');

  const [period, setPeriod] = useState('12m');
  const [loading, setLoading] = useState(true);
  const { showToast } = useToast();
  const notify = (msg: string, ok = true) => showToast(msg, ok ? 'success' : 'error');
const [winRateTrend, setWinRateTrend] = useState<WinRatePoint[]>([]);
  const [lostReasons, setLostReasons] = useState<ReasonBreakdown[]>([]);
  const [winReasons, setWinReasons] = useState<ReasonBreakdown[]>([]);
  const [stageDrop, setStageDrop] = useState<StageDropOff[]>([]);
  const [competitors, setCompetitors] = useState<CompetitorRow[]>([]);
  const [cycleTime, setCycleTime] = useState<CycleTime>({ won_avg_days: null, lost_avg_days: null });

  const fetchData = useCallback(async () => {
    setLoading(true);
    try {
      const res = await api.get(`/crm/opportunities/analysis?period=${period}`);
      const d = res.data || {};
      setWinRateTrend(d.win_rate_trend || []);
      setLostReasons(d.lost_reasons || []);
      setWinReasons(d.win_reasons || []);
      setStageDrop(d.stage_drop_off || []);
      setCompetitors(d.competitors || []);
      setCycleTime(d.cycle_time || {});
    } catch (e: any) { notify(e?.message || 'Gagal memuat analisis', false); }
    finally { setLoading(false); }
  }, [period]);

  useEffect(() => { fetchData(); }, [fetchData]);

  const handleExport = () => {
    const lines: string[] = [];
    lines.push('ANALISIS WON/LOST');
    lines.push('');
    lines.push('WIN RATE TREND');
    lines.push('Periode,Win Rate,Total Deal');
    winRateTrend.forEach(w => lines.push(`${w.period},${w.win_rate.toFixed(1)}%,${w.count}`));
    lines.push('');
    lines.push('LOST REASONS');
    lines.push('Alasan,Jumlah,Nilai Hilang');
    lostReasons.forEach(r => lines.push(`${r.label},${r.count},${r.value ?? 0}`));
    lines.push('');
    lines.push('WIN REASONS');
    lines.push('Alasan,Jumlah,Nilai Menang');
    winReasons.forEach(r => lines.push(`${r.label},${r.count},${r.value ?? 0}`));
    lines.push('');
    lines.push('DROP-OFF PER STAGE');
    lines.push('Tahap,Masuk,Keluar,Drop-off');
    stageDrop.forEach(s => lines.push(`${s.stage_name},${s.entered},${s.lost},${s.drop_off_pct.toFixed(1)}%`));
    lines.push('');
    lines.push('KOMPETITOR');
    lines.push('Kompetitor,Deal Kalah,Nilai Hilang');
    competitors.forEach(c => lines.push(`${c.competitor || 'Tidak diketahui'},${c.lost_count},${c.lost_value}`));
    const blob = new Blob(['\ufeff' + lines.join('\n')], { type: 'text/csv;charset=utf-8' });
    const a = document.createElement('a');
    a.href = URL.createObjectURL(blob);
    a.download = `Analisis_WonLost_${period}.csv`;
    a.click();
    URL.revokeObjectURL(a.href);
  };

  // chart helpers
  const LineChart = ({ data, color = '#2563eb' }: { data: WinRatePoint[]; color?: string }) => {
    if (data.length === 0) return <div style={{ textAlign: 'center', color: '#94a3b8', padding: 28 }}>Tidak ada data</div>;
    const W = 720, H = 200, P = 36;
    const max = Math.max(1, ...data.map(d => d.win_rate));
    const step = data.length > 1 ? (W - P * 2) / (data.length - 1) : 0;
    const pts = data.map((d, i) => ({ x: P + i * step, y: H - P - (d.win_rate / max) * (H - P * 2), ...d }));
    const path = pts.map((p, i) => `${i === 0 ? 'M' : 'L'} ${p.x.toFixed(1)} ${p.y.toFixed(1)}`).join(' ');
    const area = `${path} L ${pts[pts.length - 1].x.toFixed(1)} ${H - P} L ${pts[0].x.toFixed(1)} ${H - P} Z`;
    return (
      <svg viewBox={`0 0 ${W} ${H}`} style={{ width: '100%', height: 'auto' }} data-keep-color>
        <defs><linearGradient id="winFill" x1="0" y1="0" x2="0" y2="1"><stop offset="0%" stopColor={color} stopOpacity="0.2" /><stop offset="100%" stopColor={color} stopOpacity="0.02" /></linearGradient></defs>
        {[0, 0.5, 1].map(f => <line key={f} x1={P} x2={W - P / 2} y1={H - P - f * (H - P * 2)} y2={H - P - f * (H - P * 2)} stroke="#e2e8f0" strokeWidth="1" />)}
        <path d={area} fill="url(#winFill)" />
        <path d={path} fill="none" stroke={color} strokeWidth="2.5" strokeLinejoin="round" />
        {pts.map((p, i) => (
          <g key={i}>
            <circle cx={p.x} cy={p.y} r="3.5" fill={color} />
            <text x={p.x} y={H - 10} textAnchor="middle" fontSize="9" fill="#94a3b8">{p.period}</text>
            <title>{`${p.period}: ${p.win_rate.toFixed(1)}% (${p.count} deals)`}</title>
          </g>
        ))}
      </svg>
    );
  };

  const HorizontalBar = ({ items, valueKey = 'count', color = '#2563eb' }: { items: ReasonBreakdown[]; valueKey?: 'count' | 'value'; color?: string }) => {
    const max = Math.max(1, ...items.map(i => i[valueKey] as number || 0));
    return (
      <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
        {items.map((r, i) => {
          const v = r[valueKey] as number || 0;
          return (
            <div key={r.label} style={{ display: 'grid', gridTemplateColumns: '140px 1fr 80px', alignItems: 'center', gap: 10 }}>
              <span style={{ fontSize: 12, fontWeight: 600, overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }} title={r.label}>{r.label}</span>
              <div style={{ height: 16, background: 'var(--erp-border, #e2e8f0)', borderRadius: 8, overflow: 'hidden' }}>
                <div className="dark-keep-bg" style={{ height: '100%', width: `${(v / max) * 100}%`, background: color || CHART_COLORS[i % CHART_COLORS.length], borderRadius: 8, transition: 'width 0.3s ease' }} />
              </div>
              <span style={{ fontSize: 12, fontWeight: 700, textAlign: 'right' }}>
                {valueKey === 'value' ? fmtRp(v) : `${r.count} (${r.pct.toFixed(1)}%)`}
              </span>
            </div>
          );
        })}
      </div>
    );
  };

  return (
    <div className="erp-page">
      <div className="erp-topbar">
        <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
          <button className="erp-btn erp-btn-icon" onClick={() => router.push('/crm/opportunities')}><ArrowLeft size={14} /></button>
          <div>
            <div className="erp-topbar-title">Analisis Won / Lost</div>
            <div className="erp-topbar-sub">Performa penutupan deal, alasan kalah, dan kompetitor</div>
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

        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(300px, 1fr))', gap: 16, marginBottom: 16 }}>
          {/* Win rate trend */}
          <div className="erp-card" style={{ padding: 20 }}>
            <div style={{ display: 'flex', alignItems: 'center', gap: 8, marginBottom: 14 }}>
              <Trophy size={15} />
              <span style={{ fontSize: 13, fontWeight: 800 }}>Tren Win Rate</span>
            </div>
            <LineChart data={winRateTrend} />
          </div>

          {/* Lost reasons */}
          <div className="erp-card" style={{ padding: 20 }}>
            <div style={{ display: 'flex', alignItems: 'center', gap: 8, marginBottom: 14 }}>
              <AlertTriangle size={15} />
              <span style={{ fontSize: 13, fontWeight: 800 }}>Alasan Kalah</span>
            </div>
            {lostReasons.length === 0 ? (
              <div style={{ textAlign: 'center', color: '#94a3b8', padding: 24 }}>Tidak ada data lost</div>
            ) : (
              <HorizontalBar items={lostReasons} color="#dc2626" />
            )}
          </div>
        </div>

        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(300px, 1fr))', gap: 16, marginBottom: 16 }}>
          {/* Win reasons */}
          <div className="erp-card" style={{ padding: 20 }}>
            <div style={{ fontSize: 13, fontWeight: 800, marginBottom: 14 }}>Alasan Menang</div>
            {winReasons.length === 0 ? (
              <div style={{ textAlign: 'center', color: '#94a3b8', padding: 24 }}>Tidak ada data won</div>
            ) : (
              <HorizontalBar items={winReasons} color="#059669" />
            )}
          </div>

          {/* Cycle time */}
          <div className="erp-card" style={{ padding: 20 }}>
            <div style={{ fontSize: 13, fontWeight: 800, marginBottom: 14 }}>Rata-rata Siklus Penutupan</div>
            <div style={{ display: 'flex', gap: 20, flexWrap: 'wrap' }}>
              {[
                { label: 'Rata-rata Waktu WON', value: cycleTime.won_avg_days, color: '#059669' },
                { label: 'Rata-rata Waktu LOST', value: cycleTime.lost_avg_days, color: '#dc2626' },
              ].map(c => (
                <div key={c.label} style={{ flex: 1, minWidth: 120 }}>
                  <div style={{ fontSize: 11, fontWeight: 700, color: '#64748b' }}>{c.label}</div>
                  <div style={{ fontSize: 26, fontWeight: 800, color: c.color }} className="dark-keep-color">
                    {c.value != null ? `${fmt(c.value)} hr` : '-'}
                  </div>
                  <div style={{ fontSize: 10.5, color: '#94a3b8' }}>dari create → close</div>
                </div>
              ))}
            </div>
          </div>
        </div>

        {/* Stage drop-off */}
        <div className="erp-card" style={{ marginBottom: 16, overflow: 'hidden' }}>
          <div style={{ padding: '14px 20px 8px', fontSize: 13, fontWeight: 800 }}>Drop-off per Tahap</div>
          <div style={{ overflowX: 'auto' }}>
            <table className="erp-table">
              <thead>
                <tr><th>Tahap</th><th style={{ textAlign: 'right' }}>Masuk</th><th style={{ textAlign: 'right' }}>Keluar (Lost)</th><th style={{ textAlign: 'right' }}>Drop-off</th></tr>
              </thead>
              <tbody>
                {stageDrop.length === 0 ? (
                  <tr><td colSpan={4} style={{ textAlign: 'center', padding: 20, color: '#94a3b8' }}>Tidak ada data</td></tr>
                ) : stageDrop.map(s => (
                  <tr key={s.stage_name}>
                    <td style={{ fontWeight: 700 }}>{s.stage_name}</td>
                    <td style={{ textAlign: 'right' }}>{s.entered}</td>
                    <td style={{ textAlign: 'right' }}>{s.lost}</td>
                    <td style={{ textAlign: 'right' }}>
                      <span style={{ padding: '2px 8px', borderRadius: 10, fontSize: 10.5, fontWeight: 700, background: s.drop_off_pct >= 50 ? '#fee2e2' : s.drop_off_pct >= 25 ? '#fef3c7' : '#d1fae5', color: s.drop_off_pct >= 50 ? '#dc2626' : s.drop_off_pct >= 25 ? '#b45309' : '#059669' }} className="dark-keep-bg">
                        {s.drop_off_pct.toFixed(1)}%
                      </span>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>

        {/* Competitors */}
        <div className="erp-card" style={{ overflow: 'hidden' }}>
          <div style={{ padding: '14px 20px 8px', fontSize: 13, fontWeight: 800 }}>Analisis Kompetitor (dari deal LOST)</div>
          <div style={{ overflowX: 'auto' }}>
            <table className="erp-table">
              <thead>
                <tr><th>Kompetitor</th><th style={{ textAlign: 'right' }}>Deal Kalah</th><th style={{ textAlign: 'right' }}>Nilai Hilang</th></tr>
              </thead>
              <tbody>
                {competitors.length === 0 ? (
                  <tr><td colSpan={3} style={{ textAlign: 'center', padding: 20, color: '#94a3b8' }}>Tidak ada data kompetitor</td></tr>
                ) : competitors.map((c, i) => (
                  <tr key={i}>
                    <td style={{ fontWeight: 700 }}>{c.competitor || 'Tidak diketahui'}</td>
                    <td style={{ textAlign: 'right' }}>{c.lost_count}</td>
                    <td style={{ textAlign: 'right', fontWeight: 700 }}>{fmtRp(c.lost_value)}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      </div>
</div>
  );
}

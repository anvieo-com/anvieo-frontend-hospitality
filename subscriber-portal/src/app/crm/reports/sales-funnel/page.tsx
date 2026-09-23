'use client';

import { useState, useEffect, useCallback, useMemo } from 'react';
import { api } from '@/lib/api';
import { usePerm } from '@/components/PermissionGate';
import LoadingOverlay from '@/components/LoadingOverlay';
import {
  FunnelIcon, RefreshCw, Printer,
} from 'lucide-react';

const fmt = (n: number | string) => new Intl.NumberFormat('id-ID', { minimumFractionDigits: 0 }).format(Number(n) || 0);

const STAGE_ORDER = ['leads', 'qualified_leads', 'opportunities', 'proposals', 'negotiations', 'quotations_sent', 'won'];
const STAGE_LABELS: Record<string, string> = {
  leads: 'Lead Masuk',
  qualified_leads: 'Lead Qualified',
  opportunities: 'Opportunity',
  proposals: 'Proposal',
  negotiations: 'Negosiasi',
  quotations_sent: 'Quotation',
  won: 'Won',
};

export default function SalesFunnelPage() {
  const { canRead } = usePerm('/crm/reports');
  const [loading, setLoading] = useState(true);
  const [period, setPeriod] = useState('quarter');

  const [funnelData, setFunnelData] = useState<any>(null);

  const fetchData = useCallback(async () => {
    if (!canRead) return;
    setLoading(true);
    try {
      const funnelRes = await api.get(`/crm/analytics/funnel?period=${period}`).catch(() => ({ data: {} }));
      setFunnelData(funnelRes.data || {});
    } catch (e: any) { console.error(e); }
    finally { setLoading(false); }
  }, [canRead, period]);

  useEffect(() => { fetchData(); }, [fetchData]);

  const funnelStages = useMemo(() => {
    if (funnelData?.stages && Array.isArray(funnelData.stages)) return funnelData.stages;
    return STAGE_ORDER.map((key) => ({
      key, label: STAGE_LABELS[key], count: 0, conversion_from_previous: null,
    }));
  }, [funnelData]);

  const maxCount = useMemo(() => Math.max(1, ...funnelStages.map((s: any) => s.count)), [funnelStages]);

  const dropOffAnalysis = useMemo(() => {
    return funnelStages.slice(1).map((s: any, i: number) => {
      const prev = funnelStages[i]?.count || 0;
      const cur = s.count || 0;
      const drop = prev > 0 ? prev - cur : 0;
      const dropPct = prev > 0 ? (drop / prev) * 100 : 0;
      return { ...s, prev_count: prev, drop, drop_pct: dropPct };
    });
  }, [funnelStages]);

  if (!canRead) return <div className="erp-page erp-scroll"><div className="erp-card" style={{ padding: 32, textAlign: 'center' }}>Anda tidak memiliki izin melihat laporan ini.</div></div>;

  return (
    <div className="erp-page">
      <LoadingOverlay loading={loading} text="Memuat funnel..." />
      <div className="erp-topbar">
        <div style={{ display: 'flex', alignItems: 'center', gap: 12 }}>
          <div style={{ width: 40, height: 40, borderRadius: 8, background: 'rgba(37,99,235,0.1)', color: '#2563eb', display: 'flex', alignItems: 'center', justifyContent: 'center', flexShrink: 0 }}><FunnelIcon size={20} /></div>
          <div>
            <div className="erp-topbar-title">Sales Funnel</div>
            <div className="erp-topbar-sub">Analisis konversi lead → qualified → opportunity → proposal → negotiation → won</div>
          </div>
        </div>
        <div style={{ display: 'flex', gap: 8 }}>
          <select className="erp-select" style={{ width: 140 }} value={period} onChange={(e) => setPeriod(e.target.value)}>
            <option value="month">Bulan Ini</option>
            <option value="quarter">Kuartal Ini</option>
            <option value="year">Tahun Ini</option>
            <option value="all">All Time</option>
          </select>
          <button className="erp-btn" onClick={fetchData}><RefreshCw size={14} /> Refresh</button>
          <button className="erp-btn" onClick={() => window.print()}><Printer size={14} /> Cetak</button>
        </div>
      </div>

      <div className="erp-scroll">
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(160px, 1fr))', gap: 12, marginBottom: 24 }}>
          <div className="erp-card" style={{ padding: 16, textAlign: 'center' }}>
            <div style={{ fontSize: 10, fontWeight: 700, textTransform: 'uppercase', color: '#94a3b8', marginBottom: 4 }}>Lead-to-Won Conv.</div>
            <div style={{ fontSize: 20, fontWeight: 700, color: '#2563eb' }}>{funnelData?.lead_to_won_conversion?.toFixed?.(1) || '0.0'}%</div>
          </div>
          <div className="erp-card" style={{ padding: 16, textAlign: 'center' }}>
            <div style={{ fontSize: 10, fontWeight: 700, textTransform: 'uppercase', color: '#94a3b8', marginBottom: 4 }}>Total Lead</div>
            <div style={{ fontSize: 20, fontWeight: 700, color: '#0891b2' }}>{fmt(funnelStages[0]?.count || 0)}</div>
          </div>
          <div className="erp-card" style={{ padding: 16, textAlign: 'center' }}>
            <div style={{ fontSize: 10, fontWeight: 700, textTransform: 'uppercase', color: '#94a3b8', marginBottom: 4 }}>Total Won</div>
            <div style={{ fontSize: 20, fontWeight: 700, color: '#059669' }}>{fmt(funnelStages[funnelStages.length - 1]?.count || 0)}</div>
          </div>
          <div className="erp-card" style={{ padding: 16, textAlign: 'center' }}>
            <div style={{ fontSize: 10, fontWeight: 700, textTransform: 'uppercase', color: '#94a3b8', marginBottom: 4 }}>Drop-off Max</div>
            <div style={{ fontSize: 20, fontWeight: 700, color: '#dc2626' }}>{dropOffAnalysis.reduce((m: number, a: any) => Math.max(m, a.drop_pct), 0).toFixed(1)}%</div>
          </div>
        </div>

        <div className="erp-card" style={{ padding: 20, marginBottom: 24 }}>
          <div className="erp-card-label">Funnel Conversion ({period === 'month' ? 'Bulan Ini' : period === 'quarter' ? 'Kuartal' : 'Tahun'})</div>
          <div style={{ display: 'flex', alignItems: 'flex-end', gap: 10, height: 220, paddingTop: 20 }}>
            {funnelStages.map((s: any) => {
              const barH = (s.count / maxCount) * 100;
              return (
                <div key={s.key} style={{ flex: 1, display: 'flex', flexDirection: 'column', alignItems: 'center', gap: 4, height: '100%', justifyContent: 'flex-end' }}>
                  <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', gap: 2, height: '100%', width: '100%' }}>
                    <span style={{ fontSize: 10, fontWeight: 700, color: 'var(--text-main)' }}>{s.count}</span>
                    <div className="dark-keep-bg" style={{ width: '70%', height: `${Math.min(100, barH)}%`, minHeight: 4, background: '#2563eb', borderRadius: '4px 4px 0 0' }} />
                    <span style={{ fontSize: 10, color: '#94a3b8', marginTop: 4 }}>{s.conversion_from_previous != null ? `${s.conversion_from_previous.toFixed(1)}%` : '-'}</span>
                  </div>
                  <span style={{ fontSize: 9, color: '#94a3b8', textAlign: 'center', marginTop: 4, wordBreak: 'break-word' }}>{s.label}</span>
                </div>
              );
            })}
          </div>
          <div style={{ display: 'flex', gap: 16, marginTop: 10, justifyContent: 'center', fontSize: 10.5 }}>
            <span style={{ display: 'flex', alignItems: 'center', gap: 4 }}><span className="dark-keep-bg" style={{ width: 8, height: 8, borderRadius: 2, background: '#2563eb' }} /> Volume</span>
            <span style={{ display: 'flex', alignItems: 'center', gap: 4 }}><span className="dark-keep-bg" style={{ width: 8, height: 8, borderRadius: 2, background: '#94a3b8' }} /> Conv. Rate</span>
          </div>
        </div>

        <div className="erp-card" style={{ overflow: 'hidden', marginBottom: 24 }}>
          <div className="erp-card-label" style={{ padding: '16px 20px' }}>Drop-off Analysis</div>
          <table className="erp-table">
            <thead>
              <tr>
                <th>Stage</th>
                <th style={{ textAlign: 'right' }}>Prev Count</th>
                <th style={{ textAlign: 'right' }}>Current Count</th>
                <th style={{ textAlign: 'right' }}>Drop</th>
                <th style={{ textAlign: 'right' }}>Drop %</th>
                <th>Conv. Rate</th>
              </tr>
            </thead>
            <tbody>
              {dropOffAnalysis.length === 0 && (
                <tr><td colSpan={6} style={{ textAlign: 'center', padding: 32, color: '#94a3b8' }}>Belum ada data</td></tr>
              )}
              {dropOffAnalysis.map((d: any) => (
                <tr key={d.key}>
                  <td style={{ fontWeight: 600, fontSize: 12 }}>{d.label}</td>
                  <td style={{ textAlign: 'right', fontFamily: 'monospace', fontSize: 12 }}>{fmt(d.prev_count)}</td>
                  <td style={{ textAlign: 'right', fontFamily: 'monospace', fontSize: 12 }}>{fmt(d.count)}</td>
                  <td style={{ textAlign: 'right', fontFamily: 'monospace', fontSize: 12, color: d.drop > 0 ? '#dc2626' : '#94a3b8' }}>{fmt(d.drop)}</td>
                  <td style={{ textAlign: 'right', fontFamily: 'monospace', fontSize: 12, color: d.drop_pct > 30 ? '#dc2626' : '#059669' }}>{d.drop_pct.toFixed(1)}%</td>
                  <td style={{ fontSize: 12 }}
                    >{d.conversion_from_previous != null ? `${d.conversion_from_previous.toFixed(1)}%` : '-'}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}

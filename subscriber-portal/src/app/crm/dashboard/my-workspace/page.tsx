'use client';

import React, { useState, useEffect, useCallback } from 'react';
import { useRouter } from 'next/navigation';
import { api } from '@/lib/api';
import LoadingOverlay from '@/components/LoadingOverlay';
import { useCrmPerm } from '@/components/CrmPermissionGate';
import { RefreshCw, ArrowLeft, Plus } from 'lucide-react';
import { useToast } from '@/components/ToastProvider';

const fmt = (n: number | string) => new Intl.NumberFormat('id-ID', { minimumFractionDigits: 0 }).format(Number(n) || 0);
const fmtRp = (n: number | string | null | undefined) => `Rp ${fmt(Number(n) || 0)}`;
const fmtDate = (s?: string | null) =>
  s ? new Date(s).toLocaleDateString('id-ID', { day: 'numeric', month: 'short', year: 'numeric' }) : '-';

export default function MyWorkspacePage() {
  const router = useRouter();
  const { can } = useCrmPerm('dashboard');
  const [period, setPeriod] = useState('MTD');
  const [loading, setLoading] = useState(true);
  const { showToast } = useToast();
  const notify = (msg: string, ok = true) => showToast(msg, ok ? 'success' : 'error');
const [data, setData] = useState<any>(null);

  const fetchData = useCallback(async () => {
    setLoading(true);
    try {
      const res = await api.get(`/crm/dashboard/my-workspace?period=${period}`);
      setData(res.data || res);
    } catch (e: any) { notify(e?.message || 'Gagal memuat workspace', false); }
    finally { setLoading(false); }
  }, [period]);

  useEffect(() => { fetchData(); }, [fetchData]);

  const Card = ({ label, value, sub, color = '#2563eb' }: { label: string; value: string; sub?: string; color?: string }) => (
    <div className="erp-card" style={{ padding: 18 }}>
      <div style={{ fontSize: 11, fontWeight: 700, color: '#64748b', marginBottom: 6 }}>{label}</div>
      <div style={{ fontSize: 22, fontWeight: 800, color }} className="dark-keep-color">{value}</div>
      {sub && <div style={{ fontSize: 11, color: '#94a3b8', marginTop: 4 }}>{sub}</div>}
    </div>
  );

  return (
    <div className="erp-page">
      <div className="erp-topbar">
        <div>
          <div className="erp-topbar-title">My Workspace</div>
          <div className="erp-topbar-sub">Ringkasan aktivitas dan deal Anda</div>
        </div>
        <div style={{ display: 'flex', gap: 8 }}>
          <select className="erp-select" style={{ width: 140 }} value={period} onChange={e => setPeriod(e.target.value)}>
            {['MTD', 'QTD', 'YTD'].map(p => <option key={p} value={p}>{p}</option>)}
          </select>
          <button className="erp-btn erp-btn-icon" onClick={fetchData}><RefreshCw size={14} /></button>
        </div>
      </div>

      <div className="erp-scroll">
        <LoadingOverlay loading={loading} />

        {!loading && !data && (
          <div className="erp-card" style={{ padding: 32, textAlign: 'center', color: '#dc2626' }}>Gagal memuat data workspace.</div>
        )}

        {/* Summary row */}
        {data && (
          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(200px, 1fr))', gap: 16, marginBottom: 16 }}>
            <Card label="My Pipeline" value={fmtRp(data.my_pipeline)} color="#2563eb" />
            <Card label="Target Achievement" value={`${(Number(data.target_achievement) || 0).toFixed(1)}%`} color="#7c3aed" />
            <Card label="Activities Today" value={fmt(data.activities_today)} color="#0891b2" />
            <Card label="Overdue Tasks" value={fmt(data.overdue_tasks)} color={Number(data.overdue_tasks) > 0 ? '#dc2626' : '#059669'} />
          </div>
        )}

        {/* Closing this week + recent wins */}
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(320px, 1fr))', gap: 16, marginBottom: 16 }}>
          <div className="erp-card" style={{ overflow: 'hidden' }}>
            <div style={{ padding: '14px 20px 8px', fontSize: 13, fontWeight: 800, display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
              <span>Closing This Week</span>
              <button className="erp-btn erp-btn-icon" onClick={() => router.push('/crm/opportunities')}><Plus size={14} /></button>
            </div>
            <div style={{ overflowX: 'auto' }}>
              <table className="erp-table">
                <thead><tr><th>Deal</th><th style={{ textAlign: 'right' }}>Value</th><th>Close Date</th><th>Stage</th></tr></thead>
                <tbody>
                  {(data?.closing_this_week || []).length === 0 ? (
                    <tr><td colSpan={4} style={{ textAlign: 'center', padding: 20, color: '#94a3b8' }}>Tidak ada deal closing minggu ini</td></tr>
                  ) : (data?.closing_this_week || []).map((d: any) => (
                    <tr key={d.id} style={{ cursor: 'pointer' }} onClick={() => router.push(`/crm/opportunities/${d.id}`)}>
                      <td style={{ fontWeight: 700 }}>{d.name}</td>
                      <td style={{ textAlign: 'right', fontWeight: 700 }}>{fmtRp(d.expected_revenue)}</td>
                      <td style={{ fontSize: 12 }}>{fmtDate(d.expected_close_date)}</td>
                      <td>{d.stage_name || '-'}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>

          <div className="erp-card" style={{ overflow: 'hidden' }}>
            <div style={{ padding: '14px 20px 8px', fontSize: 13, fontWeight: 800 }}>Recent Wins</div>
            <div style={{ overflowX: 'auto' }}>
              <table className="erp-table">
                <thead><tr><th>Deal</th><th style={{ textAlign: 'right' }}>Value</th><th>Close Date</th><th>Reason</th></tr></thead>
                <tbody>
                  {(data?.recent_wins || []).length === 0 ? (
                    <tr><td colSpan={4} style={{ textAlign: 'center', padding: 20, color: '#94a3b8' }}>Belum ada win</td></tr>
                  ) : (data?.recent_wins || []).map((d: any) => (
                    <tr key={d.id} style={{ cursor: 'pointer' }} onClick={() => router.push(`/crm/opportunities/${d.id}`)}>
                      <td style={{ fontWeight: 700 }}>{d.name}</td>
                      <td style={{ textAlign: 'right', fontWeight: 700 }}>{fmtRp(d.expected_revenue)}</td>
                      <td style={{ fontSize: 12 }}>{fmtDate(d.actual_close_date || d.expected_close_date)}</td>
                      <td style={{ fontSize: 12 }}>{d.won_reason_name || '-'}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        </div>

        {/* Activity score + overdue tasks detail */}
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(320px, 1fr))', gap: 16, marginBottom: 16 }}>
          <div className="erp-card" style={{ padding: 20 }}>
            <div style={{ fontSize: 13, fontWeight: 800, marginBottom: 12 }}>Activity Score Breakdown</div>
            <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
              {[
                { label: 'Calls', value: data?.activity_calls ?? 0, color: '#2563eb' },
                { label: 'Emails', value: data?.activity_emails ?? 0, color: '#059669' },
                { label: 'Meetings', value: data?.activity_meetings ?? 0, color: '#d97706' },
                { label: 'Tasks', value: data?.activity_tasks ?? 0, color: '#7c3aed' },
              ].map(item => (
                <div key={item.label} style={{ display: 'grid', gridTemplateColumns: '100px 1fr 60px', alignItems: 'center', gap: 10 }}>
                  <span style={{ fontSize: 12, fontWeight: 700 }}>{item.label}</span>
                  <div style={{ height: 14, background: 'var(--erp-border, #e2e8f0)', borderRadius: 7, overflow: 'hidden' }}>
                    <div className="dark-keep-bg" style={{ height: '100%', width: `${Math.min(100, item.value * 10)}%`, background: item.color, borderRadius: 7 }} />
                  </div>
                  <span style={{ fontSize: 12, fontWeight: 700, textAlign: 'right' }}>{fmt(item.value)}</span>
                </div>
              ))}
            </div>
          </div>

          <div className="erp-card" style={{ overflow: 'hidden' }}>
            <div style={{ padding: '14px 20px 8px', fontSize: 13, fontWeight: 800 }}>Overdue Tasks</div>
            <div style={{ overflowX: 'auto' }}>
              <table className="erp-table">
                <thead><tr><th>Task</th><th>Due</th><th>Related Deal</th></tr></thead>
                <tbody>
                  {(data?.overdue_tasks_list || []).length === 0 ? (
                    <tr><td colSpan={3} style={{ textAlign: 'center', padding: 20, color: '#94a3b8' }}>Tidak ada task tertunda</td></tr>
                  ) : (data?.overdue_tasks_list || []).map((t: any) => (
                    <tr key={t.id}>
                      <td style={{ fontWeight: 700 }}>{t.subject}</td>
                      <td style={{ fontSize: 12, color: '#dc2626' }}>{fmtDate(t.due_date)}</td>
                      <td style={{ fontSize: 12 }}>{t.opportunity_name || '-'}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        </div>
      </div>
</div>
  );
}

'use client';

import React, { useState, useEffect, useCallback } from 'react';
import { useParams, useRouter } from 'next/navigation';
import { api } from '@/lib/api';
import LoadingOverlay from '@/components/LoadingOverlay';
import { useCrmPerm } from '@/components/CrmPermissionGate';
import { ArrowLeft, Pencil, Users, RefreshCw } from 'lucide-react';
import {
  Chart as ChartJS,
  CategoryScale,
  LinearScale,
  BarElement,
  LineElement,
  PointElement,
  ArcElement,
  Title,
  Tooltip,
  Legend,
  Filler,
} from 'chart.js';
import { Bar, Doughnut } from 'react-chartjs-2';
import { useToast } from '@/components/ToastProvider';

ChartJS.register(CategoryScale, LinearScale, BarElement, LineElement, PointElement, ArcElement, Title, Tooltip, Legend, Filler);

interface Campaign {
  id: string;
  name: string;
  description: string | null;
  type: string;
  status: string;
  start_date: string | null;
  end_date: string | null;
  budget: number | string | null;
  actual_cost: number | string | null;
  target_audience: any;
  owner_id: string | null;
  owner_name?: string | null;
  metrics?: any;
  members?: any[];
}

interface Member {
  id: string;
  contact_id: string | null;
  lead_id: string | null;
  status: string;
  created_at: string;
  contact_name?: string | null;
  lead_name?: string | null;
}

const fmt = (n: number | string | null | undefined) => new Intl.NumberFormat('id-ID', { minimumFractionDigits: 0 }).format(Number(n) || 0);
const fmtRp = (n: number | string | null | undefined) => `Rp ${fmt(n)}`;
const fmtDate = (s?: string | null) =>
  s ? new Date(s).toLocaleDateString('id-ID', { day: 'numeric', month: 'short', year: 'numeric' }) : '-';

const CHART_DEFAULTS = {
  responsive: true,
  maintainAspectRatio: false,
  plugins: { legend: { labels: { color: '#94a3b8', boxWidth: 10, font: { size: 11 } } } },
  scales: {
    x: { ticks: { color: '#94a3b8' }, grid: { color: 'rgba(148,163,184,0.1)' } },
    y: { ticks: { color: '#94a3b8' }, grid: { color: 'rgba(148,163,184,0.1)' } },
  },
} as const;

export default function CampaignDetailPage() {
  const { id } = useParams<{ id: string }>();
  const router = useRouter();
  const { can } = useCrmPerm('campaigns');
  const canUpdate = can('update');

  const [campaign, setCampaign] = useState<Campaign | null>(null);
  const [members, setMembers] = useState<Member[]>([]);
  const [loading, setLoading] = useState(true);
  const { showToast } = useToast();
  const notify = (msg: string, ok = true) => showToast(msg, ok ? 'success' : 'error');
const [tab, setTab] = useState<'overview' | 'members' | 'metrics'>('overview');
  const [memberStatusFilter, setMemberStatusFilter] = useState('');

  const fetchAll = useCallback(async () => {
    if (!id) return;
    setLoading(true);
    try {
      const [campRes, memRes] = await Promise.all([
        api.get(`/crm/campaigns/${id}`).catch(() => ({ data: null })),
        api.get(`/crm/campaigns/${id}/members`).catch(() => ({ data: [] })),
      ]);
      setCampaign(campRes.data);
      setMembers(memRes.data || []);
    } catch (e: any) { notify(e?.message || 'Gagal memuat campaign', false); }
    finally { setLoading(false); }
  }, [id]);

  useEffect(() => { fetchAll(); }, [fetchAll]);

  const updateMemberStatus = async (memberId: string, status: string) => {
    try {
      await api.put(`/crm/campaign-members/${memberId}`, { status });
      notify('Status member diperbarui');
      fetchAll();
    } catch (e: any) { notify(e?.message || 'Gagal memperbarui status', false); }
  };

  const calculateMetrics = async () => {
    try {
      const res = await api.get(`/crm/campaigns/${id}/metrics`);
      setCampaign(prev => prev ? { ...prev, metrics: res.data || res } : prev);
      notify('Metrics berhasil dihitung');
    } catch (e: any) { notify(e?.message || 'Gagal menghitung metrics', false); }
  };

  if (loading && !campaign) {
    return <div className="erp-page"><div className="erp-scroll"><LoadingOverlay loading /></div></div>;
  }
  if (!campaign) {
    return <div className="erp-page"><div className="erp-scroll">
      <div className="erp-card" style={{ padding: 32, textAlign: 'center', color: '#dc2626', fontWeight: 700 }}>Campaign tidak ditemukan.</div>
    </div></div>;
  }

  const m = campaign.metrics || {};
  const filteredMembers = members.filter(mem => !memberStatusFilter || mem.status === memberStatusFilter);

  const statusChart = {
    labels: ['Sent', 'Opened', 'Responded', 'Converted'],
    datasets: [{
      data: [m.sent || 0, m.opened || 0, m.responded || 0, m.converted || 0],
      backgroundColor: ['#2563eb', '#d97706', '#059669', '#7c3aed'],
    }],
  };

  const roiData = {
    labels: ['Cost', 'Revenue', 'ROI %'],
    datasets: [{
      data: [m.cost || 0, m.revenue || 0, m.roi || 0],
      backgroundColor: ['#dc2626', '#059669', '#7c3aed'],
    }],
  };

  return (
    <div className="erp-page">
      <div className="erp-topbar">
        <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
          <button className="erp-btn erp-btn-icon" onClick={() => router.push('/crm/campaigns')}><ArrowLeft size={14} /></button>
          <div>
            <div className="erp-topbar-title">{campaign.name}</div>
            <div className="erp-topbar-sub">{campaign.type} · {fmtDate(campaign.start_date)} - {fmtDate(campaign.end_date)}</div>
          </div>
        </div>
        <div style={{ display: 'flex', gap: 8 }}>
          {canUpdate && <button className="erp-btn" onClick={() => router.push(`/crm/campaigns/${id}/edit`)}><Pencil size={14} /> Edit</button>}
          <button className="erp-btn" onClick={calculateMetrics}><RefreshCw size={14} /> Hitung Metrics</button>
        </div>
      </div>

      <div className="erp-scroll" style={{ display: 'flex', gap: 20, alignItems: 'flex-start', flexWrap: 'wrap' }}>
        {/* Main column */}
        <div style={{ flex: 1, minWidth: 320 }}>
          {/* Metrics summary cards */}
          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(180px, 1fr))', gap: 12, marginBottom: 16 }}>
            {[
              { label: 'Members', value: fmt(m.total_members), color: '#2563eb' },
              { label: 'Leads', value: fmt(m.leads_generated), color: '#d97706' },
              { label: 'Converted', value: fmt(m.converted), color: '#059669' },
              { label: 'Revenue', value: fmtRp(m.revenue), color: '#7c3aed' },
              { label: 'Cost', value: fmtRp(m.cost), color: '#dc2626' },
              { label: 'CPL', value: fmtRp(m.cpl), color: '#0891b2' },
              { label: 'CPA', value: fmtRp(m.cpa), color: '#db2777' },
              { label: 'ROI', value: `${(m.roi || 0).toFixed(1)}%`, color: '#65a30d' },
            ].map(c => (
              <div key={c.label} className="erp-card" style={{ padding: 14 }}>
                <div style={{ fontSize: 10.5, fontWeight: 700, color: '#64748b' }}>{c.label}</div>
                <div style={{ fontSize: 18, fontWeight: 800, color: c.color }} className="dark-keep-color">{c.value}</div>
              </div>
            ))}
          </div>

          {/* Tabs */}
          <div style={{ display: 'flex', gap: 4, marginBottom: 0, borderBottom: '1px solid var(--erp-border, #e2e8f0)' }}>
            {[
              { key: 'overview', label: 'Overview' },
              { key: 'members', label: `Members (${members.length})` },
              { key: 'metrics', label: 'Metrics Detail' },
            ].map(t => (
              <button key={t.key} onClick={() => setTab(t.key as any)}
                style={{
                  display: 'inline-flex', alignItems: 'center', gap: 6, padding: '10px 14px', whiteSpace: 'nowrap',
                  fontSize: 12.5, fontWeight: 700, cursor: 'pointer', border: 'none', background: 'none',
                  color: tab === t.key ? 'var(--erp-brand, #2563eb)' : '#64748b',
                  borderBottom: tab === t.key ? '2px solid var(--erp-brand, #2563eb)' : '2px solid transparent',
                }}>
                {t.label}
              </button>
            ))}
          </div>

          <div className="erp-card" style={{ padding: 20, borderTopLeftRadius: 0 }}>
            {tab === 'overview' && (
              <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(220px, 1fr))', gap: 16 }}>
                {[
                  ['Nama', campaign.name],
                  ['Tipe', campaign.type],
                  ['Status', campaign.status],
                  ['Start', fmtDate(campaign.start_date)],
                  ['End', fmtDate(campaign.end_date)],
                  ['Budget', fmtRp(campaign.budget)],
                  ['Actual Cost', fmtRp(campaign.actual_cost)],
                  ['Owner', campaign.owner_name || '-'],
                  ['Target Audience', campaign.target_audience ? JSON.stringify(campaign.target_audience) : '-'],
                ].map(([label, value]) => (
                  <div key={label} className="erp-field">
                    <label className="erp-label">{label}</label>
                    <div style={{ fontSize: 13, fontWeight: 600 }}>{value}</div>
                  </div>
                ))}
                {campaign.description && (
                  <div className="erp-field" style={{ gridColumn: '1 / -1' }}>
                    <label className="erp-label">Deskripsi</label>
                    <div style={{ fontSize: 13, lineHeight: 1.6, whiteSpace: 'pre-wrap' }}>{campaign.description}</div>
                  </div>
                )}
              </div>
            )}

            {tab === 'members' && (
              <div>
                <div style={{ display: 'flex', gap: 10, marginBottom: 12, flexWrap: 'wrap', alignItems: 'center' }}>
                  <select className="erp-select" style={{ width: 160 }} value={memberStatusFilter} onChange={e => setMemberStatusFilter(e.target.value)}>
                    <option value="">Semua Status</option>
                    <option value="sent">Sent</option>
                    <option value="opened">Opened</option>
                    <option value="responded">Responded</option>
                    <option value="converted">Converted</option>
                  </select>
                  <span style={{ fontSize: 11, color: '#64748b' }}>{filteredMembers.length} members</span>
                </div>
                {filteredMembers.length === 0 ? (
                  <div style={{ textAlign: 'center', color: '#94a3b8', padding: 24 }}>Belum ada member</div>
                ) : (
                  <div style={{ overflowX: 'auto' }}>
                    <table className="erp-table">
                      <thead>
                        <tr><th>Contact / Lead</th><th>Status</th><th>Joined</th><th>Aksi</th></tr>
                      </thead>
                      <tbody>
                        {filteredMembers.map(mem => (
                          <tr key={mem.id}>
                            <td style={{ fontWeight: 700 }}>{mem.contact_name || mem.lead_name || '-'}</td>
                            <td>
                              <span style={{ padding: '2px 8px', borderRadius: 10, fontSize: 10, fontWeight: 700, background: mem.status === 'converted' ? '#d1fae5' : mem.status === 'responded' ? '#fef3c7' : '#f1f5f9', color: mem.status === 'converted' ? '#059669' : mem.status === 'responded' ? '#b45309' : '#475569' }}>
                                {mem.status}
                              </span>
                            </td>
                            <td style={{ fontSize: 12 }}>{fmtDate(mem.created_at)}</td>
                            <td>
                              <select className="erp-select" style={{ width: 130 }} value={mem.status} onChange={e => updateMemberStatus(mem.id, e.target.value)}>
                                <option value="sent">Sent</option>
                                <option value="opened">Opened</option>
                                <option value="responded">Responded</option>
                                <option value="converted">Converted</option>
                              </select>
                            </td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                )}
              </div>
            )}

            {tab === 'metrics' && (
              <div style={{ display: 'flex', flexDirection: 'column', gap: 16 }}>
                {!campaign.metrics ? (
                  <div style={{ textAlign: 'center', color: '#94a3b8', padding: 24 }}>Klik tombol "Hitung Metrics" untuk melihat detail.</div>
                ) : (
                  <>
                    <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(280px, 1fr))', gap: 16 }}>
                      <div style={{ height: 260 }}><Doughnut data={statusChart} options={{ responsive: true, maintainAspectRatio: false, plugins: { legend: { labels: { color: '#94a3b8', boxWidth: 10, font: { size: 11 } } } } }} /></div>
                      <div style={{ height: 260 }}><Bar data={roiData} options={CHART_DEFAULTS} /></div>
                    </div>
                    <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(200px, 1fr))', gap: 12 }}>
                      {[
                        ['Open Rate', `${m.open_rate || 0}%`],
                        ['Response Rate', `${m.response_rate || 0}%`],
                        ['Conversion Rate', `${m.conversion_rate || 0}%`],
                        ['Leads Generated', fmt(m.leads_generated)],
                        ['Opportunities', fmt(m.opportunities_created)],
                        ['CPL', fmtRp(m.cpl)],
                        ['CPA', fmtRp(m.cpa)],
                        ['ROI', `${(m.roi || 0).toFixed(1)}%`],
                      ].map(([label, value]) => (
                        <div key={label} className="erp-card" style={{ padding: 14 }}>
                          <div style={{ fontSize: 10.5, fontWeight: 700, color: '#64748b' }}>{label}</div>
                          <div style={{ fontSize: 16, fontWeight: 800 }}>{value}</div>
                        </div>
                      ))}
                    </div>
                  </>
                )}
              </div>
            )}
          </div>
        </div>

        {/* Sidebar */}
        <div style={{ width: 260, flexShrink: 0 }}>
          <div className="erp-card" style={{ padding: 16 }}>
            <div style={{ fontSize: 11.5, fontWeight: 800, color: '#64748b', marginBottom: 10, textTransform: 'uppercase' }}>Quick Stats</div>
            <div style={{ display: 'flex', flexDirection: 'column', gap: 8, fontSize: 13 }}>
              <div style={{ display: 'flex', justifyContent: 'space-between' }}><span style={{ color: '#64748b' }}>Total Members</span><b>{fmt(m.total_members)}</b></div>
              <div style={{ display: 'flex', justifyContent: 'space-between' }}><span style={{ color: '#64748b' }}>Sent</span><b>{fmt(m.sent)}</b></div>
              <div style={{ display: 'flex', justifyContent: 'space-between' }}><span style={{ color: '#64748b' }}>Opened</span><b>{fmt(m.opened)}</b></div>
              <div style={{ display: 'flex', justifyContent: 'space-between' }}><span style={{ color: '#64748b' }}>Responded</span><b>{fmt(m.responded)}</b></div>
              <div style={{ display: 'flex', justifyContent: 'space-between' }}><span style={{ color: '#64748b' }}>Converted</span><b>{fmt(m.converted)}</b></div>
              <hr style={{ border: 'none', borderTop: '1px solid var(--erp-border, #e2e8f0)' }} />
              <div style={{ display: 'flex', justifyContent: 'space-between' }}><span style={{ color: '#64748b' }}>Budget</span><b>{fmtRp(campaign.budget)}</b></div>
              <div style={{ display: 'flex', justifyContent: 'space-between' }}><span style={{ color: '#64748b' }}>Actual Cost</span><b>{fmtRp(campaign.actual_cost)}</b></div>
            </div>
          </div>
        </div>
      </div>
</div>
  );
}

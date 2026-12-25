'use client';

import React, { useState, useEffect, useCallback } from 'react';
import Link from 'next/link';
import { api } from '@/lib/api';
import { usePerm } from '@/components/PermissionGate';
import LoadingOverlay from '@/components/LoadingOverlay';
import {
  Briefcase, DollarSign, Clock, CheckCircle2, TrendingUp,
  AlertCircle, ArrowUpRight, ArrowDownRight, BarChart3, ChevronRight,
  PieChart, Calendar, RefreshCw, FileText, ArrowRight,
  Layers, Sparkles, Building2, UserCheck, CheckCircle, Target, Wallet,
  Loader2, X, Check
} from 'lucide-react';

const fmt = (n: number) => new Intl.NumberFormat('id-ID').format(n || 0);
const fmtRp = (n: number) => `Rp ${fmt(n)}`;
const fmtK = (n: number) => {
  if (Math.abs(n) >= 1e12) return `Rp ${(n / 1e12).toFixed(1)}T`;
  if (Math.abs(n) >= 1e9) return `Rp ${(n / 1e9).toFixed(1)}M`;
  if (Math.abs(n) >= 1e6) return `Rp ${(n / 1e6).toFixed(0)}jt`;
  return `Rp ${fmt(n)}`;
};
const fmtPct = (n: number) => `${(n || 0).toFixed(1)}%`;

const COLORS = {
  blue: '#2563eb', blueLight: '#eff6ff',
  green: '#16a34a', greenLight: '#f0fdf4',
  purple: '#7c3aed', purpleLight: '#f5f3ff',
  amber: '#d97706', amberLight: '#fffbeb',
  red: '#ef4444', redLight: '#fef2f2',
  cyan: '#0891b2', cyanLight: '#ecfeff',
  indigo: '#4f46e5', indigoLight: '#eef2ff',
  slate: '#475569', slateLight: '#f8fafc',
};

interface DashboardData {
  active_projects: number; total_projects: number;
  total_contract_value: number; total_revenue_recognized: number;
  total_billed: number; total_received: number;
  total_cost: number; total_margin: number; total_hours: number;
  status_distribution: Record<string, number>;
  billing_method_distribution: Record<string, number>;
  top_projects: Array<{
    id: string; project_code: string; project_name: string;
    customer_name: string; revenue: number; cost: number;
    contract_value: number; progress_percent: number;
    margin: number; margin_percent: number; status: string;
  }>;
  upcoming_milestones: Array<{
    id: string; milestone_name: string; target_date: string;
    project_id: string; project_code: string; project_name: string;
    billing_amount: number; billing_percent: number; status: string;
  }>;
  recent_recognitions: Array<{
    id: string; project_code: string; project_name: string;
    recognition_date: string; period_description: string;
    revenue_this_period: number; status: string;
  }>;
  recent_invoices: Array<{
    id: string; invoice_number: string; project_code: string;
    project_name: string; invoice_date: string; total_amount: number; status: string;
  }>;
}

function getStatusChipStyle(status: string) {
  switch (status) {
    case 'Active': return { background: COLORS.blueLight, color: COLORS.blue };
    case 'Completed': return { background: COLORS.greenLight, color: COLORS.green };
    case 'Planning': return { background: COLORS.purpleLight, color: COLORS.purple };
    case 'OnHold': return { background: COLORS.amberLight, color: COLORS.amber };
    case 'Cancelled': return { background: COLORS.redLight, color: COLORS.red };
    default: return { background: '#f1f5f9', color: '#475569' };
  }
}

function KPICard({ icon, label, value, sub, color, bg }: {
  icon: React.ReactNode; label: string; value: string; sub: string;
  color: string; bg: string;
}) {
  return (
    <div className="erp-card" style={{ padding: 14, display: 'flex', flexDirection: 'column', justifyContent: 'space-between', gap: 10 }}>
      <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
        <div style={{ width: 34, height: 34, borderRadius: 8, background: bg, display: 'flex', alignItems: 'center', justifyContent: 'center', color }}>{icon}</div>
      </div>
      <div>
        <div style={{ fontSize: 11, fontWeight: 600, color: '#94a3b8', textTransform: 'uppercase', letterSpacing: '0.4px', marginBottom: 2 }}>{label}</div>
        <div style={{ fontSize: 16, fontWeight: 800, fontFamily: 'monospace', color: 'var(--text-main)' }}>{value}</div>
        <div style={{ fontSize: 10, color: '#64748b', marginTop: 3 }}>{sub}</div>
      </div>
    </div>
  );
}

export default function ProjectDashboardPage() {
  const { canRead } = usePerm('/project/dashboard');

  const [data, setData] = useState<DashboardData | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [lastRefresh, setLastRefresh] = useState<Date>(new Date());
  const [timeFilter, setTimeFilter] = useState<'mtd' | 'qtd' | 'ytd' | 'custom'>('mtd');
  const [customStartDate, setCustomStartDate] = useState('2026-11-01');
  const [customEndDate, setCustomEndDate] = useState('2026-11-23');

  const fetchDashboard = useCallback(async (isAuto = false) => {
    if (!isAuto) setLoading(true);
    setError(null);
    try {
      const res = await api.get('/project/dashboard');
      if (res.success && res.data) { setData(res.data); setLastRefresh(new Date()); }
      else { setError('Gagal memuat data dashboard'); }
    } catch (err: any) {
      console.error(err);
      setError(err.message || 'Terjadi kesalahan');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => { fetchDashboard(); }, [fetchDashboard]);

  const marginPct = data && data.total_revenue_recognized > 0
    ? ((data.total_margin / data.total_revenue_recognized) * 100).toFixed(1) : '0.0';

  const avgProgress = data && data.top_projects && data.top_projects.length > 0
    ? Math.round(data.top_projects.reduce((acc, p) => acc + (p.progress_percent || 0), 0) / data.top_projects.length) : 0;

  const unbilledAmount = data ? Math.max(0, data.total_revenue_recognized - data.total_billed) : 0;

  return (
    <div className="erp-page">
      <LoadingOverlay loading={loading} text="Memuat dashboard..." />

      <div className="erp-topbar">
        <div>
          <div className="erp-topbar-title" style={{ fontSize: 18 }}>Dashboard Project Management</div>
          <div className="erp-topbar-sub" style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
            Ringkasan Proyek & Pengakuan Pendapatan PSAK 72
            <span style={{ fontSize: 10, color: '#94a3b8' }}>&bull; Terakhir: {lastRefresh.toLocaleTimeString('id-ID')}</span>
          </div>
        </div>
        <div style={{ display: 'flex', alignItems: 'center', gap: 10, flexWrap: 'wrap' }}>
          <div className="erp-time-filter-group">
            <button
              type="button"
              className={`erp-time-filter-btn ${timeFilter === 'mtd' ? 'active' : ''}`}
              onClick={() => { setTimeFilter('mtd'); fetchDashboard(false); }}
            >
              Bulan Ini
            </button>
            <button
              type="button"
              className={`erp-time-filter-btn ${timeFilter === 'qtd' ? 'active' : ''}`}
              onClick={() => { setTimeFilter('qtd'); fetchDashboard(false); }}
            >
              Kuartal
            </button>
            <button
              type="button"
              className={`erp-time-filter-btn ${timeFilter === 'ytd' ? 'active' : ''}`}
              onClick={() => { setTimeFilter('ytd'); fetchDashboard(false); }}
            >
              Tahun Ini
            </button>
          </div>

          <div className="erp-filter-separator" />

          <div style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
            <input
              className="erp-input"
              type="date"
              value={customStartDate}
              onChange={e => setCustomStartDate(e.target.value)}
              style={{ height: 28, fontSize: 11 }}
              title="Tanggal Mulai"
            />
            <span style={{ fontSize: 11, color: 'var(--text-sub)' }}>–</span>
            <input
              className="erp-input"
              type="date"
              value={customEndDate}
              onChange={e => setCustomEndDate(e.target.value)}
              style={{ height: 28, fontSize: 11 }}
              title="Tanggal Akhir"
            />
            <button
              type="button"
              className="erp-btn-icon-apply"
              style={{ height: 28, width: 28 }}
              onClick={() => {
                setTimeFilter('custom');
                fetchDashboard(false);
              }}
              title="Terapkan Rentang Tanggal"
            >
              <Check size={14} />
            </button>
          </div>
          <button onClick={() => fetchDashboard(false)} disabled={loading} className="erp-btn">
            <span>Refresh</span>
          </button>
          <Link href="/project/revenue" className="erp-btn" style={{ background: COLORS.greenLight, color: COLORS.green, border: `1px solid ${COLORS.green}30` }}>
            <span>PSAK 72</span>
          </Link>
          <Link href="/project/list" className="erp-btn erp-btn-primary">
            <span>Daftar Proyek</span>
          </Link>
        </div>
      </div>

      <div className="erp-scroll">
        {loading && !data ? (
          <div className="erp-empty" style={{ padding: 60, textAlign: 'center' }}>
            <Loader2 size={32} className="erp-spin" style={{ color: COLORS.blue, margin: '0 auto 8px', display: 'block' }} />
            <p style={{ fontSize: 13, color: '#64748b' }}>Memuat data analisis proyek...</p>
          </div>
        ) : error ? (
          <div className="erp-card" style={{ padding: 32, textAlign: 'center', maxWidth: 420, margin: '40px auto' }}>
            <AlertCircle size={36} style={{ color: COLORS.red, margin: '0 auto 12px' }} />
            <div style={{ fontSize: 15, fontWeight: 700, color: COLORS.red, marginBottom: 4 }}>Gagal Memuat Dashboard</div>
            <p style={{ fontSize: 12, color: '#64748b', marginBottom: 16 }}>{error}</p>
            <button onClick={() => fetchDashboard(false)} className="erp-btn erp-btn-primary" style={{ margin: '0 auto' }}>Coba Muat Ulang</button>
          </div>
        ) : data ? (
          <div style={{ display: 'flex', flexDirection: 'column', gap: 20 }}>
            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(160px, 1fr))', gap: 12 }}>
              <KPICard icon={<DollarSign size={18} />} label="Total Kontrak" value={fmtK(data.total_contract_value)} sub={`${data.total_projects} Proyek (${data.active_projects} Aktif)`} color={COLORS.blue} bg={COLORS.blueLight} />
              <KPICard icon={<TrendingUp size={18} />} label="Revenue PSAK 72" value={fmtK(data.total_revenue_recognized)} sub={`Ditagih: ${fmtK(data.total_billed)}`} color={COLORS.green} bg={COLORS.greenLight} />
              <KPICard icon={<PieChart size={18} />} label="Biaya Aktual" value={fmtK(data.total_cost)} sub={`Total Jam: ${data.total_hours} Jam`} color={COLORS.amber} bg={COLORS.amberLight} />
              <KPICard icon={<BarChart3 size={18} />} label="Gross Margin" value={fmtK(data.total_margin)} sub={`Rasio Margin: ${marginPct}%`} color={COLORS.purple} bg={COLORS.purpleLight} />
              <KPICard icon={<Layers size={18} />} label="Unbilled AR" value={fmtK(unbilledAmount)} sub="Siap Ditagihkan" color={COLORS.cyan} bg={COLORS.cyanLight} />
              <KPICard icon={<Clock size={18} />} label="Rata-rata Progres" value={`${avgProgress}%`} sub="Penyelesaian Fisik" color={COLORS.indigo} bg={COLORS.indigoLight} />
            </div>

            <div style={{ display: 'grid', gridTemplateColumns: '2fr 1fr', gap: 16 }}>
              <div className="erp-card" style={{ display: 'flex', flexDirection: 'column' }}>
                <div className="erp-card-header" style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                  <div className="erp-card-label"><BarChart3 size={15} style={{ color: COLORS.blue }} /><span>Performa & Progres Proyek Teratas</span></div>
                  <Link href="/project/list" style={{ fontSize: 12, fontWeight: 600, color: COLORS.blue, display: 'flex', alignItems: 'center', gap: 4 }}>
                    Lihat Semua ({data.total_projects}) <ArrowRight size={12} />
                  </Link>
                </div>
                <div style={{ padding: 16, display: 'flex', flexDirection: 'column', gap: 12, flex: 1 }}>
                  {data.top_projects && data.top_projects.length > 0 ? (
                    data.top_projects.map((proj) => (
                      <div key={proj.id} style={{ padding: '12px 16px', borderRadius: 8, border: '1px solid var(--border)', background: 'var(--bg-surface)', display: 'flex', flexDirection: 'column', gap: 8 }}>
                        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', gap: 10 }}>
                          <div>
                            <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                              <Link href={`/project/list/${proj.id}`} style={{ fontWeight: 700, fontSize: 13, color: 'var(--text-main)' }}>{proj.project_name}</Link>
                              <span className="chip" style={getStatusChipStyle(proj.status)}>{proj.status}</span>
                            </div>
                            <div style={{ fontSize: 11, color: '#64748b', marginTop: 2 }}>
                              <span style={{ fontFamily: 'monospace', fontWeight: 600, color: COLORS.blue }}>{proj.project_code}</span>
                              {' &bull; '}Klien: {proj.customer_name || '-'}
                            </div>
                          </div>
                          <div style={{ textAlign: 'right', fontSize: 11 }}>
                            <div style={{ color: '#64748b' }}>Kontrak: <strong style={{ color: 'var(--text-main)' }}>{fmtRp(proj.contract_value)}</strong></div>
                            <div style={{ fontWeight: 700, color: proj.margin >= 0 ? COLORS.green : COLORS.red }}>
                              Margin: {fmtRp(proj.margin)} ({proj.margin_percent}%)
                            </div>
                          </div>
                        </div>
                        <div style={{ paddingTop: 6, borderTop: '1px solid var(--border-subtle, #f1f5f9)' }}>
                          <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: 11, marginBottom: 4 }}>
                            <span style={{ color: '#475569' }}>Progres: <strong style={{ color: COLORS.blue }}>{proj.progress_percent}%</strong></span>
                            <span style={{ color: '#64748b' }}>Rev: <strong style={{ color: COLORS.green }}>{fmtK(proj.revenue)}</strong> {' | '}Biaya: <strong style={{ color: COLORS.amber }}>{fmtK(proj.cost)}</strong></span>
                          </div>
                          <div style={{ width: '100%', height: 6, borderRadius: 3, background: '#e2e8f0', overflow: 'hidden' }}>
                            <div style={{ width: `${Math.min(100, Math.max(0, proj.progress_percent))}%`, height: '100%', background: COLORS.blue, borderRadius: 3, transition: 'width 0.3s' }} />
                          </div>
                        </div>
                      </div>
                    ))
                  ) : (
                    <div className="erp-empty" style={{ padding: 32, textAlign: 'center' }}>
                      <Briefcase size={28} style={{ color: '#94a3b8', margin: '0 auto 4px' }} /><p style={{ fontSize: 12, color: '#94a3b8' }}>Belum ada proyek terdaftar</p>
                    </div>
                  )}
                </div>
              </div>

              <div style={{ display: 'flex', flexDirection: 'column', gap: 16 }}>
                <div className="erp-card">
                  <div className="erp-card-header"><div className="erp-card-label"><PieChart size={15} style={{ color: COLORS.purple }} /><span>Distribusi Status Proyek</span></div></div>
                  <div style={{ padding: 16, display: 'flex', flexDirection: 'column', gap: 10 }}>
                    {Object.entries(data.status_distribution || {}).map(([st, count]) => {
                      const pct = data.total_projects > 0 ? Math.round((count / data.total_projects) * 100) : 0;
                      return (
                        <div key={st} style={{ display: 'flex', flexDirection: 'column', gap: 4 }}>
                          <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: 11, fontWeight: 600 }}>
                            <div style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
                              <span className="chip" style={getStatusChipStyle(st)}>{st}</span>
                              <span style={{ color: '#64748b', fontWeight: 400 }}>({count} Proyek)</span>
                            </div>
                            <span style={{ color: 'var(--text-main)' }}>{pct}%</span>
                          </div>
                          <div style={{ width: '100%', height: 6, borderRadius: 3, background: '#e2e8f0', overflow: 'hidden' }}>
                            <div style={{ width: `${pct}%`, height: '100%', background: st === 'Completed' ? COLORS.green : st === 'Active' ? COLORS.blue : st === 'Planning' ? COLORS.purple : COLORS.amber, borderRadius: 3 }} />
                          </div>
                        </div>
                      );
                    })}
                  </div>
                </div>

                <div className="erp-card">
                  <div className="erp-card-header"><div className="erp-card-label"><Layers size={15} style={{ color: COLORS.indigo }} /><span>Metode Penagihan</span></div></div>
                  <div style={{ padding: 16, display: 'flex', flexDirection: 'column', gap: 8 }}>
                    {Object.entries(data.billing_method_distribution || {}).map(([method, count]) => (
                      <div key={method} style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', padding: '6px 0', borderBottom: '1px solid var(--border-subtle, #f1f5f9)', fontSize: 12 }}>
                        <span style={{ textTransform: 'capitalize', fontWeight: 600, color: 'var(--text-main)' }}>{method.replace(/_/g, ' ')}</span>
                        <span style={{ fontFamily: 'monospace', fontWeight: 700, fontSize: 11, padding: '2px 8px', borderRadius: 6, background: '#f1f5f9', color: '#334155' }}>{count} Kontrak</span>
                      </div>
                    ))}
                  </div>
                </div>
              </div>
            </div>

            <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 16 }}>
              <div className="erp-card" style={{ display: 'flex', flexDirection: 'column' }}>
                <div className="erp-card-header" style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                  <div className="erp-card-label"><Calendar size={15} style={{ color: COLORS.amber }} /><span>Milestone Siap / Menunggu Tagih</span></div>
                  <Link href="/project/billing" style={{ fontSize: 11, fontWeight: 600, color: COLORS.blue, display: 'flex', alignItems: 'center', gap: 2 }}>
                    Billing <ArrowRight size={11} />
                  </Link>
                </div>
                <div style={{ padding: 16, display: 'flex', flexDirection: 'column', gap: 10, flex: 1 }}>
                  {data.upcoming_milestones && data.upcoming_milestones.length > 0 ? (
                    data.upcoming_milestones.map((m) => (
                      <div key={m.id} style={{ padding: '10px 14px', borderRadius: 8, border: '1px solid var(--border)', background: 'var(--bg-surface)', display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', gap: 8 }}>
                        <div>
                          <div style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
                            <span style={{ fontWeight: 700, fontSize: 12, color: 'var(--text-main)' }}>{m.milestone_name}</span>
                            <span className="chip" style={{ background: m.status === 'Reached' ? COLORS.greenLight : COLORS.amberLight, color: m.status === 'Reached' ? COLORS.green : COLORS.amber, fontSize: 10 }}>{m.status}</span>
                          </div>
                          <div style={{ fontSize: 11, color: '#64748b', marginTop: 2 }}>
                            <span style={{ fontFamily: 'monospace', color: COLORS.blue }}>{m.project_code}</span> &bull; {m.project_name}
                          </div>
                          <div style={{ fontSize: 10, color: '#94a3b8', marginTop: 2 }}>Target: {m.target_date || 'Belum diatur'}</div>
                        </div>
                        <div style={{ textAlign: 'right' }}>
                          <div style={{ fontWeight: 700, fontSize: 12, color: COLORS.blue }}>{fmtRp(m.billing_amount)}</div>
                          <div style={{ fontSize: 10, color: '#64748b', marginTop: 2 }}>Bobot: {m.billing_percent}%</div>
                          <Link href={`/project/list/${m.project_id}?tab=milestones`} style={{ fontSize: 11, color: COLORS.blue, fontWeight: 600, display: 'inline-flex', alignItems: 'center', gap: 2, marginTop: 4 }}>
                            Detail <ChevronRight size={11} />
                          </Link>
                        </div>
                      </div>
                    ))
                  ) : (
                    <div className="erp-empty" style={{ padding: 24, textAlign: 'center' }}>
                      <Calendar size={24} style={{ color: '#94a3b8', margin: '0 auto 4px' }} /><p style={{ fontSize: 12, color: '#94a3b8' }}>Tidak ada milestone pending</p>
                    </div>
                  )}
                </div>
              </div>

              <div className="erp-card" style={{ display: 'flex', flexDirection: 'column' }}>
                <div className="erp-card-header" style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                  <div className="erp-card-label"><FileText size={15} style={{ color: COLORS.green }} /><span>Riwayat Finansial & PSAK 72</span></div>
                  <Link href="/project/reports/profitability" style={{ fontSize: 11, fontWeight: 600, color: COLORS.blue, display: 'flex', alignItems: 'center', gap: 2 }}>
                    Laporan <ArrowRight size={11} />
                  </Link>
                </div>
                <div style={{ padding: 16, display: 'flex', flexDirection: 'column', gap: 12, flex: 1 }}>
                  <div>
                    <div style={{ fontSize: 10, fontWeight: 700, textTransform: 'uppercase', letterSpacing: '0.5px', color: '#94a3b8', marginBottom: 6 }}>Pengakuan Pendapatan Terakhir</div>
                    {data.recent_recognitions && data.recent_recognitions.length > 0 ? (
                      <div style={{ display: 'flex', flexDirection: 'column', gap: 6 }}>
                        {data.recent_recognitions.slice(0, 3).map((r) => (
                          <div key={r.id} style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', padding: '8px 12px', borderRadius: 6, background: COLORS.greenLight, border: `1px solid ${COLORS.green}20`, fontSize: 11 }}>
                            <div>
                              <div style={{ fontWeight: 700, color: '#1e293b' }}>{r.project_name}</div>
                              <div style={{ fontSize: 10, color: '#64748b' }}>{r.period_description} &bull; {r.recognition_date}</div>
                            </div>
                            <div style={{ textAlign: 'right' }}>
                              <div style={{ fontWeight: 700, color: COLORS.green, fontFamily: 'monospace' }}>+{fmtRp(r.revenue_this_period)}</div>
                              <span className="chip chip-success" style={{ fontSize: 9 }}>{r.status}</span>
                            </div>
                          </div>
                        ))}
                      </div>
                    ) : (
                      <p style={{ fontSize: 11, color: '#94a3b8', fontStyle: 'italic' }}>Belum ada jurnal pengakuan</p>
                    )}
                  </div>
                  <div style={{ paddingTop: 8, borderTop: '1px solid var(--border-subtle, #f1f5f9)' }}>
                    <div style={{ fontSize: 10, fontWeight: 700, textTransform: 'uppercase', letterSpacing: '0.5px', color: '#94a3b8', marginBottom: 6 }}>Faktur & Invoice</div>
                    {data.recent_invoices && data.recent_invoices.length > 0 ? (
                      <div style={{ display: 'flex', flexDirection: 'column', gap: 6 }}>
                        {data.recent_invoices.slice(0, 3).map((inv) => (
                          <div key={inv.id} style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', padding: '8px 12px', borderRadius: 6, background: '#f8fafc', border: '1px solid #e2e8f0', fontSize: 11 }}>
                            <div>
                              <div style={{ fontWeight: 700, fontFamily: 'monospace', color: COLORS.blue }}>{inv.invoice_number}</div>
                              <div style={{ fontSize: 10, color: '#64748b' }}>{inv.project_name} &bull; {inv.invoice_date}</div>
                            </div>
                            <div style={{ textAlign: 'right' }}>
                              <div style={{ fontWeight: 700, color: '#0f172a', fontFamily: 'monospace' }}>{fmtRp(inv.total_amount)}</div>
                              <span className="chip" style={{ fontSize: 9, background: inv.status === 'Paid' ? COLORS.greenLight : COLORS.blueLight, color: inv.status === 'Paid' ? COLORS.green : COLORS.blue }}>{inv.status}</span>
                            </div>
                          </div>
                        ))}
                      </div>
                    ) : (
                      <p style={{ fontSize: 11, color: '#94a3b8', fontStyle: 'italic' }}>Belum ada invoice</p>
                    )}
                  </div>
                </div>
              </div>
            </div>
          </div>
        ) : null}
      </div>
    </div>
  );
}

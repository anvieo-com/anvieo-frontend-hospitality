'use client';
import { useState, useEffect, useCallback } from 'react';
import { api } from '@/lib/api';
import LoadingOverlay from '@/components/LoadingOverlay';
import { Users, Briefcase, Target, GraduationCap, UserPlus, GitBranch, RefreshCw, CheckCircle, AlertCircle, BarChart3, Check } from 'lucide-react';

export default function HCMDashboardPage() {
  const [loading, setLoading] = useState(true);
  const [summary, setSummary] = useState<any>(null);
  const [funnel, setFunnel] = useState<any[]>([]);
  const [kpiDist, setKpiDist] = useState<any[]>([]);
  const [compRadar, setCompRadar] = useState<any[]>([]);
  const [trainTrend, setTrainTrend] = useState<any[]>([]);
  const [deptHead, setDeptHead] = useState<any[]>([]);
  const [skillGap, setSkillGap] = useState<any[]>([]);
  const [activities, setActivities] = useState<any>(null);
  const [timeFilter, setTimeFilter] = useState<'today' | 'mtd' | 'ytd' | 'custom'>('today');
  const [customStartDate, setCustomStartDate] = useState('2026-11-01');
  const [customEndDate, setCustomEndDate] = useState('2026-11-23');
  const [toast, setToast] = useState<{ msg: string; ok: boolean } | null>(null);
  const notify = (msg: string, ok = true) => { setToast({ msg, ok }); setTimeout(() => setToast(null), 3500); };

  const fetchData = useCallback(async () => {
    setLoading(true);
    try {
      const [sRes, aRes, fRes, kRes, crRes, dRes, sgRes, ttRes] = await Promise.all([
        api.get('/hcm/dashboard/summary'),
        api.get('/hcm/dashboard/activities'),
        api.get('/hcm/dashboard/charts/recruitment-funnel'),
        api.get('/hcm/dashboard/charts/kpi-distribution'),
        api.get('/hcm/dashboard/charts/competency-radar'),
        api.get('/hcm/dashboard/charts/department-headcount'),
        api.get('/hcm/dashboard/charts/skill-gap'),
        api.get('/hcm/dashboard/charts/training-trend'),
      ]);
      setSummary(sRes.data);
      setActivities(aRes.data);
      setFunnel(fRes.data || []);
      setKpiDist(kRes.data || []);
      setCompRadar(crRes.data || []);
      setDeptHead(dRes.data || []);
      setSkillGap(sgRes.data || []);
      setTrainTrend(ttRes.data || []);
    } catch { } finally { setLoading(false); }
  }, []);

  useEffect(() => { fetchData(); }, [fetchData]);

  const handleRefresh = async () => {
    try { await api.post('/hcm/dashboard/refresh-views'); await fetchData(); notify('Dashboard refreshed'); } catch { notify('Gagal refresh', false); }
  };

  const cards = summary ? [
    { label: 'Karyawan Aktif', value: summary.total_employees ?? 0, icon: Users, color: '#2563eb' },
    { label: 'Vacancy Aktif', value: summary.active_vacancies ?? 0, icon: Briefcase, color: '#7c3aed' },
    { label: 'Avg KPI Achievement', value: `${summary.avg_kpi_achievement ?? 0}%`, icon: Target, color: '#059669' },
    { label: 'Training Completion', value: `${summary.training_completion_rate ?? 0}%`, icon: GraduationCap, color: '#d97706' },
    { label: 'Pending Onboarding', value: summary.pending_onboarding ?? 0, icon: UserPlus, color: '#dc2626' },
    { label: 'Open Pipeline', value: summary.open_pipeline_candidates ?? 0, icon: GitBranch, color: '#0891b2' },
  ] : [];

  const funnelMax = funnel.length > 0 ? Math.max(...funnel.map(f => f.count), 1) : 1;
  const deptMax = deptHead.length > 0 ? Math.max(...deptHead.map(d => d.count), 1) : 1;
  const skillMax = skillGap.length > 0 ? Math.max(...skillGap.map(s => s.avg_gap), 1) : 1;
  const gradeColors: Record<string, string> = { A: '#16a34a', B: '#2563eb', C: '#d97706', D: '#ea580c', E: '#dc2626' };

  return (
    <div className="erp-page">
      <LoadingOverlay loading={loading} />
      {toast && <div className={`erp-toast ${toast.ok ? 'success' : 'error'}`} style={{ position: 'fixed', top: 20, right: 20, zIndex: 9999 }}>{toast.ok ? <CheckCircle size={14} /> : <AlertCircle size={14} />} {toast.msg}</div>}

      <div className="erp-topbar">
        <div>
          <div className="erp-topbar-title">Dashboard HCM</div>
          <div className="erp-topbar-sub">Ringkasan Human Capital & Kinerja SDM</div>
        </div>
        <div style={{ display: 'flex', alignItems: 'center', gap: 10, flexWrap: 'wrap' }}>
          <div className="erp-time-filter-group">
            <button
              type="button"
              className={`erp-time-filter-btn ${timeFilter === 'today' ? 'active' : ''}`}
              onClick={() => { setTimeFilter('today'); notify('Filter waktu: Hari Ini'); fetchData(); }}
            >
              Hari Ini
            </button>
            <button
              type="button"
              className={`erp-time-filter-btn ${timeFilter === 'mtd' ? 'active' : ''}`}
              onClick={() => { setTimeFilter('mtd'); notify('Filter waktu: Bulan Ini'); fetchData(); }}
            >
              Bulan Ini
            </button>
            <button
              type="button"
              className={`erp-time-filter-btn ${timeFilter === 'ytd' ? 'active' : ''}`}
              onClick={() => { setTimeFilter('ytd'); notify('Filter waktu: Tahun Ini'); fetchData(); }}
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
                fetchData();
                notify(`Filter rentang diterapkan: ${customStartDate} s/d ${customEndDate}`);
              }}
              title="Terapkan Rentang Tanggal"
            >
              <Check size={14} />
            </button>
          </div>
          <button type="button" className="erp-btn" onClick={handleRefresh}>
            Refresh
          </button>
        </div>
      </div>

      <div className="erp-scroll">
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(180px, 1fr))', gap: 10, marginBottom: 14 }}>
          {cards.map((c, i) => {
            const Icon = c.icon;
            return (
              <div key={i} className="erp-card" style={{ padding: 14, display: 'flex', alignItems: 'center', gap: 10 }}>
                <div style={{ width: 36, height: 36, borderRadius: 8, background: `${c.color}18`, display: 'flex', alignItems: 'center', justifyContent: 'center', color: c.color }}><Icon size={18} /></div>
                <div>
                  <div style={{ fontSize: 10, color: 'var(--text-faint)' }}>{c.label}</div>
                  <div style={{ fontSize: 18, fontWeight: 800 }}>{c.value}</div>
                </div>
              </div>
            );
          })}
        </div>

        <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 10, marginBottom: 14 }}>
          <div className="erp-card" style={{ padding: 14 }}>
            <div style={{ fontWeight: 700, fontSize: 12, marginBottom: 10 }}>Recruitment Funnel</div>
            {funnel.map((f, i) => (
              <div key={i} style={{ display: 'flex', alignItems: 'center', gap: 8, marginBottom: 6 }}>
                <span style={{ width: 80, fontSize: 11, textTransform: 'capitalize' }}>{f.stage}</span>
                <div style={{ flex: 1, background: 'var(--border)', borderRadius: 3, height: 16 }}><div style={{ width: `${(f.count / funnelMax) * 100}%`, background: '#2563eb', borderRadius: 3, height: 16, minWidth: 2 }} /></div>
                <span style={{ width: 36, textAlign: 'right', fontSize: 11, fontWeight: 700 }}>{f.count}</span>
              </div>
            ))}
          </div>

          <div className="erp-card" style={{ padding: 14 }}>
            <div style={{ fontWeight: 700, fontSize: 12, marginBottom: 10 }}>KPI Grade Distribution</div>
            <div style={{ display: 'flex', gap: 6, flexWrap: 'wrap' }}>
              {kpiDist.map((k, i) => {
                const total = kpiDist.reduce((s, x) => s + x.count, 0);
                return (
                  <div key={i} style={{ flex: '1 1 60px', textAlign: 'center', padding: 10, borderRadius: 8, background: `${gradeColors[k.grade] || '#888'}12`, border: `1px solid ${gradeColors[k.grade] || '#888'}30` }}>
                    <div style={{ fontSize: 20, fontWeight: 800, color: gradeColors[k.grade] }}>{k.grade}</div>
                    <div style={{ fontSize: 14, fontWeight: 700 }}>{k.count}</div>
                    <div style={{ fontSize: 9, color: 'var(--text-faint)' }}>{total > 0 ? (k.count / total * 100).toFixed(0) : 0}%</div>
                  </div>
                );
              })}
            </div>
          </div>
        </div>

        <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 10, marginBottom: 14 }}>
          <div className="erp-card" style={{ padding: 14 }}>
            <div style={{ fontWeight: 700, fontSize: 12, marginBottom: 10 }}>Department Headcount</div>
            {deptHead.length === 0 ? <div style={{ textAlign: 'center', padding: 20, color: 'var(--text-faint)', fontSize: 11 }}>Belum ada data</div> : deptHead.slice(0, 8).map((d, i) => (
              <div key={i} style={{ display: 'flex', alignItems: 'center', gap: 8, marginBottom: 6 }}>
                <span style={{ width: 90, fontSize: 11, overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>{d.department}</span>
                <div style={{ flex: 1, background: 'var(--border)', borderRadius: 3, height: 14 }}><div style={{ width: `${(d.count / deptMax) * 100}%`, background: '#059669', borderRadius: 3, height: 14, minWidth: 2 }} /></div>
                <span style={{ width: 28, textAlign: 'right', fontSize: 11, fontWeight: 700 }}>{d.count}</span>
              </div>
            ))}
          </div>

          <div className="erp-card" style={{ padding: 14 }}>
            <div style={{ fontWeight: 700, fontSize: 12, marginBottom: 10 }}>Skill Gap Top 10</div>
            {skillGap.length === 0 ? <div style={{ textAlign: 'center', padding: 20, color: 'var(--text-faint)', fontSize: 11 }}>Belum ada data</div> : skillGap.map((s, i) => (
              <div key={i} style={{ display: 'flex', alignItems: 'center', gap: 8, marginBottom: 6 }}>
                <span style={{ width: 90, fontSize: 11, overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>{s.skill_name}</span>
                <div style={{ flex: 1, background: 'var(--border)', borderRadius: 3, height: 14 }}><div style={{ width: `${(s.avg_gap / skillMax) * 100}%`, background: '#dc2626', borderRadius: 3, height: 14, minWidth: 2 }} /></div>
                <span style={{ width: 28, textAlign: 'right', fontSize: 11, fontWeight: 700 }}>{s.avg_gap}</span>
              </div>
            ))}
          </div>
        </div>

        <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 10, marginBottom: 14 }}>
          <div className="erp-card" style={{ padding: 14 }}>
            <div style={{ fontWeight: 700, fontSize: 12, marginBottom: 10 }}>Competency Radar</div>
            {compRadar.length === 0 ? <div style={{ textAlign: 'center', padding: 20, color: 'var(--text-faint)', fontSize: 11 }}>Belum ada data</div> : compRadar.map((c, i) => (
              <div key={i} style={{ display: 'flex', alignItems: 'center', gap: 8, marginBottom: 6 }}>
                <span style={{ width: 90, fontSize: 11, overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>{c.category}</span>
                <div style={{ flex: 1, background: 'var(--border)', borderRadius: 3, height: 14 }}><div style={{ width: `${(c.score / 5) * 100}%`, background: '#7c3aed', borderRadius: 3, height: 14, minWidth: 2 }} /></div>
                <span style={{ width: 28, textAlign: 'right', fontSize: 11, fontWeight: 700 }}>{c.score}</span>
              </div>
            ))}
          </div>

          <div className="erp-card" style={{ padding: 14 }}>
            <div style={{ fontWeight: 700, fontSize: 12, marginBottom: 10 }}>Training Trend</div>
            {trainTrend.length === 0 ? <div style={{ textAlign: 'center', padding: 20, color: 'var(--text-faint)', fontSize: 11 }}>Belum ada data</div> : (
              <div style={{ display: 'flex', alignItems: 'flex-end', gap: 3, height: 100 }}>
                {trainTrend.map((t, i) => (
                  <div key={i} style={{ flex: 1, display: 'flex', flexDirection: 'column', alignItems: 'center', gap: 2 }}>
                    <span style={{ fontSize: 8, color: 'var(--text-faint)' }}>{t.completion_rate}%</span>
                    <div style={{ width: '100%', background: '#2563eb', borderRadius: 2, height: `${Math.max(t.completion_rate, 2)}%`, minHeight: 2 }} />
                    <span style={{ fontSize: 7, color: 'var(--text-faint)' }}>{t.month?.split(' ')[0]}</span>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>

        {activities && (
          <div className="erp-card" style={{ padding: 14 }}>
            <div style={{ fontWeight: 700, fontSize: 12, marginBottom: 10 }}>Recent Activities</div>
            <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr 1fr 1fr', gap: 10 }}>
              <div>
                <div style={{ fontSize: 10, fontWeight: 600, marginBottom: 6, color: '#7c3aed' }}>Appraisals</div>
                {(activities.recent_appraisals || []).slice(0, 5).map((a: any, i: number) => (
                  <div key={i} style={{ fontSize: 10, padding: '3px 0', borderBottom: '1px solid var(--border)' }}>
                    <span style={{ fontWeight: 700 }}>{a.overall_grade || '-'}</span> <span style={{ color: 'var(--text-faint)' }}>{a.status}</span>
                  </div>
                ))}
              </div>
              <div>
                <div style={{ fontSize: 10, fontWeight: 600, marginBottom: 6, color: '#2563eb' }}>Applicants</div>
                {(activities.recent_applicants || []).slice(0, 5).map((a: any, i: number) => (
                  <div key={i} style={{ fontSize: 10, padding: '3px 0', borderBottom: '1px solid var(--border)' }}>
                    <span style={{ fontWeight: 600 }}>{a.full_name}</span> <span style={{ color: 'var(--text-faint)' }}>{a.current_stage}</span>
                  </div>
                ))}
              </div>
              <div>
                <div style={{ fontSize: 10, fontWeight: 600, marginBottom: 6, color: '#059669' }}>Training Done</div>
                {(activities.recent_training_completions || []).slice(0, 5).map((t: any, i: number) => (
                  <div key={i} style={{ fontSize: 10, padding: '3px 0', borderBottom: '1px solid var(--border)' }}>
                    <span style={{ fontWeight: 600 }}>{t.training_title || '-'}</span>
                  </div>
                ))}
              </div>
              <div>
                <div style={{ fontSize: 10, fontWeight: 600, marginBottom: 6, color: '#d97706' }}>Onboarding</div>
                {(activities.recent_onboarding || []).slice(0, 5).map((o: any, i: number) => (
                  <div key={i} style={{ fontSize: 10, padding: '3px 0', borderBottom: '1px solid var(--border)' }}>
                    <span style={{ fontWeight: 600 }}>{o.status}</span> <span style={{ color: 'var(--text-faint)' }}>{o.completion_pct}%</span>
                  </div>
                ))}
              </div>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}

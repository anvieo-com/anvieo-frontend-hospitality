'use client';
import { useState, useEffect, useCallback } from 'react';
import { apiRequest } from '@/lib/api';
import { Loader2, Users, DollarSign, TrendingUp, Building2, Calendar, List, CheckCircle, Clock, AlertCircle, Check } from 'lucide-react';

const fmt = (n: number) => new Intl.NumberFormat('id-ID').format(n || 0);
const fmtRp = (n: number) => `Rp ${fmt(n)}`;

export default function PayrollDashboardPage() {
  const [stats, setStats] = useState<any>(null);
  const [runs, setRuns] = useState<any[]>([]);
  const [salaries, setSalaries] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [toast, setToast] = useState<{ message: string; type: 'success' | 'error' } | null>(null);
  const [timeFilter, setTimeFilter] = useState<'mtd' | 'qtd' | 'ytd' | 'custom'>('mtd');
  const [customStartDate, setCustomStartDate] = useState('2026-11-01');
  const [customEndDate, setCustomEndDate] = useState('2026-11-23');

  const fetchData = useCallback(async () => {
    setLoading(true);
    try {
      const [statsData, runsData, salaryData] = await Promise.all([
        apiRequest('/payroll/dashboard/stats').catch(() => null),
        apiRequest('/payroll/run').catch(() => []),
        apiRequest('/payroll/reports/salary-cost').catch(() => []),
      ]);
      setStats(statsData);
      setRuns(Array.isArray(runsData) ? runsData : []);
      setSalaries(Array.isArray(salaryData) ? salaryData : []);
    } catch (err: any) {
      setToast({ message: err.message || 'Gagal memuat dashboard', type: 'error' });
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => { fetchData(); }, [fetchData]);
  useEffect(() => { if (toast) { const t = setTimeout(() => setToast(null), 3000); return () => clearTimeout(t); } }, [toast]);

  const activeEmployees = salaries.filter(s => s.approval_status === 'approved').length;
  const recentRuns = [...runs].sort((a, b) => (b.run_date || '').localeCompare(a.run_date || '')).slice(0, 5);
  const pendingRuns = runs.filter(r => r.status === 'calculated');

  const monthlyData: Record<string, { gross: number; net: number; count: number }> = {};
  runs.forEach(r => {
    const periode = r.periode || r.period_name || '-';
    if (!monthlyData[periode]) monthlyData[periode] = { gross: 0, net: 0, count: 0 };
    monthlyData[periode].gross += Number(r.total_gross || 0);
    monthlyData[periode].net += Number(r.total_net || 0);
    monthlyData[periode].count += 1;
  });
  const monthlyEntries = Object.entries(monthlyData).sort((a, b) => a[0].localeCompare(b[0])).slice(-12);
  const maxGross = Math.max(...monthlyEntries.map(([, d]) => d.gross), 1);

  if (loading) {
    return (
      <div className="erp-page" style={{ display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
        <Loader2 size={32} className="erp-spin" />
      </div>
    );
  }

  return (
    <div className="erp-page" style={{ padding: 24, gap: 20, overflowY: 'auto' }}>
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: 10 }}>
        <div>
          <div className="erp-topbar-title" style={{ fontSize: 20 }}>Dashboard Payroll</div>
          <div className="erp-topbar-sub">Ringkasan Penggajian & Beban Karyawan</div>
        </div>
        <div style={{ display: 'flex', alignItems: 'center', gap: 10, flexWrap: 'wrap' }}>
          <div className="erp-time-filter-group">
            <button
              type="button"
              className={`erp-time-filter-btn ${timeFilter === 'mtd' ? 'active' : ''}`}
              onClick={() => { setTimeFilter('mtd'); fetchData(); }}
            >
              Bulan Ini
            </button>
            <button
              type="button"
              className={`erp-time-filter-btn ${timeFilter === 'qtd' ? 'active' : ''}`}
              onClick={() => { setTimeFilter('qtd'); fetchData(); }}
            >
              Kuartal
            </button>
            <button
              type="button"
              className={`erp-time-filter-btn ${timeFilter === 'ytd' ? 'active' : ''}`}
              onClick={() => { setTimeFilter('ytd'); fetchData(); }}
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
                setToast({ message: `Filter rentang diterapkan: ${customStartDate} s/d ${customEndDate}`, type: 'success' });
              }}
              title="Terapkan Rentang Tanggal"
            >
              <Check size={14} />
            </button>
          </div>
        </div>
      </div>

      {/* Widget Cards */}
      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(220px, 1fr))', gap: 16 }}>
        <WidgetCard icon={<DollarSign size={20} />} label="Total Payroll (All Time)" value={fmtRp(stats?.total_net_pay || 0)} color="#2563eb" bg="#eff6ff" />
        <WidgetCard icon={<Users size={20} />} label="Karyawan Aktif" value={String(activeEmployees)} color="#16a34a" bg="#f0fdf4" />
        <WidgetCard icon={<TrendingUp size={20} />} label="Total Bruto" value={fmtRp(stats?.total_gross || 0)} color="#7c3aed" bg="#f5f3ff" />
        <WidgetCard icon={<Building2 size={20} />} label="Total Beban Perusahaan" value={fmtRp(stats?.total_employer_cost || 0)} color="#d97706" bg="#fffbeb" />
      </div>

      {/* Charts Row */}
      <div style={{ display: 'grid', gridTemplateColumns: '2fr 1fr', gap: 16 }}>
        {/* Payroll Cost Trend */}
        <div className="erp-card" style={{ padding: 20 }}>
          <div style={{ fontWeight: 700, fontSize: 14, marginBottom: 16, display: 'flex', alignItems: 'center', gap: 8 }}>
            <TrendingUp size={16} /> Payroll Cost Trend
          </div>
          {monthlyEntries.length === 0 ? (
            <div className="erp-empty" style={{ padding: 32 }}><p style={{ fontSize: 12 }}>Belum ada data</p></div>
          ) : (
            <div style={{ display: 'flex', alignItems: 'flex-end', gap: 6, height: 180 }}>
              {monthlyEntries.map(([periode, d]) => (
                <div key={periode} style={{ flex: 1, display: 'flex', flexDirection: 'column', alignItems: 'center', gap: 4 }}>
                  <div style={{ fontSize: 9, color: '#64748b', fontFamily: 'monospace' }}>{fmtRp(d.net)}</div>
                  <div style={{
                    width: '100%', maxWidth: 48,
                    height: Math.max(4, (d.gross / maxGross) * 140),
                    background: 'linear-gradient(180deg, #3b82f6, #1d4ed8)',
                    borderRadius: '4px 4px 0 0',
                  }} />
                  <div style={{ fontSize: 9, color: '#94a3b8', textAlign: 'center', lineHeight: 1.1 }}>{periode.slice(-7)}</div>
                </div>
              ))}
            </div>
          )}
        </div>

        {/* Cost Breakdown */}
        <div className="erp-card" style={{ padding: 20 }}>
          <div style={{ fontWeight: 700, fontSize: 14, marginBottom: 16 }}>Cost Breakdown</div>
          {(() => {
            const totalGross = stats?.total_gross || 1;
            const totalDeductions = stats?.total_deductions || 0;
            const totalEmployer = stats?.total_employer_cost || 0;
            const segments = [
              { label: 'Gaji & Tunjangan', value: totalGross - totalDeductions, color: '#3b82f6' },
              { label: 'Potongan (PPh+BPJS)', value: totalDeductions, color: '#ef4444' },
              { label: 'Beban Perusahaan', value: totalEmployer, color: '#f59e0b' },
            ];
            const total = segments.reduce((s, seg) => s + seg.value, 0) || 1;
            return (
              <div style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
                <div style={{ display: 'flex', height: 16, borderRadius: 8, overflow: 'hidden' }}>
                  {segments.map((seg, i) => (
                    <div key={i} style={{ width: `${(seg.value / total) * 100}%`, background: seg.color, minWidth: 4 }} />
                  ))}
                </div>
                {segments.map((seg, i) => (
                  <div key={i} style={{ display: 'flex', alignItems: 'center', gap: 8, fontSize: 12 }}>
                    <div style={{ width: 10, height: 10, borderRadius: 3, background: seg.color, flexShrink: 0 }} />
                    <span style={{ flex: 1, color: '#475569' }}>{seg.label}</span>
                    <span style={{ fontFamily: 'monospace', fontWeight: 600 }}>{fmtRp(seg.value)}</span>
                  </div>
                ))}
              </div>
            );
          })()}
        </div>
      </div>

      {/* Bottom Row */}
      <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 16 }}>
        {/* Recent Payroll Runs */}
        <div className="erp-card" style={{ padding: 20 }}>
          <div style={{ fontWeight: 700, fontSize: 14, marginBottom: 16, display: 'flex', alignItems: 'center', gap: 8 }}>
            <List size={16} /> Recent Payroll Runs
          </div>
          {recentRuns.length === 0 ? (
            <div className="erp-empty" style={{ padding: 24 }}><p style={{ fontSize: 12 }}>Belum ada run payroll</p></div>
          ) : (
            <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
              {recentRuns.map((run) => {
                const sc = statusConfig[run.status] || statusConfig.draft;
                return (
                  <div key={run.id} style={{ display: 'flex', alignItems: 'center', gap: 12, padding: '8px 12px', background: '#f8fafc', borderRadius: 8, fontSize: 12 }}>
                    <div style={{ flex: 1 }}>
                      <div style={{ fontWeight: 600 }}>{run.period_name || run.periode || '-'}</div>
                      <div style={{ color: '#94a3b8', fontSize: 11 }}>{run.run_date || '-'}</div>
                    </div>
                    <div style={{ textAlign: 'right' }}>
                      <div style={{ fontFamily: 'monospace', fontWeight: 600 }}>{fmtRp(run.total_net || 0)}</div>
                      <div style={{ color: '#94a3b8', fontSize: 11 }}>{run.total_employees || 0} karyawan</div>
                    </div>
                    <span style={{ padding: '2px 10px', borderRadius: 8, fontSize: 10, fontWeight: 600, background: sc.bg, color: sc.text }}>{sc.label}</span>
                  </div>
                );
              })}
            </div>
          )}
        </div>

        {/* Approval Queue */}
        <div className="erp-card" style={{ padding: 20 }}>
          <div style={{ fontWeight: 700, fontSize: 14, marginBottom: 16, display: 'flex', alignItems: 'center', gap: 8 }}>
            <CheckCircle size={16} /> Approval Queue
          </div>
          {pendingRuns.length === 0 ? (
            <div className="erp-empty" style={{ padding: 24 }}>
              <CheckCircle size={24} style={{ color: '#16a34a', marginBottom: 8 }} />
              <p style={{ fontSize: 12, color: '#16a34a' }}>Tidak ada yang perlu di-approve</p>
            </div>
          ) : (
            <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
              {pendingRuns.map((run) => (
                <a key={run.id} href="/payroll/persetujuan/payroll-run" style={{ display: 'flex', alignItems: 'center', gap: 12, padding: '10px 12px', background: '#fffbeb', borderRadius: 8, fontSize: 12, textDecoration: 'none', color: 'inherit', border: '1px solid #fde68a' }}>
                  <Clock size={16} style={{ color: '#d97706', flexShrink: 0 }} />
                  <div style={{ flex: 1 }}>
                    <div style={{ fontWeight: 600 }}>{run.period_name || run.periode || 'Payroll Run'}</div>
                    <div style={{ color: '#92400e', fontSize: 11 }}>{run.total_employees || 0} karyawan • {fmtRp(run.total_net || 0)}</div>
                  </div>
                  <span style={{ fontSize: 10, color: '#92400e' }}>Review →</span>
                </a>
              ))}
            </div>
          )}
        </div>
      </div>

      {toast && (
        <div style={{ position: 'fixed', bottom: 24, right: 24, zIndex: 99999, display: 'flex', alignItems: 'center', gap: 10, padding: '12px 20px', background: toast.type === 'success' ? '#f0fdf4' : '#fef2f2', border: `1px solid ${toast.type === 'success' ? '#bbf7d0' : '#fecaca'}`, borderRadius: 10, boxShadow: '0 4px 12px rgba(0,0,0,0.1)', fontSize: 13, fontWeight: 600, color: toast.type === 'success' ? '#166534' : '#991b1b' }}>
          {toast.type === 'success' ? '✓' : '✕'} {toast.message}
        </div>
      )}
    </div>
  );
}

function WidgetCard({ icon, label, value, color, bg }: { icon: React.ReactNode; label: string; value: string; color: string; bg: string }) {
  return (
    <div className="erp-card" style={{ padding: 16, display: 'flex', alignItems: 'center', gap: 14 }}>
      <div style={{ width: 44, height: 44, borderRadius: 10, background: bg, display: 'flex', alignItems: 'center', justifyContent: 'center', color, flexShrink: 0 }}>
        {icon}
      </div>
      <div>
        <div style={{ fontSize: 11, color: '#94a3b8', marginBottom: 2 }}>{label}</div>
        <div style={{ fontSize: 16, fontWeight: 700, fontFamily: 'monospace' }}>{value}</div>
      </div>
    </div>
  );
}

const statusConfig: Record<string, { bg: string; text: string; label: string }> = {
  draft: { bg: '#f1f5f9', text: '#475569', label: 'Draft' },
  calculated: { bg: '#dbeafe', text: '#1d4ed8', label: 'Calculated' },
  approved: { bg: '#dcfce7', text: '#166534', label: 'Approved' },
  posted: { bg: '#f3e8ff', text: '#7c3aed', label: 'Posted' },
  rejected: { bg: '#fef2f2', text: '#991b1b', label: 'Rejected' },
};

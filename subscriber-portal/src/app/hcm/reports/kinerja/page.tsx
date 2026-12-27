'use client';
import { useState, useEffect, useCallback } from 'react';
import { api } from '@/lib/api';
import LoadingOverlay from '@/components/LoadingOverlay';
import { Download, Filter, CheckCircle, AlertCircle, BarChart3, Users, TrendingUp } from 'lucide-react';

const fmt = (n: number | string | null | undefined) => n != null ? new Intl.NumberFormat('id-ID', { minimumFractionDigits: 0 }).format(Number(n)) : '-';

export default function KinerjaReportPage() {
  const [tab, setTab] = useState<'department' | 'period' | 'competency'>('department');
  const [data, setData] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [filterGrade, setFilterGrade] = useState('');
  const [toast, setToast] = useState<{ msg: string; ok: boolean } | null>(null);
  const notify = (msg: string, ok = true) => { setToast({ msg, ok }); setTimeout(() => setToast(null), 3500); };

  const fetchData = useCallback(async () => {
    setLoading(true);
    try {
      const params = new URLSearchParams();
      if (tab === 'department' && filterGrade) params.set('grade', filterGrade);
      const endpoint = tab === 'department' ? '/hcm/reports/kinerja/department' : tab === 'period' ? '/hcm/reports/kinerja/period-comparison' : '/hcm/reports/kinerja/competency';
      const res = await api.get(`${endpoint}?${params}`);
      setData(res.data || []);
    } catch { } finally { setLoading(false); }
  }, [tab, filterGrade]);

  useEffect(() => { fetchData(); }, [fetchData]);

  const handleExport = async (format: string) => {
    try {
      const params = new URLSearchParams();
      params.set('format', format);
      params.set('report_type', tab);
      if (filterGrade) params.set('grade', filterGrade);
      const res = await fetch(`/api/proxy/hcm/reports/kinerja/export?${params}`, {
        headers: { 'Authorization': `Bearer ${document.cookie.split('auth_token=')[1]?.split(';')[0]}` },
      });
      if (!res.ok) throw new Error('Export failed');
      const blob = await res.blob();
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a'); a.href = url; a.download = `laporan_kinerja.${format}`; a.click();
      URL.revokeObjectURL(url);
      notify('Export berhasil');
    } catch { notify('Export gagal', false); }
  };

  const gradeColor: Record<string, string> = { A: '#16a34a', B: '#2563eb', C: '#d97706', D: '#ea580c', E: '#dc2626' };

  return (
    <div className="erp-page">
      <LoadingOverlay loading={loading} />
      {toast && <div className={`erp-toast ${toast.ok ? 'success' : 'error'}`} style={{ position: 'fixed', top: 20, right: 20, zIndex: 9999 }}>{toast.ok ? <CheckCircle size={14} /> : <AlertCircle size={14} />} {toast.msg}</div>}

      <div className="erp-topbar">
        <div>
          <div className="erp-topbar-title">Laporan Kinerja</div>
          <div className="erp-topbar-sub">KPI, appraisal, dan kompetensi</div>
        </div>
        <div style={{ display: 'flex', gap: 8 }}>
          <button className="erp-btn" onClick={() => handleExport('xlsx')}><Download size={14} /> Excel</button>
          <button className="erp-btn" onClick={() => handleExport('csv')}><Download size={14} /> CSV</button>
          <button className="erp-btn" onClick={() => handleExport('pdf')}><Download size={14} /> PDF</button>
        </div>
      </div>

      <div style={{ display: 'flex', gap: 4, padding: '0 16px', marginBottom: 12, alignItems: 'center' }}>
        {([['department', 'Per Department', Users], ['period', 'Per Periode', TrendingUp], ['competency', 'Kompetensi', BarChart3]] as const).map(([key, label, Icon]) => (
          <button key={key} className="erp-btn" onClick={() => setTab(key as any)} style={{ fontSize: 12, padding: '6px 14px', background: tab === key ? '#2563eb' : undefined, color: tab === key ? '#fff' : undefined, display: 'flex', alignItems: 'center', gap: 6 }}>
            <Icon size={14} /> {label}
          </button>
        ))}
        {tab === 'department' && (
          <select className="erp-select" value={filterGrade} onChange={e => setFilterGrade(e.target.value)} style={{ width: 120, marginLeft: 8 }}>
            <option value="">Semua Grade</option>
            {['A', 'B', 'C', 'D', 'E'].map(g => <option key={g} value={g}>Grade {g}</option>)}
          </select>
        )}
      </div>

      <div className="erp-scroll">
        <div className="erp-card">
          {tab === 'department' && (
            <table className="erp-table erp-table-compact">
              <thead><tr><th style={{ width: 40 }}>No</th><th>Kode</th><th>Nama</th><th>Department</th><th>Job Title</th><th style={{ width: 80 }}>KPI</th><th style={{ width: 80 }}>Competency</th><th style={{ width: 80 }}>Appraisal</th><th style={{ width: 80 }}>Overall</th><th style={{ width: 60 }}>Grade</th></tr></thead>
              <tbody>
                {data.length === 0 ? <tr><td colSpan={10} style={{ textAlign: 'center', padding: 40, color: 'var(--text-faint)' }}><BarChart3 size={32} style={{ opacity: 0.2, marginBottom: 8 }} /><p>Belum ada data</p></td></tr> : data.map((r: any, i: number) => (
                  <tr key={i}>
                    <td>{i + 1}</td>
                    <td style={{ fontFamily: 'monospace', fontSize: 11, color: '#2563eb' }}>{r.employee_code}</td>
                    <td style={{ fontWeight: 600, fontSize: 12 }}>{r.full_name}</td>
                    <td style={{ fontSize: 11 }}>{r.department || '-'}</td>
                    <td style={{ fontSize: 11 }}>{r.job_title || '-'}</td>
                    <td style={{ fontWeight: 700, textAlign: 'center' }}>{r.kpi_score}</td>
                    <td style={{ fontWeight: 700, textAlign: 'center' }}>{r.competency_score}</td>
                    <td style={{ fontWeight: 700, textAlign: 'center' }}>{r.appraisal_score}</td>
                    <td style={{ fontWeight: 700, textAlign: 'center' }}>{r.overall_score}</td>
                    <td style={{ textAlign: 'center' }}>
                      {r.appraisal_grade && <span style={{ padding: '2px 6px', borderRadius: 8, fontSize: 10, fontWeight: 700, background: `${gradeColor[r.appraisal_grade] || '#888'}18`, color: gradeColor[r.appraisal_grade] || 'inherit' }}>{r.appraisal_grade}</span>}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          )}
          {tab === 'period' && (
            <table className="erp-table erp-table-compact">
              <thead><tr><th style={{ width: 40 }}>No</th><th>Periode</th><th style={{ width: 80 }}>Tipe</th><th style={{ width: 90 }}>Start</th><th style={{ width: 90 }}>End</th><th style={{ width: 80 }}>Avg Score</th><th style={{ width: 80 }}>Assigned</th><th style={{ width: 80 }}>Completed</th><th style={{ width: 90 }}>Completion</th></tr></thead>
              <tbody>
                {data.length === 0 ? <tr><td colSpan={9} style={{ textAlign: 'center', padding: 40, color: 'var(--text-faint)' }}>Belum ada data</td></tr> : data.map((r: any, i: number) => (
                  <tr key={i}>
                    <td>{i + 1}</td>
                    <td style={{ fontWeight: 600 }}>{r.period_name}</td>
                    <td style={{ fontSize: 11 }}>{r.period_type}</td>
                    <td style={{ fontSize: 11 }}>{r.start_date}</td>
                    <td style={{ fontSize: 11 }}>{r.end_date}</td>
                    <td style={{ fontWeight: 700, textAlign: 'center' }}>{r.avg_score}</td>
                    <td style={{ textAlign: 'center' }}>{r.assignment_count}</td>
                    <td style={{ textAlign: 'center' }}>{r.completed_count}</td>
                    <td style={{ textAlign: 'center' }}>{r.completion_rate}%</td>
                  </tr>
                ))}
              </tbody>
            </table>
          )}
          {tab === 'competency' && (
            <table className="erp-table erp-table-compact">
              <thead><tr><th style={{ width: 40 }}>No</th><th>Category</th><th style={{ width: 100 }}>Avg Current</th><th style={{ width: 100 }}>Avg Target</th><th style={{ width: 80 }}>Gap</th><th style={{ width: 100 }}>Employees</th></tr></thead>
              <tbody>
                {data.length === 0 ? <tr><td colSpan={6} style={{ textAlign: 'center', padding: 40, color: 'var(--text-faint)' }}>Belum ada data</td></tr> : data.map((r: any, i: number) => (
                  <tr key={i}>
                    <td>{i + 1}</td>
                    <td style={{ fontWeight: 600 }}>{r.category}</td>
                    <td style={{ textAlign: 'center' }}>{r.avg_current}</td>
                    <td style={{ textAlign: 'center' }}>{r.avg_target}</td>
                    <td style={{ textAlign: 'center', fontWeight: 700, color: r.gap > 2 ? '#dc2626' : r.gap > 0 ? '#d97706' : '#16a34a' }}>{r.gap}</td>
                    <td style={{ textAlign: 'center' }}>{r.employee_count}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          )}
          {data.length > 0 && (
            <div style={{ padding: '10px 16px', borderTop: '1px solid var(--border)', fontSize: 12, color: 'var(--text-faint)' }}>{data.length} data</div>
          )}
        </div>
      </div>
    </div>
  );
}

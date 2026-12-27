'use client';
import { useState, useEffect, useCallback } from 'react';
import { api } from '@/lib/api';
import LoadingOverlay from '@/components/LoadingOverlay';
import { Download, Filter, CheckCircle, AlertCircle, GraduationCap, TrendingUp, DollarSign, BarChart3 } from 'lucide-react';

const fmt = (n: number | string | null | undefined) => n != null ? new Intl.NumberFormat('id-ID', { minimumFractionDigits: 0 }).format(Number(n)) : '-';
const fmtRp = (n: number | string | null | undefined) => n != null ? `Rp ${new Intl.NumberFormat('id-ID').format(Number(n))}` : '-';

export default function LaporanTrainingPage() {
  const [tab, setTab] = useState<'summary' | 'department' | 'cost' | 'impact'>('summary');
  const [data, setData] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [filterType, setFilterType] = useState('');
  const [filterStatus, setFilterStatus] = useState('');
  const [toast, setToast] = useState<{ msg: string; ok: boolean } | null>(null);
  const notify = (msg: string, ok = true) => { setToast({ msg, ok }); setTimeout(() => setToast(null), 3500); };

  const fetchData = useCallback(async () => {
    setLoading(true);
    try {
      let url = '';
      const params = new URLSearchParams();
      if (tab === 'summary') {
        url = '/hcm/reports/training/summary';
        if (filterType) params.set('training_type', filterType);
        if (filterStatus) params.set('status', filterStatus);
      } else if (tab === 'department') {
        url = '/hcm/reports/training/by-department';
      } else if (tab === 'cost') {
        url = '/hcm/reports/training/cost-analysis';
      } else if (tab === 'impact') {
        url = '/hcm/reports/training/competency-impact';
      }
      const res = await api.get(`${url}?${params}`);
      setData(res.data || []);
    } catch { } finally { setLoading(false); }
  }, [tab, filterType, filterStatus]);

  useEffect(() => { fetchData(); }, [fetchData]);

  const handleExport = async (format: string) => {
    try {
      const params = new URLSearchParams();
      params.set('format', format);
      if (tab === 'summary' && filterType) params.set('training_type', filterType);
      if (tab === 'summary' && filterStatus) params.set('status', filterStatus);
      params.set('report_type', tab === 'summary' ? 'summary' : tab === 'department' ? 'by_department' : tab === 'cost' ? 'cost_analysis' : 'competency_impact');
      const res = await fetch(`/api/proxy/hcm/reports/training/export?${params}`, {
        headers: { 'Authorization': `Bearer ${document.cookie.split('auth_token=')[1]?.split(';')[0]}` },
      });
      if (!res.ok) throw new Error('Export failed');
      const blob = await res.blob();
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a'); a.href = url; a.download = `laporan_training.${format}`; a.click();
      URL.revokeObjectURL(url);
      notify('Export berhasil');
    } catch { notify('Export gagal', false); }
  };

  const tabs = [
    { key: 'summary', label: 'Per Training', icon: GraduationCap },
    { key: 'department', label: 'Per Department', icon: BarChart3 },
    { key: 'cost', label: 'Cost Analysis', icon: DollarSign },
    { key: 'impact', label: 'Competency Impact', icon: TrendingUp },
  ] as const;

  return (
    <div className="erp-page">
      <LoadingOverlay loading={loading} />
      {toast && <div className={`erp-toast ${toast.ok ? 'success' : 'error'}`} style={{ position: 'fixed', top: 20, right: 20, zIndex: 9999 }}>{toast.ok ? <CheckCircle size={14} /> : <AlertCircle size={14} />} {toast.msg}</div>}

      <div className="erp-topbar">
        <div>
          <div className="erp-topbar-title">Laporan Pelatihan</div>
          <div className="erp-topbar-sub">Analisis pelatihan dan pengembangan</div>
        </div>
        <div style={{ display: 'flex', gap: 8 }}>
          <button className="erp-btn" onClick={() => handleExport('xlsx')}><Download size={14} /> Excel</button>
          <button className="erp-btn" onClick={() => handleExport('csv')}><Download size={14} /> CSV</button>
          <button className="erp-btn" onClick={() => handleExport('pdf')}><Download size={14} /> PDF</button>
        </div>
      </div>

      <div style={{ display: 'flex', gap: 4, padding: '0 16px', marginBottom: 12 }}>
        {tabs.map(({ key, label, icon: Icon }) => (
          <button key={key} className="erp-btn" onClick={() => setTab(key)} style={{ fontSize: 12, padding: '6px 14px', background: tab === key ? '#2563eb' : undefined, color: tab === key ? '#fff' : undefined, display: 'flex', alignItems: 'center', gap: 6 }}>
            <Icon size={14} /> {label}
          </button>
        ))}
      </div>

      {tab === 'summary' && (
        <div className="erp-card" style={{ padding: 12, margin: '0 16px 12px' }}>
          <div style={{ display: 'flex', gap: 10, alignItems: 'center' }}>
            <Filter size={14} color="var(--text-faint)" />
            <select className="erp-select" value={filterType} onChange={e => setFilterType(e.target.value)} style={{ width: 140 }}>
              <option value="">Semua Tipe</option>
              {['internal', 'external', 'online', 'workshop', 'seminar', 'conference'].map(t => <option key={t} value={t}>{t}</option>)}
            </select>
            <select className="erp-select" value={filterStatus} onChange={e => setFilterStatus(e.target.value)} style={{ width: 140 }}>
              <option value="">Semua Status</option>
              {['planned', 'open_registration', 'ongoing', 'completed', 'cancelled'].map(s => <option key={s} value={s}>{s.replace(/_/g, ' ')}</option>)}
            </select>
          </div>
        </div>
      )}

      <div className="erp-scroll">
        <div className="erp-card">
          {tab === 'summary' && (
            <table className="erp-table erp-table-compact">
              <thead><tr><th style={{ width: 50 }}>No</th><th>Kode</th><th>Judul</th><th style={{ width: 80 }}>Tipe</th><th style={{ textAlign: 'center', width: 80 }}>Enrolled</th><th style={{ textAlign: 'center', width: 80 }}>Completed</th><th style={{ width: 100 }}>Completion</th><th style={{ width: 120 }}>Total Cost</th></tr></thead>
              <tbody>
                {data.length === 0 ? <tr><td colSpan={8} style={{ textAlign: 'center', padding: 40, color: 'var(--text-faint)' }}><GraduationCap size={32} style={{ opacity: 0.2, marginBottom: 8 }} /><p>Belum ada data</p></td></tr> : data.map((r: any, i: number) => (
                  <tr key={i}>
                    <td>{i + 1}</td>
                    <td style={{ fontFamily: 'monospace', fontSize: 12, color: '#2563eb' }}>{r.code}</td>
                    <td style={{ fontWeight: 600, fontSize: 12 }}>{r.title}</td>
                    <td style={{ fontSize: 11 }}>{r.training_type || '-'}</td>
                    <td style={{ textAlign: 'center', fontWeight: 700 }}>{r.total_enrolled}</td>
                    <td style={{ textAlign: 'center', fontWeight: 700 }}>{r.completed}</td>
                    <td>
                      <div style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
                        <div style={{ flex: 1, height: 6, background: '#e5e7eb', borderRadius: 3, overflow: 'hidden' }}><div style={{ width: `${r.completion_rate}%`, height: '100%', background: r.completion_rate >= 80 ? '#16a34a' : r.completion_rate >= 50 ? '#d97706' : '#dc2626', borderRadius: 3 }} /></div>
                        <span style={{ fontSize: 10, fontWeight: 700, minWidth: 32 }}>{r.completion_rate}%</span>
                      </div>
                    </td>
                    <td style={{ fontSize: 11 }}>{fmtRp(r.total_cost)}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          )}

          {tab === 'department' && (
            <table className="erp-table erp-table-compact">
              <thead><tr><th style={{ width: 50 }}>No</th><th>Department</th><th style={{ textAlign: 'center', width: 100 }}>Enrollments</th><th style={{ textAlign: 'center', width: 100 }}>Completed</th><th style={{ width: 100 }}>Completion</th><th style={{ width: 120 }}>Total Jam</th></tr></thead>
              <tbody>
                {data.length === 0 ? <tr><td colSpan={6} style={{ textAlign: 'center', padding: 40, color: 'var(--text-faint)' }}>Belum ada data</td></tr> : data.map((r: any, i: number) => (
                  <tr key={i}>
                    <td>{i + 1}</td>
                    <td style={{ fontWeight: 600, fontSize: 12 }}>{r.department || '-'}</td>
                    <td style={{ textAlign: 'center', fontWeight: 700 }}>{r.total_enrollments}</td>
                    <td style={{ textAlign: 'center', fontWeight: 700 }}>{r.completed}</td>
                    <td>
                      <div style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
                        <div style={{ flex: 1, height: 6, background: '#e5e7eb', borderRadius: 3, overflow: 'hidden' }}><div style={{ width: `${r.completion_rate}%`, height: '100%', background: '#2563eb', borderRadius: 3 }} /></div>
                        <span style={{ fontSize: 10, fontWeight: 700 }}>{r.completion_rate}%</span>
                      </div>
                    </td>
                    <td style={{ fontWeight: 600 }}>{fmt(r.total_hours)} jam</td>
                  </tr>
                ))}
              </tbody>
            </table>
          )}

          {tab === 'cost' && (
            <table className="erp-table erp-table-compact">
              <thead><tr><th style={{ width: 50 }}>No</th><th>Category</th><th style={{ textAlign: 'center', width: 100 }}>Enrolled</th><th style={{ width: 150 }}>Total Cost</th></tr></thead>
              <tbody>
                {data.length === 0 ? <tr><td colSpan={4} style={{ textAlign: 'center', padding: 40, color: 'var(--text-faint)' }}>Belum ada data</td></tr> : data.map((r: any, i: number) => (
                  <tr key={i}>
                    <td>{i + 1}</td>
                    <td style={{ fontWeight: 600, textTransform: 'capitalize' }}>{(r.category || 'Uncategorized').replace(/_/g, ' ')}</td>
                    <td style={{ textAlign: 'center', fontWeight: 700 }}>{r.total_enrolled}</td>
                    <td style={{ fontWeight: 600 }}>{fmtRp(r.total_cost)}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          )}

          {tab === 'impact' && (
            <table className="erp-table erp-table-compact">
              <thead><tr><th style={{ width: 50 }}>No</th><th>Training</th><th style={{ textAlign: 'center', width: 80 }}>Sample</th><th style={{ textAlign: 'center', width: 80 }}>Pre Test</th><th style={{ textAlign: 'center', width: 80 }}>Post Test</th><th style={{ textAlign: 'center', width: 100 }}>Improvement</th></tr></thead>
              <tbody>
                {data.length === 0 ? <tr><td colSpan={6} style={{ textAlign: 'center', padding: 40, color: 'var(--text-faint)' }}>Belum ada data</td></tr> : data.map((r: any, i: number) => (
                  <tr key={i}>
                    <td>{i + 1}</td>
                    <td style={{ fontWeight: 600, fontSize: 12 }}>{r.training_name}</td>
                    <td style={{ textAlign: 'center' }}>{r.sample_size}</td>
                    <td style={{ textAlign: 'center' }}>{r.avg_pre_test}</td>
                    <td style={{ textAlign: 'center', fontWeight: 700 }}>{r.avg_post_test}</td>
                    <td style={{ textAlign: 'center', fontWeight: 700, color: r.avg_improvement > 0 ? '#16a34a' : r.avg_improvement < 0 ? '#dc2626' : 'inherit' }}>
                      {r.avg_improvement > 0 ? '+' : ''}{r.avg_improvement}
                    </td>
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

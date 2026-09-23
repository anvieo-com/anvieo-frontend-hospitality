'use client';
import { useState, useEffect, useCallback } from 'react';
import { api } from '@/lib/api';
import LoadingOverlay from '@/components/LoadingOverlay';
import { Download, Filter, CheckCircle, AlertCircle, BarChart3, GitBranch, Target, Clock } from 'lucide-react';

const fmt = (n: number | string | null | undefined) => n != null ? new Intl.NumberFormat('id-ID', { minimumFractionDigits: 0 }).format(Number(n)) : '-';

export default function RekrutmenReportPage() {
  const [tab, setTab] = useState<'pipeline' | 'source' | 'time'>('pipeline');
  const [data, setData] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [filterStatus, setFilterStatus] = useState('');
  const [toast, setToast] = useState<{ msg: string; ok: boolean } | null>(null);
  const notify = (msg: string, ok = true) => { setToast({ msg, ok }); setTimeout(() => setToast(null), 3500); };

  const fetchData = useCallback(async () => {
    setLoading(true);
    try {
      const params = new URLSearchParams();
      if (tab === 'pipeline' && filterStatus) params.set('status', filterStatus);
      const endpoint = tab === 'pipeline' ? '/hcm/reports/rekrutmen/pipeline-overview' : tab === 'source' ? '/hcm/reports/rekrutmen/source-effectiveness' : '/hcm/reports/rekrutmen/time-to-hire';
      const res = await api.get(`${endpoint}?${params}`);
      setData(res.data || []);
    } catch { } finally { setLoading(false); }
  }, [tab, filterStatus]);

  useEffect(() => { fetchData(); }, [fetchData]);

  const handleExport = async (format: string) => {
    try {
      const params = new URLSearchParams();
      params.set('format', format);
      params.set('report_type', tab === 'pipeline' ? 'pipeline_overview' : tab === 'source' ? 'source_effectiveness' : 'time_to_hire');
      if (filterStatus) params.set('status', filterStatus);
      const res = await fetch(`/api/proxy/hcm/reports/rekrutmen/export?${params}`, {
        headers: { 'Authorization': `Bearer ${document.cookie.split('auth_token=')[1]?.split(';')[0]}` },
      });
      if (!res.ok) throw new Error('Export failed');
      const blob = await res.blob();
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a'); a.href = url; a.download = `laporan_rekrutmen.${format}`; a.click();
      URL.revokeObjectURL(url);
      notify('Export berhasil');
    } catch { notify('Export gagal', false); }
  };

  return (
    <div className="erp-page">
      <LoadingOverlay loading={loading} />
      {toast && <div className={`erp-toast ${toast.ok ? 'success' : 'error'}`} style={{ position: 'fixed', top: 20, right: 20, zIndex: 9999 }}>{toast.ok ? <CheckCircle size={14} /> : <AlertCircle size={14} />} {toast.msg}</div>}

      <div className="erp-topbar">
        <div>
          <div className="erp-topbar-title">Laporan Rekrutmen</div>
          <div className="erp-topbar-sub">Pipeline, source effectiveness, time-to-hire</div>
        </div>
        <div style={{ display: 'flex', gap: 8 }}>
          <button className="erp-btn" onClick={() => handleExport('xlsx')}><Download size={14} /> Excel</button>
          <button className="erp-btn" onClick={() => handleExport('csv')}><Download size={14} /> CSV</button>
          <button className="erp-btn" onClick={() => handleExport('pdf')}><Download size={14} /> PDF</button>
        </div>
      </div>

      <div style={{ display: 'flex', gap: 4, padding: '0 16px', marginBottom: 12, alignItems: 'center' }}>
        {([['pipeline', 'Pipeline Overview', GitBranch], ['source', 'Source Effectiveness', Target], ['time', 'Time to Hire', Clock]] as const).map(([key, label, Icon]) => (
          <button key={key} className="erp-btn" onClick={() => setTab(key as any)} style={{ fontSize: 12, padding: '6px 14px', background: tab === key ? '#2563eb' : undefined, color: tab === key ? '#fff' : undefined, display: 'flex', alignItems: 'center', gap: 6 }}>
            <Icon size={14} /> {label}
          </button>
        ))}
        {tab === 'pipeline' && (
          <select className="erp-select" value={filterStatus} onChange={e => setFilterStatus(e.target.value)} style={{ width: 130, marginLeft: 8 }}>
            <option value="">Semua Status</option>
            {['draft', 'open', 'closed', 'archived'].map(s => <option key={s} value={s}>{s}</option>)}
          </select>
        )}
      </div>

      <div className="erp-scroll">
        <div className="erp-card">
          {tab === 'pipeline' && (
            <table className="erp-table erp-table-compact">
              <thead><tr><th style={{ width: 40 }}>No</th><th>Kode</th><th>Judul</th><th style={{ width: 80 }}>Status</th><th style={{ textAlign: 'center', width: 60 }}>HC</th><th style={{ textAlign: 'center', width: 60 }}>Applied</th><th style={{ textAlign: 'center', width: 60 }}>Screen</th><th style={{ textAlign: 'center', width: 60 }}>Interview</th><th style={{ textAlign: 'center', width: 60 }}>Offer</th><th style={{ textAlign: 'center', width: 60 }}>Hired</th></tr></thead>
              <tbody>
                {data.length === 0 ? <tr><td colSpan={10} style={{ textAlign: 'center', padding: 40, color: 'var(--text-faint)' }}><BarChart3 size={32} style={{ opacity: 0.2, marginBottom: 8 }} /><p>Belum ada data</p></td></tr> : data.map((r: any, i: number) => (
                  <tr key={i}>
                    <td>{i + 1}</td>
                    <td style={{ fontFamily: 'monospace', fontSize: 11, color: '#2563eb' }}>{r.code}</td>
                    <td style={{ fontWeight: 600, fontSize: 12 }}>{r.title}</td>
                    <td><span style={{ padding: '2px 6px', borderRadius: 8, fontSize: 10, fontWeight: 700, background: r.status === 'open' ? '#dbeafe' : r.status === 'closed' ? '#fef9c3' : '#f3f4f6', color: r.status === 'open' ? '#2563eb' : r.status === 'closed' ? '#ca8a04' : '#374151' }}>{r.status}</span></td>
                    <td style={{ textAlign: 'center' }}>{r.headcount}</td>
                    <td style={{ textAlign: 'center', fontWeight: 700 }}>{r.applied}</td>
                    <td style={{ textAlign: 'center' }}>{r.screening}</td>
                    <td style={{ textAlign: 'center' }}>{r.interview}</td>
                    <td style={{ textAlign: 'center' }}>{r.offering}</td>
                    <td style={{ textAlign: 'center', fontWeight: 700, color: '#16a34a' }}>{r.hired}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          )}

          {tab === 'source' && (
            <table className="erp-table erp-table-compact">
              <thead><tr><th style={{ width: 40 }}>No</th><th>Source</th><th style={{ textAlign: 'center', width: 100 }}>Total Applicants</th><th style={{ textAlign: 'center', width: 80 }}>Hired</th><th style={{ width: 140 }}>Conversion Rate</th></tr></thead>
              <tbody>
                {data.length === 0 ? <tr><td colSpan={5} style={{ textAlign: 'center', padding: 40, color: 'var(--text-faint)' }}>Belum ada data</td></tr> : data.map((r: any, i: number) => (
                  <tr key={i}>
                    <td>{i + 1}</td>
                    <td style={{ fontWeight: 600, textTransform: 'capitalize' }}>{r.source}</td>
                    <td style={{ textAlign: 'center', fontWeight: 700 }}>{r.total_applicants}</td>
                    <td style={{ textAlign: 'center', fontWeight: 700, color: '#16a34a' }}>{r.hired}</td>
                    <td>
                      <div style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
                        <div style={{ flex: 1, height: 6, background: '#e5e7eb', borderRadius: 3, overflow: 'hidden' }}><div style={{ width: `${r.conversion_rate}%`, height: '100%', background: '#2563eb', borderRadius: 3 }} /></div>
                        <span style={{ fontSize: 10, fontWeight: 700, minWidth: 32 }}>{r.conversion_rate}%</span>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          )}

          {tab === 'time' && (
            <table className="erp-table erp-table-compact">
              <thead><tr><th style={{ width: 40 }}>No</th><th>Stage</th><th style={{ textAlign: 'center', width: 100 }}>Avg Days</th><th style={{ textAlign: 'center', width: 80 }}>Min</th><th style={{ textAlign: 'center', width: 80 }}>Max</th><th style={{ textAlign: 'center', width: 80 }}>Sample</th></tr></thead>
              <tbody>
                {data.length === 0 ? <tr><td colSpan={6} style={{ textAlign: 'center', padding: 40, color: 'var(--text-faint)' }}>Belum ada data</td></tr> : data.map((r: any, i: number) => (
                  <tr key={i}>
                    <td>{i + 1}</td>
                    <td style={{ fontWeight: 600, textTransform: 'capitalize' }}>{r.stage}</td>
                    <td style={{ textAlign: 'center', fontWeight: 700 }}>{r.avg_days}</td>
                    <td style={{ textAlign: 'center' }}>{r.min_days}</td>
                    <td style={{ textAlign: 'center' }}>{r.max_days}</td>
                    <td style={{ textAlign: 'center', fontSize: 11, color: 'var(--text-faint)' }}>{r.sample_size}</td>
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

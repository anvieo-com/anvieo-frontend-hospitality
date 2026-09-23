'use client';

import React, { useState } from 'react';
import { Search, Loader2, CheckCircle, AlertCircle, FolderKanban, TrendingUp, TrendingDown, DollarSign, BarChart3 } from 'lucide-react';
import { api } from '@/lib/api';
import { usePerm } from '@/components/PermissionGate';
import LoadingOverlay from '@/components/LoadingOverlay';

interface ProjectLine {
  project_id: string;
  project_name: string;
  revenue: number;
  cost: number;
  gross_profit: number;
  margin_pct: number;
}

interface ProfitPerProjectData {
  lines: ProjectLine[];
  total_revenue: number;
  total_cost: number;
  total_gross_profit: number;
  total_margin_pct: number;
  period_start: string;
  period_end: string;
}

const fmt = (n: number) => new Intl.NumberFormat('id-ID', { minimumFractionDigits: 0 }).format(n);

export default function PerProyekPage() {
  const { canRead } = usePerm('/finance/laporan/per-proyek');
  const [loading, setLoading] = useState(false);
  const [data, setData] = useState<ProfitPerProjectData | null>(null);
  const [startDate, setStartDate] = useState(() => {
    const now = new Date();
    return `${now.getFullYear()}-01-01`;
  });
  const [endDate, setEndDate] = useState(new Date().toISOString().slice(0, 10));
  const [toast, setToast] = useState<{ msg: string; ok: boolean } | null>(null);

  const notify = (msg: string, ok = true) => { setToast({ msg, ok }); setTimeout(() => setToast(null), 3500); };

  const fetchReport = async () => {
    if (!startDate || !endDate) { notify('Pilih periode', false); return; }
    setLoading(true);
    try {
      const res = await api.get(`/finance/reports/profit-per-project?start_date=${startDate}&end_date=${endDate}`);
      setData(res.data || res);
    } catch (e: any) { notify(e?.message || 'Gagal memuat laporan', false); } finally { setLoading(false); }
  };

  return (
    <div className="erp-page">
      <LoadingOverlay loading={loading} text="Memuat laporan per proyek..." />
      {toast && <div className={`erp-toast ${toast.ok ? 'success' : 'error'}`} style={{ position: 'fixed', top: 20, right: 20, zIndex: 9999 }}>{toast.ok ? <CheckCircle size={14} /> : <AlertCircle size={14} />} {toast.msg}</div>}

      <div className="erp-topbar">
        <div>
          <div className="erp-topbar-title">Laba Rugi per Proyek</div>
          <div className="erp-topbar-sub">Profit & Loss per Project</div>
        </div>
      </div>

      <div className="erp-scroll">
        <div className="erp-card" style={{ marginBottom: 16 }}>
          <div style={{ display: 'flex', gap: 10, alignItems: 'flex-end' }}>
            <div className="erp-field"><label className="erp-label">Tanggal Mulai</label><input className="erp-input" type="date" value={startDate} onChange={e => setStartDate(e.target.value)} /></div>
            <div className="erp-field"><label className="erp-label">Tanggal Akhir</label><input className="erp-input" type="date" value={endDate} onChange={e => setEndDate(e.target.value)} /></div>
            <button className="erp-btn erp-btn-primary" onClick={fetchReport} disabled={loading} style={{ height: 34 }}>
              {loading ? <Loader2 size={14} className="erp-spin" /> : <Search size={14} />} Tampilkan
            </button>
          </div>
        </div>

        {data && (
          <div style={{ display: 'flex', flexDirection: 'column', gap: 16 }}>
            <div style={{ display: 'flex', gap: 12 }}>
              <div className="erp-card" style={{ flex: 1, padding: 16 }}>
                <div style={{ display: 'flex', alignItems: 'center', gap: 8, marginBottom: 4 }}>
                  <TrendingUp size={16} color="#16a34a" />
                  <span style={{ fontSize: 12, color: 'var(--text-faint)' }}>Total Revenue</span>
                </div>
                <div style={{ fontSize: 20, fontWeight: 800, color: '#16a34a' }}>{fmt(data.total_revenue)}</div>
              </div>
              <div className="erp-card" style={{ flex: 1, padding: 16 }}>
                <div style={{ display: 'flex', alignItems: 'center', gap: 8, marginBottom: 4 }}>
                  <TrendingDown size={16} color="#dc2626" />
                  <span style={{ fontSize: 12, color: 'var(--text-faint)' }}>Total Cost</span>
                </div>
                <div style={{ fontSize: 20, fontWeight: 800, color: '#dc2626' }}>{fmt(data.total_cost)}</div>
              </div>
              <div className="erp-card" style={{ flex: 1, padding: 16 }}>
                <div style={{ display: 'flex', alignItems: 'center', gap: 8, marginBottom: 4 }}>
                  <DollarSign size={16} color={data.total_gross_profit >= 0 ? '#16a34a' : '#dc2626'} />
                  <span style={{ fontSize: 12, color: 'var(--text-faint)' }}>Gross Profit</span>
                </div>
                <div style={{ fontSize: 20, fontWeight: 800, color: data.total_gross_profit >= 0 ? '#16a34a' : '#dc2626' }}>{fmt(data.total_gross_profit)}</div>
              </div>
              <div className="erp-card" style={{ flex: 1, padding: 16 }}>
                <div style={{ display: 'flex', alignItems: 'center', gap: 8, marginBottom: 4 }}>
                  <BarChart3 size={16} color="#2563eb" />
                  <span style={{ fontSize: 12, color: 'var(--text-faint)' }}>Margin %</span>
                </div>
                <div style={{ fontSize: 20, fontWeight: 800, color: '#2563eb' }}>{data.total_margin_pct?.toFixed(1)}%</div>
              </div>
            </div>

            <div className="erp-card">
              <table className="erp-table">
                <thead>
                  <tr>
                    <th style={{ width: 120 }}>Project ID</th>
                    <th>Nama Proyek</th>
                    <th style={{ textAlign: 'right' }}>Revenue</th>
                    <th style={{ textAlign: 'right' }}>Cost</th>
                    <th style={{ textAlign: 'right' }}>Gross Profit</th>
                    <th style={{ textAlign: 'right' }}>Margin %</th>
                  </tr>
                </thead>
                <tbody>
                  {(!data.lines || data.lines.length === 0) ? (
                    <tr><td colSpan={6} style={{ textAlign: 'center', padding: 20, color: 'var(--text-faint)', fontSize: 12 }}>Tidak ada data proyek</td></tr>
                  ) : data.lines.map((line, idx) => (
                    <tr key={idx}>
                      <td style={{ fontFamily: 'monospace', fontSize: 12, color: '#2563eb' }}>{line.project_id}</td>
                      <td style={{ fontSize: 12, fontWeight: 600 }}>{line.project_name}</td>
                      <td style={{ textAlign: 'right', fontFamily: 'monospace', fontSize: 12, color: '#16a34a' }}>{fmt(line.revenue)}</td>
                      <td style={{ textAlign: 'right', fontFamily: 'monospace', fontSize: 12, color: '#dc2626' }}>{fmt(line.cost)}</td>
                      <td style={{ textAlign: 'right', fontFamily: 'monospace', fontSize: 12, fontWeight: 600, color: line.gross_profit >= 0 ? '#16a34a' : '#dc2626' }}>{fmt(line.gross_profit)}</td>
                      <td style={{ textAlign: 'right', fontFamily: 'monospace', fontSize: 12 }}>{line.margin_pct?.toFixed(1)}%</td>
                    </tr>
                  ))}
                </tbody>
                <tfoot>
                  <tr style={{ fontWeight: 700, background: '#f8fafc' }}>
                    <td colSpan={2} style={{ padding: '8px 10px', borderTop: '2px solid var(--border)', fontSize: 12 }}>TOTAL</td>
                    <td style={{ padding: '8px 10px', borderTop: '2px solid var(--border)', textAlign: 'right', fontFamily: 'monospace', fontSize: 12, color: '#16a34a' }}>{fmt(data.total_revenue)}</td>
                    <td style={{ padding: '8px 10px', borderTop: '2px solid var(--border)', textAlign: 'right', fontFamily: 'monospace', fontSize: 12, color: '#dc2626' }}>{fmt(data.total_cost)}</td>
                    <td style={{ padding: '8px 10px', borderTop: '2px solid var(--border)', textAlign: 'right', fontFamily: 'monospace', fontSize: 12, color: data.total_gross_profit >= 0 ? '#16a34a' : '#dc2626' }}>{fmt(data.total_gross_profit)}</td>
                    <td style={{ padding: '8px 10px', borderTop: '2px solid var(--border)', textAlign: 'right', fontFamily: 'monospace', fontSize: 12 }}>{data.total_margin_pct?.toFixed(1)}%</td>
                  </tr>
                </tfoot>
              </table>
            </div>

            <div style={{ textAlign: 'center', fontSize: 11, color: 'var(--text-faint)', padding: '8px 0' }}>
              Periode: {data.period_start || startDate} s/d {data.period_end || endDate}
            </div>
          </div>
        )}

        {!data && !loading && (
          <div className="erp-card" style={{ textAlign: 'center', padding: 60, color: 'var(--text-faint)' }}>
            <FolderKanban size={40} style={{ opacity: 0.1, marginBottom: 8 }} />
            <p>Pilih periode dan klik &quot;Tampilkan&quot; untuk melihat laba rugi per proyek.</p>
          </div>
        )}
      </div>
    </div>
  );
}

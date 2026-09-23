'use client';

import React, { useState } from 'react';
import { Search, Loader2, CheckCircle, AlertCircle, TrendingUp, TrendingDown, DollarSign, ArrowUpRight, ArrowDownRight, Minus } from 'lucide-react';
import { api } from '@/lib/api';
import { usePerm } from '@/components/PermissionGate';
import LoadingOverlay from '@/components/LoadingOverlay';

interface ReportLine {
  account_code: string;
  account_name: string;
  amount: number;
}

interface ComparativeLine {
  account_code: string;
  account_name: string;
  current: number;
  previous: number;
  variance_amount: number;
  variance_percent: number;
}

interface LabaRugiData {
  revenue: ReportLine[];
  total_revenue: number;
  expense: ReportLine[];
  total_expense: number;
  net_profit: number;
  period_start: string;
  period_end: string;
}

interface LabaRugiComparativeData {
  revenue: ComparativeLine[];
  total_revenue_current: number;
  total_revenue_previous: number;
  total_revenue_variance: number;
  total_revenue_variance_percent: number;
  expense: ComparativeLine[];
  total_expense_current: number;
  total_expense_previous: number;
  total_expense_variance: number;
  total_expense_variance_percent: number;
  net_profit_current: number;
  net_profit_previous: number;
  net_profit_variance: number;
  net_profit_variance_percent: number;
  period_start: string;
  period_end: string;
  previous_period_start: string;
  previous_period_end: string;
}

const fmt = (n: number) => new Intl.NumberFormat('id-ID', { minimumFractionDigits: 0 }).format(n);
const fmtPct = (n: number) => `${n >= 0 ? '+' : ''}${new Intl.NumberFormat('id-ID', { minimumFractionDigits: 1, maximumFractionDigits: 1 }).format(n)}%`;

const varianceColor = (val: number) => val > 0 ? '#16a34a' : val < 0 ? '#dc2626' : '#6b7280';
const VarianceIcon = ({ val }: { val: number }) => {
  if (val > 0) return <ArrowUpRight size={12} color="#16a34a" />;
  if (val < 0) return <ArrowDownRight size={12} color="#dc2626" />;
  return <Minus size={12} color="#6b7280" />;
};

export default function LabaRugiPage() {
  const { canRead } = usePerm('/finance/laporan/laba-rugi');
  const [loading, setLoading] = useState(false);
  const [data, setData] = useState<LabaRugiData | null>(null);
  const [compData, setCompData] = useState<LabaRugiComparativeData | null>(null);
  const [startDate, setStartDate] = useState(() => {
    const now = new Date();
    return `${now.getFullYear()}-01-01`;
  });
  const [endDate, setEndDate] = useState(new Date().toISOString().slice(0, 10));
  const [comparative, setComparative] = useState(false);
  const [toast, setToast] = useState<{ msg: string; ok: boolean } | null>(null);

  const notify = (msg: string, ok = true) => { setToast({ msg, ok }); setTimeout(() => setToast(null), 3500); };

  const fetchReport = async () => {
    if (!startDate || !endDate) { notify('Pilih tanggal mulai dan akhir', false); return; }
    setLoading(true);
    try {
      if (comparative) {
        const res = await api.get(`/finance/reports/laba-rugi-comparative?start_date=${startDate}&end_date=${endDate}`);
        setCompData(res.data || res);
        setData(null);
      } else {
        const res = await api.get(`/finance/reports/laba-rugi?start_date=${startDate}&end_date=${endDate}`);
        setData(res.data || res);
        setCompData(null);
      }
    } catch (e: any) { notify(e?.message || 'Gagal memuat laporan', false); } finally { setLoading(false); }
  };

  const renderToggle = () => (
    <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
      <span style={{ fontSize: 12, color: 'var(--text-faint)' }}>Mode Komparatif</span>
      <button
        onClick={() => setComparative(!comparative)}
        style={{
          width: 40, height: 22, borderRadius: 11, border: 'none', cursor: 'pointer', position: 'relative',
          background: comparative ? '#16a34a' : '#d1d5db', transition: 'background 0.2s',
        }}
      >
        <div style={{
          width: 18, height: 18, borderRadius: '50%', background: '#fff', position: 'absolute', top: 2,
          left: comparative ? 20 : 2, transition: 'left 0.2s', boxShadow: '0 1px 3px rgba(0,0,0,0.2)',
        }} />
      </button>
    </div>
  );

  const renderStandard = () => {
    if (!data) return null;
    return (
      <div style={{ display: 'flex', flexDirection: 'column', gap: 16 }}>
        <div style={{ display: 'flex', gap: 12 }}>
          <div className="erp-card" style={{ flex: 1, padding: 16 }}>
            <div style={{ display: 'flex', alignItems: 'center', gap: 8, marginBottom: 4 }}>
              <TrendingUp size={16} color="#16a34a" />
              <span style={{ fontSize: 12, color: 'var(--text-faint)' }}>Total Pendapatan</span>
            </div>
            <div style={{ fontSize: 20, fontWeight: 800, color: '#16a34a' }}>{fmt(data.total_revenue)}</div>
          </div>
          <div className="erp-card" style={{ flex: 1, padding: 16 }}>
            <div style={{ display: 'flex', alignItems: 'center', gap: 8, marginBottom: 4 }}>
              <TrendingDown size={16} color="#dc2626" />
              <span style={{ fontSize: 12, color: 'var(--text-faint)' }}>Total Beban</span>
            </div>
            <div style={{ fontSize: 20, fontWeight: 800, color: '#dc2626' }}>{fmt(data.total_expense)}</div>
          </div>
          <div className="erp-card" style={{ flex: 1, padding: 16 }}>
            <div style={{ display: 'flex', alignItems: 'center', gap: 8, marginBottom: 4 }}>
              <DollarSign size={16} color={data.net_profit >= 0 ? '#16a34a' : '#dc2626'} />
              <span style={{ fontSize: 12, color: 'var(--text-faint)' }}>Laba Bersih</span>
            </div>
            <div style={{ fontSize: 20, fontWeight: 800, color: data.net_profit >= 0 ? '#16a34a' : '#dc2626' }}>{fmt(data.net_profit)}</div>
          </div>
        </div>

        <div className="erp-card">
          <div style={{ padding: '12px 16px', borderBottom: '1px solid var(--border)', fontWeight: 700, fontSize: 14, color: '#16a34a', display: 'flex', alignItems: 'center', gap: 8 }}>
            <TrendingUp size={16} /> Pendapatan
          </div>
          <table className="erp-table">
            <thead>
              <tr>
                <th style={{ width: 100 }}>Kode</th>
                <th>Nama Akun</th>
                <th style={{ textAlign: 'right' }}>Jumlah</th>
              </tr>
            </thead>
            <tbody>
              {(data.revenue || []).length === 0 ? (
                <tr><td colSpan={3} style={{ textAlign: 'center', padding: 20, color: 'var(--text-faint)', fontSize: 12 }}>Tidak ada data pendapatan</td></tr>
              ) : (data.revenue || []).map((line, idx) => (
                <tr key={idx}>
                  <td style={{ fontFamily: 'monospace', fontSize: 12, color: '#16a34a' }}>{line.account_code}</td>
                  <td style={{ fontSize: 12 }}>{line.account_name}</td>
                  <td style={{ textAlign: 'right', fontFamily: 'monospace', fontSize: 12, color: '#16a34a' }}>{fmt(line.amount)}</td>
                </tr>
              ))}
            </tbody>
            <tfoot>
              <tr style={{ fontWeight: 700, background: '#f0fdf4' }}>
                <td colSpan={2} style={{ padding: '8px 10px', borderTop: '2px solid #bbf7d0', textAlign: 'right', fontSize: 12, color: '#16a34a' }}>Total Pendapatan</td>
                <td style={{ padding: '8px 10px', borderTop: '2px solid #bbf7d0', textAlign: 'right', fontFamily: 'monospace', fontSize: 13, color: '#16a34a' }}>{fmt(data.total_revenue)}</td>
              </tr>
            </tfoot>
          </table>
        </div>

        <div className="erp-card">
          <div style={{ padding: '12px 16px', borderBottom: '1px solid var(--border)', fontWeight: 700, fontSize: 14, color: '#dc2626', display: 'flex', alignItems: 'center', gap: 8 }}>
            <TrendingDown size={16} /> Beban / Pengeluaran
          </div>
          <table className="erp-table">
            <thead>
              <tr>
                <th style={{ width: 100 }}>Kode</th>
                <th>Nama Akun</th>
                <th style={{ textAlign: 'right' }}>Jumlah</th>
              </tr>
            </thead>
            <tbody>
              {(data.expense || []).length === 0 ? (
                <tr><td colSpan={3} style={{ textAlign: 'center', padding: 20, color: 'var(--text-faint)', fontSize: 12 }}>Tidak ada data beban</td></tr>
              ) : (data.expense || []).map((line, idx) => (
                <tr key={idx}>
                  <td style={{ fontFamily: 'monospace', fontSize: 12, color: '#dc2626' }}>{line.account_code}</td>
                  <td style={{ fontSize: 12 }}>{line.account_name}</td>
                  <td style={{ textAlign: 'right', fontFamily: 'monospace', fontSize: 12, color: '#dc2626' }}>{fmt(line.amount)}</td>
                </tr>
              ))}
            </tbody>
            <tfoot>
              <tr style={{ fontWeight: 700, background: '#fef2f2' }}>
                <td colSpan={2} style={{ padding: '8px 10px', borderTop: '2px solid #fecaca', textAlign: 'right', fontSize: 12, color: '#dc2626' }}>Total Beban</td>
                <td style={{ padding: '8px 10px', borderTop: '2px solid #fecaca', textAlign: 'right', fontFamily: 'monospace', fontSize: 13, color: '#dc2626' }}>{fmt(data.total_expense)}</td>
              </tr>
            </tfoot>
          </table>
        </div>

        <div className="erp-card" style={{ padding: 0 }}>
          <div style={{
            display: 'flex', justifyContent: 'space-between', alignItems: 'center',
            padding: '16px 20px',
            background: data.net_profit >= 0 ? '#f0fdf4' : '#fef2f2',
            borderTop: `3px solid ${data.net_profit >= 0 ? '#16a34a' : '#dc2626'}`,
          }}>
            <span style={{ fontSize: 16, fontWeight: 700 }}>LABA BERSIH</span>
            <span style={{ fontSize: 22, fontWeight: 900, fontFamily: 'monospace', color: data.net_profit >= 0 ? '#16a34a' : '#dc2626' }}>
              {fmt(data.net_profit)}
            </span>
          </div>
        </div>

        <div style={{ textAlign: 'center', fontSize: 11, color: 'var(--text-faint)', padding: '8px 0' }}>
          Periode: {data.period_start || startDate} s/d {data.period_end || endDate}
        </div>
      </div>
    );
  };

  const renderComparative = () => {
    if (!compData) return null;
    return (
      <div style={{ display: 'flex', flexDirection: 'column', gap: 16 }}>
        <div style={{ display: 'flex', gap: 12 }}>
          <div className="erp-card" style={{ flex: 1, padding: 16 }}>
            <div style={{ fontSize: 11, color: 'var(--text-faint)', marginBottom: 4 }}>Pendapatan</div>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-end' }}>
              <div>
                <div style={{ fontSize: 10, color: 'var(--text-faint)' }}>Current</div>
                <div style={{ fontSize: 18, fontWeight: 800, color: '#16a34a' }}>{fmt(compData.total_revenue_current)}</div>
              </div>
              <div style={{ textAlign: 'right' }}>
                <div style={{ fontSize: 10, color: 'var(--text-faint)' }}>Previous</div>
                <div style={{ fontSize: 14, fontWeight: 600, color: '#6b7280' }}>{fmt(compData.total_revenue_previous)}</div>
              </div>
            </div>
            <div style={{ marginTop: 6, display: 'flex', alignItems: 'center', gap: 4 }}>
              <VarianceIcon val={compData.total_revenue_variance} />
              <span style={{ fontSize: 12, fontWeight: 700, color: varianceColor(compData.total_revenue_variance) }}>
                {fmt(Math.abs(compData.total_revenue_variance))} ({fmtPct(compData.total_revenue_variance_percent)})
              </span>
            </div>
          </div>
          <div className="erp-card" style={{ flex: 1, padding: 16 }}>
            <div style={{ fontSize: 11, color: 'var(--text-faint)', marginBottom: 4 }}>Beban</div>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-end' }}>
              <div>
                <div style={{ fontSize: 10, color: 'var(--text-faint)' }}>Current</div>
                <div style={{ fontSize: 18, fontWeight: 800, color: '#dc2626' }}>{fmt(compData.total_expense_current)}</div>
              </div>
              <div style={{ textAlign: 'right' }}>
                <div style={{ fontSize: 10, color: 'var(--text-faint)' }}>Previous</div>
                <div style={{ fontSize: 14, fontWeight: 600, color: '#6b7280' }}>{fmt(compData.total_expense_previous)}</div>
              </div>
            </div>
            <div style={{ marginTop: 6, display: 'flex', alignItems: 'center', gap: 4 }}>
              <VarianceIcon val={-compData.total_expense_variance} />
              <span style={{ fontSize: 12, fontWeight: 700, color: varianceColor(-compData.total_expense_variance) }}>
                {fmt(Math.abs(compData.total_expense_variance))} ({fmtPct(compData.total_expense_variance_percent)})
              </span>
            </div>
          </div>
          <div className="erp-card" style={{ flex: 1, padding: 16 }}>
            <div style={{ fontSize: 11, color: 'var(--text-faint)', marginBottom: 4 }}>Laba Bersih</div>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-end' }}>
              <div>
                <div style={{ fontSize: 10, color: 'var(--text-faint)' }}>Current</div>
                <div style={{ fontSize: 18, fontWeight: 800, color: compData.net_profit_current >= 0 ? '#16a34a' : '#dc2626' }}>{fmt(compData.net_profit_current)}</div>
              </div>
              <div style={{ textAlign: 'right' }}>
                <div style={{ fontSize: 10, color: 'var(--text-faint)' }}>Previous</div>
                <div style={{ fontSize: 14, fontWeight: 600, color: '#6b7280' }}>{fmt(compData.net_profit_previous)}</div>
              </div>
            </div>
            <div style={{ marginTop: 6, display: 'flex', alignItems: 'center', gap: 4 }}>
              <VarianceIcon val={compData.net_profit_variance} />
              <span style={{ fontSize: 12, fontWeight: 700, color: varianceColor(compData.net_profit_variance) }}>
                {fmt(Math.abs(compData.net_profit_variance))} ({fmtPct(compData.net_profit_variance_percent)})
              </span>
            </div>
          </div>
        </div>

        <div className="erp-card">
          <div style={{ padding: '12px 16px', borderBottom: '1px solid var(--border)', fontWeight: 700, fontSize: 14, color: '#16a34a', display: 'flex', alignItems: 'center', gap: 8 }}>
            <TrendingUp size={16} /> Pendapatan
          </div>
          <table className="erp-table">
            <thead>
              <tr>
                <th style={{ width: 100 }}>Kode</th>
                <th>Nama Akun</th>
                <th style={{ textAlign: 'right' }}>Current</th>
                <th style={{ textAlign: 'right' }}>Previous</th>
                <th style={{ textAlign: 'right' }}>Var (Rp)</th>
                <th style={{ textAlign: 'right' }}>Var (%)</th>
              </tr>
            </thead>
            <tbody>
              {(compData.revenue || []).length === 0 ? (
                <tr><td colSpan={6} style={{ textAlign: 'center', padding: 20, color: 'var(--text-faint)', fontSize: 12 }}>Tidak ada data pendapatan</td></tr>
              ) : (compData.revenue || []).map((line, idx) => (
                <tr key={idx}>
                  <td style={{ fontFamily: 'monospace', fontSize: 12, color: '#16a34a' }}>{line.account_code}</td>
                  <td style={{ fontSize: 12 }}>{line.account_name}</td>
                  <td style={{ textAlign: 'right', fontFamily: 'monospace', fontSize: 12 }}>{fmt(line.current)}</td>
                  <td style={{ textAlign: 'right', fontFamily: 'monospace', fontSize: 12, color: '#6b7280' }}>{fmt(line.previous)}</td>
                  <td style={{ textAlign: 'right', fontFamily: 'monospace', fontSize: 12, color: varianceColor(line.variance_amount) }}>
                    {line.variance_amount >= 0 ? '+' : ''}{fmt(line.variance_amount)}
                  </td>
                  <td style={{ textAlign: 'right', fontFamily: 'monospace', fontSize: 12, color: varianceColor(line.variance_percent) }}>
                    {fmtPct(line.variance_percent)}
                  </td>
                </tr>
              ))}
            </tbody>
            <tfoot>
              <tr style={{ fontWeight: 700, background: '#f0fdf4' }}>
                <td colSpan={2} style={{ padding: '8px 10px', borderTop: '2px solid #bbf7d0', textAlign: 'right', fontSize: 12, color: '#16a34a' }}>Total Pendapatan</td>
                <td style={{ padding: '8px 10px', borderTop: '2px solid #bbf7d0', textAlign: 'right', fontFamily: 'monospace', fontSize: 13, color: '#16a34a' }}>{fmt(compData.total_revenue_current)}</td>
                <td style={{ padding: '8px 10px', borderTop: '2px solid #bbf7d0', textAlign: 'right', fontFamily: 'monospace', fontSize: 13, color: '#6b7280' }}>{fmt(compData.total_revenue_previous)}</td>
                <td style={{ padding: '8px 10px', borderTop: '2px solid #bbf7d0', textAlign: 'right', fontFamily: 'monospace', fontSize: 13, color: varianceColor(compData.total_revenue_variance) }}>
                  {compData.total_revenue_variance >= 0 ? '+' : ''}{fmt(compData.total_revenue_variance)}
                </td>
                <td style={{ padding: '8px 10px', borderTop: '2px solid #bbf7d0', textAlign: 'right', fontFamily: 'monospace', fontSize: 13, color: varianceColor(compData.total_revenue_variance_percent) }}>
                  {fmtPct(compData.total_revenue_variance_percent)}
                </td>
              </tr>
            </tfoot>
          </table>
        </div>

        <div className="erp-card">
          <div style={{ padding: '12px 16px', borderBottom: '1px solid var(--border)', fontWeight: 700, fontSize: 14, color: '#dc2626', display: 'flex', alignItems: 'center', gap: 8 }}>
            <TrendingDown size={16} /> Beban / Pengeluaran
          </div>
          <table className="erp-table">
            <thead>
              <tr>
                <th style={{ width: 100 }}>Kode</th>
                <th>Nama Akun</th>
                <th style={{ textAlign: 'right' }}>Current</th>
                <th style={{ textAlign: 'right' }}>Previous</th>
                <th style={{ textAlign: 'right' }}>Var (Rp)</th>
                <th style={{ textAlign: 'right' }}>Var (%)</th>
              </tr>
            </thead>
            <tbody>
              {(compData.expense || []).length === 0 ? (
                <tr><td colSpan={6} style={{ textAlign: 'center', padding: 20, color: 'var(--text-faint)', fontSize: 12 }}>Tidak ada data beban</td></tr>
              ) : (compData.expense || []).map((line, idx) => (
                <tr key={idx}>
                  <td style={{ fontFamily: 'monospace', fontSize: 12, color: '#dc2626' }}>{line.account_code}</td>
                  <td style={{ fontSize: 12 }}>{line.account_name}</td>
                  <td style={{ textAlign: 'right', fontFamily: 'monospace', fontSize: 12 }}>{fmt(line.current)}</td>
                  <td style={{ textAlign: 'right', fontFamily: 'monospace', fontSize: 12, color: '#6b7280' }}>{fmt(line.previous)}</td>
                  <td style={{ textAlign: 'right', fontFamily: 'monospace', fontSize: 12, color: varianceColor(-line.variance_amount) }}>
                    {line.variance_amount >= 0 ? '+' : ''}{fmt(line.variance_amount)}
                  </td>
                  <td style={{ textAlign: 'right', fontFamily: 'monospace', fontSize: 12, color: varianceColor(-line.variance_percent) }}>
                    {fmtPct(line.variance_percent)}
                  </td>
                </tr>
              ))}
            </tbody>
            <tfoot>
              <tr style={{ fontWeight: 700, background: '#fef2f2' }}>
                <td colSpan={2} style={{ padding: '8px 10px', borderTop: '2px solid #fecaca', textAlign: 'right', fontSize: 12, color: '#dc2626' }}>Total Beban</td>
                <td style={{ padding: '8px 10px', borderTop: '2px solid #fecaca', textAlign: 'right', fontFamily: 'monospace', fontSize: 13, color: '#dc2626' }}>{fmt(compData.total_expense_current)}</td>
                <td style={{ padding: '8px 10px', borderTop: '2px solid #fecaca', textAlign: 'right', fontFamily: 'monospace', fontSize: 13, color: '#6b7280' }}>{fmt(compData.total_expense_previous)}</td>
                <td style={{ padding: '8px 10px', borderTop: '2px solid #fecaca', textAlign: 'right', fontFamily: 'monospace', fontSize: 13, color: varianceColor(-compData.total_expense_variance) }}>
                  {compData.total_expense_variance >= 0 ? '+' : ''}{fmt(compData.total_expense_variance)}
                </td>
                <td style={{ padding: '8px 10px', borderTop: '2px solid #fecaca', textAlign: 'right', fontFamily: 'monospace', fontSize: 13, color: varianceColor(-compData.total_expense_variance_percent) }}>
                  {fmtPct(compData.total_expense_variance_percent)}
                </td>
              </tr>
            </tfoot>
          </table>
        </div>

        <div className="erp-card" style={{ padding: 0 }}>
          <div style={{
            display: 'flex', justifyContent: 'space-between', alignItems: 'center',
            padding: '16px 20px',
            background: compData.net_profit_current >= 0 ? '#f0fdf4' : '#fef2f2',
            borderTop: `3px solid ${compData.net_profit_current >= 0 ? '#16a34a' : '#dc2626'}`,
          }}>
            <span style={{ fontSize: 16, fontWeight: 700 }}>LABA BERSIH</span>
            <div style={{ display: 'flex', gap: 24, alignItems: 'center' }}>
              <div style={{ textAlign: 'right' }}>
                <div style={{ fontSize: 10, color: 'var(--text-faint)' }}>Current</div>
                <span style={{ fontSize: 22, fontWeight: 900, fontFamily: 'monospace', color: compData.net_profit_current >= 0 ? '#16a34a' : '#dc2626' }}>
                  {fmt(compData.net_profit_current)}
                </span>
              </div>
              <div style={{ textAlign: 'right' }}>
                <div style={{ fontSize: 10, color: 'var(--text-faint)' }}>Previous</div>
                <span style={{ fontSize: 16, fontWeight: 700, fontFamily: 'monospace', color: '#6b7280' }}>
                  {fmt(compData.net_profit_previous)}
                </span>
              </div>
              <div style={{ textAlign: 'right' }}>
                <div style={{ fontSize: 10, color: 'var(--text-faint)' }}>Variance</div>
                <div style={{ display: 'flex', alignItems: 'center', gap: 4, justifyContent: 'flex-end' }}>
                  <VarianceIcon val={compData.net_profit_variance} />
                  <span style={{ fontSize: 16, fontWeight: 800, fontFamily: 'monospace', color: varianceColor(compData.net_profit_variance) }}>
                    {fmt(Math.abs(compData.net_profit_variance))} ({fmtPct(compData.net_profit_variance_percent)})
                  </span>
                </div>
              </div>
            </div>
          </div>
        </div>

        <div style={{ textAlign: 'center', fontSize: 11, color: 'var(--text-faint)', padding: '8px 0' }}>
          Current: {compData.period_start || startDate} s/d {compData.period_end || endDate} &nbsp;|&nbsp; Previous: {compData.previous_period_start || '-'} s/d {compData.previous_period_end || '-'}
        </div>
      </div>
    );
  };

  return (
    <div className="erp-page">
      <LoadingOverlay loading={loading} text="Memuat laporan laba rugi..." />
      {toast && <div className={`erp-toast ${toast.ok ? 'success' : 'error'}`} style={{ position: 'fixed', top: 20, right: 20, zIndex: 9999 }}>{toast.ok ? <CheckCircle size={14} /> : <AlertCircle size={14} />} {toast.msg}</div>}

      <div className="erp-topbar">
        <div>
          <div className="erp-topbar-title">Laporan Laba Rugi</div>
          <div className="erp-topbar-sub">Profit & Loss Statement</div>
        </div>
      </div>

      <div className="erp-scroll">
        <div className="erp-card" style={{ marginBottom: 16 }}>
          <div style={{ display: 'flex', gap: 10, alignItems: 'flex-end' }}>
            <div className="erp-field"><label className="erp-label">Tanggal Mulai</label><input className="erp-input" type="date" value={startDate} onChange={e => setStartDate(e.target.value)} /></div>
            <div className="erp-field"><label className="erp-label">Tanggal Akhir</label><input className="erp-input" type="date" value={endDate} onChange={e => setEndDate(e.target.value)} /></div>
            {renderToggle()}
            <button className="erp-btn erp-btn-primary" onClick={fetchReport} disabled={loading} style={{ height: 34 }}>
              {loading ? <Loader2 size={14} className="erp-spin" /> : <Search size={14} />} Tampilkan
            </button>
          </div>
        </div>

        {comparative ? renderComparative() : renderStandard()}

        {!data && !compData && !loading && (
          <div className="erp-card" style={{ textAlign: 'center', padding: 60, color: 'var(--text-faint)' }}>
            <DollarSign size={40} style={{ opacity: 0.1, marginBottom: 8 }} />
            <p>Pilih periode dan klik &quot;Tampilkan&quot; untuk melihat laporan laba rugi.</p>
          </div>
        )}
      </div>
    </div>
  );
}

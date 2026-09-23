'use client';

import React, { useState, useEffect } from 'react';
import { Search, Loader2, CheckCircle, AlertCircle, Scale, ArrowUpRight, ArrowDownRight } from 'lucide-react';
import { api } from '@/lib/api';
import { usePerm } from '@/components/PermissionGate';
import LoadingOverlay from '@/components/LoadingOverlay';

interface BudgetItem {
  id: string;
  name: string;
  year: number;
}

interface BudgetLine {
  account_code: string;
  account_name: string;
  budget: number;
  actual: number;
  variance_rp: number;
  variance_pct: number;
}

interface BudgetVsActualData {
  budget_name: string;
  lines: BudgetLine[];
  total_budget: number;
  total_actual: number;
  total_variance_rp: number;
  total_variance_pct: number;
  period_start: string;
  period_end: string;
}

const fmt = (n: number) => new Intl.NumberFormat('id-ID', { minimumFractionDigits: 0 }).format(n);

export default function BudgetVsActualPage() {
  const { canRead } = usePerm('/finance/laporan/budget-vs-actual');
  const [loading, setLoading] = useState(false);
  const [budgets, setBudgets] = useState<BudgetItem[]>([]);
  const [budgetId, setBudgetId] = useState('');
  const [startDate, setStartDate] = useState(() => {
    const now = new Date();
    return `${now.getFullYear()}-01-01`;
  });
  const [endDate, setEndDate] = useState(new Date().toISOString().slice(0, 10));
  const [data, setData] = useState<BudgetVsActualData | null>(null);
  const [toast, setToast] = useState<{ msg: string; ok: boolean } | null>(null);

  const notify = (msg: string, ok = true) => { setToast({ msg, ok }); setTimeout(() => setToast(null), 3500); };

  useEffect(() => {
    const fetchBudgets = async () => {
      try {
        const res = await api.get('/finance/budgets');
        setBudgets(res.data || res || []);
      } catch {}
    };
    fetchBudgets();
  }, []);

  const fetchReport = async () => {
    if (!budgetId) { notify('Pilih budget', false); return; }
    if (!startDate || !endDate) { notify('Pilih periode', false); return; }
    setLoading(true);
    try {
      const res = await api.get(`/finance/reports/budget-vs-actual?budget_id=${budgetId}&start_date=${startDate}&end_date=${endDate}`);
      setData(res.data || res);
    } catch (e: any) { notify(e?.message || 'Gagal memuat laporan', false); } finally { setLoading(false); }
  };

  return (
    <div className="erp-page">
      <LoadingOverlay loading={loading} text="Memuat budget vs actual..." />
      {toast && <div className={`erp-toast ${toast.ok ? 'success' : 'error'}`} style={{ position: 'fixed', top: 20, right: 20, zIndex: 9999 }}>{toast.ok ? <CheckCircle size={14} /> : <AlertCircle size={14} />} {toast.msg}</div>}

      <div className="erp-topbar">
        <div>
          <div className="erp-topbar-title">Budget vs Actual</div>
          <div className="erp-topbar-sub">Perbandingan anggaran dengan realisasi</div>
        </div>
      </div>

      <div className="erp-scroll">
        <div className="erp-card" style={{ marginBottom: 16 }}>
          <div style={{ display: 'flex', gap: 10, alignItems: 'flex-end', flexWrap: 'wrap' }}>
            <div className="erp-field" style={{ minWidth: 240 }}>
              <label className="erp-label">Budget *</label>
              <select className="erp-select" value={budgetId} onChange={e => setBudgetId(e.target.value)}>
                <option value="">Pilih Budget</option>
                {budgets.map(b => <option key={b.id} value={b.id}>{b.name} ({b.year})</option>)}
              </select>
            </div>
            <div className="erp-field"><label className="erp-label">Tanggal Mulai</label><input className="erp-input" type="date" value={startDate} onChange={e => setStartDate(e.target.value)} /></div>
            <div className="erp-field"><label className="erp-label">Tanggal Akhir</label><input className="erp-input" type="date" value={endDate} onChange={e => setEndDate(e.target.value)} /></div>
            <button className="erp-btn erp-btn-primary" onClick={fetchReport} disabled={loading} style={{ height: 34 }}>
              {loading ? <Loader2 size={14} className="erp-spin" /> : <Search size={14} />} Tampilkan
            </button>
          </div>
        </div>

        {data && (
          <div style={{ display: 'flex', flexDirection: 'column', gap: 16 }}>
            <div className="erp-card" style={{ padding: 16 }}>
              <div style={{ fontSize: 14, fontWeight: 700, marginBottom: 4 }}>{data.budget_name}</div>
              <div style={{ fontSize: 11, color: 'var(--text-faint)' }}>Periode: {data.period_start || startDate} s/d {data.period_end || endDate}</div>
            </div>

            <div className="erp-card">
              <table className="erp-table">
                <thead>
                  <tr>
                    <th style={{ width: 100 }}>Kode</th>
                    <th>Akun</th>
                    <th style={{ textAlign: 'right' }}>Budget</th>
                    <th style={{ textAlign: 'right' }}>Actual</th>
                    <th style={{ textAlign: 'right' }}>Variance (Rp)</th>
                    <th style={{ textAlign: 'right' }}>Variance (%)</th>
                  </tr>
                </thead>
                <tbody>
                  {(!data.lines || data.lines.length === 0) ? (
                    <tr><td colSpan={6} style={{ textAlign: 'center', padding: 20, color: 'var(--text-faint)', fontSize: 12 }}>Tidak ada data</td></tr>
                  ) : data.lines.map((line, idx) => {
                    const isUnder = line.variance_rp <= 0;
                    return (
                      <tr key={idx}>
                        <td style={{ fontFamily: 'monospace', fontSize: 12 }}>{line.account_code}</td>
                        <td style={{ fontSize: 12 }}>{line.account_name}</td>
                        <td style={{ textAlign: 'right', fontFamily: 'monospace', fontSize: 12 }}>{fmt(line.budget)}</td>
                        <td style={{ textAlign: 'right', fontFamily: 'monospace', fontSize: 12 }}>{fmt(line.actual)}</td>
                        <td style={{ textAlign: 'right', fontFamily: 'monospace', fontSize: 12, color: isUnder ? '#16a34a' : '#dc2626', display: 'flex', alignItems: 'center', justifyContent: 'flex-end', gap: 4 }}>
                          {isUnder ? <ArrowDownRight size={12} /> : <ArrowUpRight size={12} />}
                          {fmt(Math.abs(line.variance_rp))}
                        </td>
                        <td style={{ textAlign: 'right', fontFamily: 'monospace', fontSize: 12, color: isUnder ? '#16a34a' : '#dc2626' }}>
                          {line.variance_pct?.toFixed(1)}%
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
                <tfoot>
                  <tr style={{ fontWeight: 700, background: '#f8fafc' }}>
                    <td colSpan={2} style={{ padding: '8px 10px', borderTop: '2px solid var(--border)', textAlign: 'right', fontSize: 12 }}>TOTAL</td>
                    <td style={{ padding: '8px 10px', borderTop: '2px solid var(--border)', textAlign: 'right', fontFamily: 'monospace', fontSize: 12 }}>{fmt(data.total_budget)}</td>
                    <td style={{ padding: '8px 10px', borderTop: '2px solid var(--border)', textAlign: 'right', fontFamily: 'monospace', fontSize: 12 }}>{fmt(data.total_actual)}</td>
                    <td style={{ padding: '8px 10px', borderTop: '2px solid var(--border)', textAlign: 'right', fontFamily: 'monospace', fontSize: 12, color: data.total_variance_rp <= 0 ? '#16a34a' : '#dc2626' }}>
                      {fmt(Math.abs(data.total_variance_rp))}
                    </td>
                    <td style={{ padding: '8px 10px', borderTop: '2px solid var(--border)', textAlign: 'right', fontFamily: 'monospace', fontSize: 12, color: data.total_variance_rp <= 0 ? '#16a34a' : '#dc2626' }}>
                      {data.total_variance_pct?.toFixed(1)}%
                    </td>
                  </tr>
                </tfoot>
              </table>
            </div>

            <div style={{ display: 'flex', gap: 12 }}>
              <div className="erp-card" style={{ flex: 1, padding: 16, borderLeft: '3px solid #16a34a' }}>
                <div style={{ fontSize: 11, color: 'var(--text-faint)', marginBottom: 4 }}>Di bawah budget (hemat)</div>
                <div style={{ fontSize: 11, color: '#16a34a' }}>Variance negatif atau nol = baik</div>
              </div>
              <div className="erp-card" style={{ flex: 1, padding: 16, borderLeft: '3px solid #dc2626' }}>
                <div style={{ fontSize: 11, color: 'var(--text-faint)', marginBottom: 4 }}>Di atas budget (over)</div>
                <div style={{ fontSize: 11, color: '#dc2626' }}>Variance positif = melebihi anggaran</div>
              </div>
            </div>
          </div>
        )}

        {!data && !loading && (
          <div className="erp-card" style={{ textAlign: 'center', padding: 60, color: 'var(--text-faint)' }}>
            <Scale size={40} style={{ opacity: 0.1, marginBottom: 8 }} />
            <p>Pilih budget dan periode, lalu klik &quot;Tampilkan&quot; untuk melihat perbandingan.</p>
          </div>
        )}
      </div>
    </div>
  );
}

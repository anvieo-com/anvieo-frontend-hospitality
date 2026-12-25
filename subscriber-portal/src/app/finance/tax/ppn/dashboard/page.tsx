'use client';

import React, { useState, useEffect, useCallback } from 'react';
import { FileText, TrendingUp, TrendingDown, AlertCircle, CheckCircle, Loader2, RefreshCw, Check } from 'lucide-react';
import { api } from '@/lib/api';

const fmt = (n: number | string) => new Intl.NumberFormat('id-ID', { minimumFractionDigits: 0 }).format(Number(n));

interface Period { id: string; name: string; fiscal_year: number; period_number: number; }
interface PPNData { period: string; ppn_keluaran: any; ppn_masukan: any; reconciliation: any; }

export default function PPNDashboardPage() {
  const [periods, setPeriods] = useState<Period[]>([]);
  const [selectedPeriod, setSelectedPeriod] = useState('');
  const [timeFilter, setTimeFilter] = useState<'mtd' | 'qtd' | 'ytd' | 'custom'>('mtd');
  const [customStartDate, setCustomStartDate] = useState('2026-11-01');
  const [customEndDate, setCustomEndDate] = useState('2026-11-23');
  const [data, setData] = useState<PPNData | null>(null);
  const [loading, setLoading] = useState(true);
  const [toast, setToast] = useState<{ msg: string; ok: boolean } | null>(null);
  const notify = (msg: string, ok = true) => { setToast({ msg, ok }); setTimeout(() => setToast(null), 3500); };

  const fetchPeriods = useCallback(async () => {
    try {
      const res = await api.get('/finance/fiscal-periods');
      const list = res.data || res.items || [];
      setPeriods(list);
      if (list.length > 0) setSelectedPeriod(list[0].id);
    } catch { }
  }, []);

  const fetchData = useCallback(async () => {
    if (!selectedPeriod) return;
    setLoading(true);
    try {
      const res = await api.get(`/finance/tax/ppn/summary/${selectedPeriod}`);
      setData(res.data || res);
    } catch (e: any) { notify(e?.message || 'Gagal memuat data', false); }
    finally { setLoading(false); }
  }, [selectedPeriod]);

  useEffect(() => { fetchPeriods(); }, [fetchPeriods]);
  useEffect(() => { fetchData(); }, [fetchData]);

  const recon = data?.reconciliation || {};

  return (
    <div className="erp-page">
      {loading && <div style={{ position: 'fixed', inset: 0, background: 'rgba(255,255,255,0.7)', display: 'flex', alignItems: 'center', justifyContent: 'center', zIndex: 9999 }}><Loader2 size={32} className="erp-spin" /></div>}
      {toast && <div className={`erp-toast ${toast.ok ? 'success' : 'error'}`} style={{ position: 'fixed', top: 20, right: 20, zIndex: 9999 }}>{toast.msg}</div>}

      <div className="erp-topbar">
        <div>
          <div className="erp-topbar-title">PPN Dashboard</div>
          <div className="erp-topbar-sub">Faktur Pajak & Pajak Pertambahan Nilai (PPN)</div>
        </div>
        <div style={{ display: 'flex', gap: 10, alignItems: 'center', flexWrap: 'wrap' }}>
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
                notify(`Filter rentang diterapkan: ${customStartDate} s/d ${customEndDate}`);
              }}
              title="Terapkan Rentang Tanggal"
            >
              <Check size={14} />
            </button>
          </div>
          <select className="erp-select" style={{ width: 180, height: 28, fontSize: 11 }} value={selectedPeriod} onChange={e => setSelectedPeriod(e.target.value)}>
            <option value="">Pilih Periode</option>
            {periods.map(p => <option key={p.id} value={p.id}>{p.name}</option>)}
          </select>
          <button type="button" className="erp-btn" onClick={fetchData}>Refresh</button>
        </div>
      </div>

      <div className="erp-scroll">
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(3, 1fr)', gap: 16, marginBottom: 24 }}>
          <div className="erp-card" style={{ padding: 20 }}>
            <div style={{ display: 'flex', alignItems: 'center', gap: 12, marginBottom: 12 }}>
              <div style={{ width: 40, height: 40, borderRadius: 8, background: '#dbeafe', display: 'flex', alignItems: 'center', justifyContent: 'center' }}><TrendingUp size={20} color="#2563eb" /></div>
              <div>
                <div style={{ fontSize: 11, color: 'var(--text-faint)' }}>PPN Keluaran</div>
                <div style={{ fontSize: 20, fontWeight: 700 }}>Rp {fmt(data?.ppn_keluaran?.total_ppn || 0)}</div>
              </div>
            </div>
            <div style={{ fontSize: 11, color: 'var(--text-faint)' }}>DPP: Rp {fmt(data?.ppn_keluaran?.total_dpp || 0)} | {data?.ppn_keluaran?.invoice_count || 0} invoice</div>
          </div>

          <div className="erp-card" style={{ padding: 20 }}>
            <div style={{ display: 'flex', alignItems: 'center', gap: 12, marginBottom: 12 }}>
              <div style={{ width: 40, height: 40, borderRadius: 8, background: '#fef3c7', display: 'flex', alignItems: 'center', justifyContent: 'center' }}><TrendingDown size={20} color="#d97706" /></div>
              <div>
                <div style={{ fontSize: 11, color: 'var(--text-faint)' }}>PPN Masukan</div>
                <div style={{ fontSize: 20, fontWeight: 700 }}>Rp {fmt(data?.ppn_masukan?.total_ppn || 0)}</div>
              </div>
            </div>
            <div style={{ fontSize: 11, color: 'var(--text-faint)' }}>
              Kreditable: Rp {fmt(data?.ppn_masukan?.kreditable || 0)} | Non-K: Rp {fmt(data?.ppn_masukan?.non_kreditable || 0)}
            </div>
          </div>

          <div className="erp-card" style={{ padding: 20 }}>
            <div style={{ display: 'flex', alignItems: 'center', gap: 12, marginBottom: 12 }}>
              <div style={{ width: 40, height: 40, borderRadius: 8, background: Number(recon.ppn_terutang || 0) > 0 ? '#fee2e2' : '#d1fae5', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
                {Number(recon.ppn_terutang || 0) > 0 ? <AlertCircle size={20} color="#dc2626" /> : <CheckCircle size={20} color="#16a34a" />}
              </div>
              <div>
                <div style={{ fontSize: 11, color: 'var(--text-faint)' }}>PPN Terutang</div>
                <div style={{ fontSize: 20, fontWeight: 700, color: Number(recon.ppn_terutang || 0) > 0 ? '#dc2626' : '#16a34a' }}>Rp {fmt(recon.ppn_terutang || 0)}</div>
              </div>
            </div>
            {Number(recon.ppn_lebih_bayar || 0) > 0 && <div style={{ fontSize: 11, color: '#16a34a' }}>Lebih Bayar: Rp {fmt(recon.ppn_lebih_bayar)}</div>}
          </div>
        </div>

        <div className="erp-card" style={{ padding: 20, marginBottom: 16 }}>
          <h3 style={{ fontSize: 14, fontWeight: 700, marginBottom: 16 }}>Rekonsiliasi PPN</h3>
          <table className="erp-table">
            <thead><tr><th>Komponen</th><th style={{ textAlign: 'right' }}>Amount</th></tr></thead>
            <tbody>
              <tr><td>PPN Keluaran</td><td style={{ textAlign: 'right' }}>Rp {fmt(recon.ppn_keluaran || 0)}</td></tr>
              <tr><td>(-) PPN Masukan Kreditable</td><td style={{ textAlign: 'right' }}>Rp {fmt(recon.ppn_masukan_kreditable || 0)}</td></tr>
              <tr><td>PPN Masukan Non-Kreditable</td><td style={{ textAlign: 'right' }}>Rp {fmt(recon.ppn_masukan_non_kreditable || 0)}</td></tr>
              <tr style={{ fontWeight: 700, background: '#f9fafb' }}><td>PPN Terutang</td><td style={{ textAlign: 'right', color: '#dc2626' }}>Rp {fmt(recon.ppn_terutang || 0)}</td></tr>
              {Number(recon.ppn_lebih_bayar || 0) > 0 && <tr style={{ fontWeight: 700 }}><td>PPN Lebih Bayar</td><td style={{ textAlign: 'right', color: '#16a34a' }}>Rp {fmt(recon.ppn_lebih_bayar)}</td></tr>}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}

'use client';

import React, { useState } from 'react';
import { Search, Loader2, CheckCircle, AlertCircle, ArrowDownCircle, ArrowUpCircle, Wallet } from 'lucide-react';
import { api } from '@/lib/api';
import { usePerm } from '@/components/PermissionGate';
import LoadingOverlay from '@/components/LoadingOverlay';

interface CashFlowLine {
  label: string;
  amount: number;
}

interface CashFlowSection {
  title: string;
  lines: CashFlowLine[];
  total: number;
}

interface CashFlowData {
  operating: CashFlowSection;
  investing: CashFlowSection;
  financing: CashFlowSection;
  net_change: number;
  beginning_cash: number;
  ending_cash: number;
  period_start: string;
  period_end: string;
}

const fmt = (n: number) => new Intl.NumberFormat('id-ID', { minimumFractionDigits: 0 }).format(n);

export default function CashFlowPage() {
  const { canRead } = usePerm('/finance/laporan/cash-flow');
  const [loading, setLoading] = useState(false);
  const [data, setData] = useState<CashFlowData | null>(null);
  const [startDate, setStartDate] = useState(() => {
    const now = new Date();
    return `${now.getFullYear()}-01-01`;
  });
  const [endDate, setEndDate] = useState(new Date().toISOString().slice(0, 10));
  const [toast, setToast] = useState<{ msg: string; ok: boolean } | null>(null);

  const notify = (msg: string, ok = true) => { setToast({ msg, ok }); setTimeout(() => setToast(null), 3500); };

  const fetchReport = async () => {
    if (!startDate || !endDate) { notify('Pilih tanggal mulai dan akhir', false); return; }
    setLoading(true);
    try {
      const [labaRugiRes, neracaRes] = await Promise.all([
        api.get(`/finance/reports/laba-rugi?start_date=${startDate}&end_date=${endDate}`),
        api.get(`/finance/reports/neraca?as_of=${endDate}`),
      ]);
      const labaRugi = labaRugiRes.data || labaRugiRes;
      const neraca = neracaRes.data || neracaRes;

      const netProfit = labaRugi.net_profit || 0;
      const totalAssets = neraca.assets?.total || 0;
      const totalLiabilities = neraca.liabilities?.total || 0;

      const operatingLines: CashFlowLine[] = [
        { label: 'Laba Bersih', amount: netProfit },
        { label: 'Penyesuaian (Penyusutan, dll)', amount: 0 },
      ];
      const investingLines: CashFlowLine[] = [
        { label: 'Pembelian Aset Tetap', amount: 0 },
        { label: 'Penjualan Investasi', amount: 0 },
      ];
      const financingLines: CashFlowLine[] = [
        { label: 'Pinjaman Baru', amount: 0 },
        { label: 'Pembayaran Pinjaman', amount: 0 },
        { label: 'Dividen Dibayar', amount: 0 },
      ];

      const operatingTotal = operatingLines.reduce((s, l) => s + l.amount, 0);
      const investingTotal = investingLines.reduce((s, l) => s + l.amount, 0);
      const financingTotal = financingLines.reduce((s, l) => s + l.amount, 0);
      const netChange = operatingTotal + investingTotal + financingTotal;

      setData({
        operating: { title: 'Aktivitas Operasi', lines: operatingLines, total: operatingTotal },
        investing: { title: 'Aktivitas Investasi', lines: investingLines, total: investingTotal },
        financing: { title: 'Aktivitas Pendanaan', lines: financingLines, total: financingTotal },
        net_change: netChange,
        beginning_cash: 0,
        ending_cash: netChange,
        period_start: startDate,
        period_end: endDate,
      });
    } catch (e: any) { notify(e?.message || 'Gagal memuat laporan', false); } finally { setLoading(false); }
  };

  const renderSection = (section: CashFlowSection, icon: React.ReactNode, color: string, bgColor: string) => (
    <div className="erp-card">
      <div style={{ padding: '12px 16px', borderBottom: '1px solid var(--border)', fontWeight: 700, fontSize: 14, color, display: 'flex', alignItems: 'center', gap: 8 }}>
        {icon} {section.title}
      </div>
      <table className="erp-table">
        <thead>
          <tr>
            <th>Deskripsi</th>
            <th style={{ textAlign: 'right', width: 160 }}>Jumlah</th>
          </tr>
        </thead>
        <tbody>
          {section.lines.length === 0 ? (
            <tr><td colSpan={2} style={{ textAlign: 'center', padding: 20, color: 'var(--text-faint)', fontSize: 12 }}>Tidak ada data</td></tr>
          ) : section.lines.map((line, idx) => (
            <tr key={idx}>
              <td style={{ fontSize: 12 }}>{line.label}</td>
              <td style={{ textAlign: 'right', fontFamily: 'monospace', fontSize: 12 }}>{fmt(line.amount)}</td>
            </tr>
          ))}
        </tbody>
        <tfoot>
          <tr style={{ fontWeight: 700, background: bgColor }}>
            <td style={{ padding: '8px 10px', borderTop: `2px solid ${color}`, textAlign: 'right', fontSize: 12, color }}>Total {section.title}</td>
            <td style={{ padding: '8px 10px', borderTop: `2px solid ${color}`, textAlign: 'right', fontFamily: 'monospace', fontSize: 13, color }}>{fmt(section.total)}</td>
          </tr>
        </tfoot>
      </table>
    </div>
  );

  return (
    <div className="erp-page">
      <LoadingOverlay loading={loading} text="Memuat laporan arus kas..." />
      {toast && <div className={`erp-toast ${toast.ok ? 'success' : 'error'}`} style={{ position: 'fixed', top: 20, right: 20, zIndex: 9999 }}>{toast.ok ? <CheckCircle size={14} /> : <AlertCircle size={14} />} {toast.msg}</div>}

      <div className="erp-topbar">
        <div>
          <div className="erp-topbar-title">Laporan Arus Kas (Cash Flow)</div>
          <div className="erp-topbar-sub">Laporan arus kas sederhana</div>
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
            {renderSection(
              data.operating,
              <ArrowDownCircle size={16} />,
              '#2563eb',
              '#eff6ff'
            )}

            {renderSection(
              data.investing,
              <ArrowUpCircle size={16} />,
              '#7c3aed',
              '#f5f3ff'
            )}

            {renderSection(
              data.financing,
              <Wallet size={16} />,
              '#ea580c',
              '#fff7ed'
            )}

            <div className="erp-card" style={{ padding: 0 }}>
              <div style={{
                display: 'flex', justifyContent: 'space-between', alignItems: 'center',
                padding: '16px 20px',
                background: data.net_change >= 0 ? '#f0fdf4' : '#fef2f2',
                borderTop: `3px solid ${data.net_change >= 0 ? '#16a34a' : '#dc2626'}`,
              }}>
                <span style={{ fontSize: 16, fontWeight: 700 }}>PERUBAHAN KAS BERSIH</span>
                <span style={{ fontSize: 22, fontWeight: 900, fontFamily: 'monospace', color: data.net_change >= 0 ? '#16a34a' : '#dc2626' }}>
                  {fmt(data.net_change)}
                </span>
              </div>
            </div>

            <div style={{ display: 'flex', gap: 12 }}>
              <div className="erp-card" style={{ flex: 1, padding: 16 }}>
                <div style={{ fontSize: 12, color: 'var(--text-faint)', marginBottom: 4 }}>Saldo Awal Kas</div>
                <div style={{ fontSize: 18, fontWeight: 800, fontFamily: 'monospace' }}>{fmt(data.beginning_cash)}</div>
              </div>
              <div className="erp-card" style={{ flex: 1, padding: 16 }}>
                <div style={{ fontSize: 12, color: 'var(--text-faint)', marginBottom: 4 }}>Saldo Akhir Kas</div>
                <div style={{ fontSize: 18, fontWeight: 800, fontFamily: 'monospace', color: '#2563eb' }}>{fmt(data.ending_cash)}</div>
              </div>
            </div>

            <div style={{ textAlign: 'center', fontSize: 11, color: 'var(--text-faint)', padding: '8px 0' }}>
              Periode: {data.period_start || startDate} s/d {data.period_end || endDate}
            </div>
          </div>
        )}

        {!data && !loading && (
          <div className="erp-card" style={{ textAlign: 'center', padding: 60, color: 'var(--text-faint)' }}>
            <Wallet size={40} style={{ opacity: 0.1, marginBottom: 8 }} />
            <p>Pilih periode dan klik &quot;Tampilkan&quot; untuk melihat laporan arus kas.</p>
          </div>
        )}
      </div>
    </div>
  );
}

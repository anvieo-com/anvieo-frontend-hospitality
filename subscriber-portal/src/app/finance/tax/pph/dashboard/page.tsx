'use client';

import React, { useState, useEffect, useCallback } from 'react';
import {
  FileText, TrendingUp, Calendar, Loader2, CheckCircle, AlertCircle,
  RefreshCw, Receipt, Landmark, Building2, Check
} from 'lucide-react';
import { api } from '@/lib/api';
import LoadingOverlay from '@/components/LoadingOverlay';

const fmt = (n: number | string) => new Intl.NumberFormat('id-ID', { minimumFractionDigits: 0 }).format(Number(n));

interface Period { id: string; name: string; fiscal_year: number; period_number: number; }
interface PPhSummary { total_bruto: number; total_pph: number; transaction_count: number; }

const PPH_CARDS = [
  { key: 'pph21', label: 'PPh 21', icon: Receipt, color: '#2563eb', bg: '#dbeafe', desc: 'Pajak Penghasilan Karyawan' },
  { key: 'pph23', label: 'PPh 23', icon: FileText, color: '#d97706', bg: '#fef3c7', desc: 'Pajak Jasa & Sewa' },
  { key: 'pph42', label: 'PPh 4(2)', icon: Landmark, color: '#7c3aed', bg: '#ede9fe', desc: 'Pajak Pemotong Lain' },
  { key: 'pph25', label: 'PPh 25', icon: Building2, color: '#16a34a', bg: '#dcfce7', desc: 'Angsuran PPh Badan' },
];

export default function PPhDashboardPage() {
  const [periods, setPeriods] = useState<Period[]>([]);
  const [selectedPeriod, setSelectedPeriod] = useState('');
  const [timeFilter, setTimeFilter] = useState<'mtd' | 'qtd' | 'ytd' | 'custom'>('mtd');
  const [customStartDate, setCustomStartDate] = useState('2026-11-01');
  const [customEndDate, setCustomEndDate] = useState('2026-11-23');
  const [summaries, setSummaries] = useState<Record<string, PPhSummary>>({});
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
      const period = periods.find(p => p.id === selectedPeriod);
      const fiscalYear = period?.fiscal_year || new Date().getFullYear();
      const [res21, res23, res42, res25] = await Promise.allSettled([
        api.get(`/finance/tax/pph21/summary/${selectedPeriod}`),
        api.get(`/finance/tax/pph23/summary/${selectedPeriod}`),
        api.get(`/finance/tax/pph42/summary/${selectedPeriod}`),
        api.get(`/finance/tax/pph25/summary/${fiscalYear}`),
      ]);
      const extract = (r: PromiseSettledResult<any>): PPhSummary => {
        if (r.status === 'fulfilled') {
          const d = r.value?.data || r.value || {};
          return { total_bruto: d.total_bruto || 0, total_pph: d.total_pph || 0, transaction_count: d.transaction_count || 0 };
        }
        return { total_bruto: 0, total_pph: 0, transaction_count: 0 };
      };
      setSummaries({
        pph21: extract(res21),
        pph23: extract(res23),
        pph42: extract(res42),
        pph25: extract(res25),
      });
    } catch (e: any) { notify(e?.message || 'Gagal memuat data', false); }
    finally { setLoading(false); }
  }, [selectedPeriod, periods]);

  useEffect(() => { fetchPeriods(); }, [fetchPeriods]);
  useEffect(() => { fetchData(); }, [fetchData]);

  const getNextDeadlines = () => {
    const now = new Date();
    const nextMonth = new Date(now.getFullYear(), now.getMonth() + 1, 1);
    const setorDate = new Date(nextMonth.getFullYear(), nextMonth.getMonth(), 10);
    const laporDate = new Date(nextMonth.getFullYear(), nextMonth.getMonth(), 20);
    return { setor: setorDate, lapor: laporDate };
  };
  const deadlines = getNextDeadlines();

  return (
    <div className="erp-page">
      <LoadingOverlay loading={loading} text="Memuat PPh Dashboard..." />
      {toast && <div className={`erp-toast ${toast.ok ? 'success' : 'error'}`} style={{ position: 'fixed', top: 20, right: 20, zIndex: 9999 }}>{toast.ok ? <CheckCircle size={14} /> : <AlertCircle size={14} />} {toast.msg}</div>}

      <div className="erp-topbar">
        <div>
          <div className="erp-topbar-title">PPh Dashboard</div>
          <div className="erp-topbar-sub">Ringkasan Pajak Penghasilan (PPh)</div>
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
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(4, 1fr)', gap: 16, marginBottom: 24 }}>
          {PPH_CARDS.map(card => {
            const s = summaries[card.key] || { total_bruto: 0, total_pph: 0, transaction_count: 0 };
            const IconComp = card.icon;
            return (
              <div key={card.key} className="erp-card" style={{ padding: 20 }}>
                <div style={{ display: 'flex', alignItems: 'center', gap: 12, marginBottom: 12 }}>
                  <div style={{ width: 40, height: 40, borderRadius: 8, background: card.bg, display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
                    <IconComp size={20} color={card.color} />
                  </div>
                  <div>
                    <div style={{ fontSize: 11, color: 'var(--text-faint)' }}>{card.label}</div>
                    <div style={{ fontSize: 20, fontWeight: 700 }}>Rp {fmt(s.total_pph)}</div>
                  </div>
                </div>
                <div style={{ fontSize: 11, color: 'var(--text-faint)' }}>
                  Bruto: Rp {fmt(s.total_bruto)} | {s.transaction_count} transaksi
                </div>
              </div>
            );
          })}
        </div>

        <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 16, marginBottom: 16 }}>
          <div className="erp-card" style={{ padding: 20 }}>
            <h3 style={{ fontSize: 14, fontWeight: 700, marginBottom: 16, display: 'flex', alignItems: 'center', gap: 8 }}>
              <TrendingUp size={16} color="#2563eb" /> Rekapitulasi PPh
            </h3>
            <table className="erp-table">
              <thead><tr><th>Jenis PPh</th><th style={{ textAlign: 'right' }}>Bruto</th><th style={{ textAlign: 'right' }}>PPh</th><th style={{ textAlign: 'center' }}>Transaksi</th></tr></thead>
              <tbody>
                {PPH_CARDS.map(card => {
                  const s = summaries[card.key] || { total_bruto: 0, total_pph: 0, transaction_count: 0 };
                  return (
                    <tr key={card.key}>
                      <td style={{ fontWeight: 600, fontSize: 12 }}>{card.label}</td>
                      <td style={{ textAlign: 'right', fontFamily: 'monospace', fontSize: 12 }}>{fmt(s.total_bruto)}</td>
                      <td style={{ textAlign: 'right', fontFamily: 'monospace', fontSize: 12, fontWeight: 600 }}>{fmt(s.total_pph)}</td>
                      <td style={{ textAlign: 'center', fontSize: 12 }}>{s.transaction_count}</td>
                    </tr>
                  );
                })}
              </tbody>
              <tfoot>
                <tr style={{ fontWeight: 700, background: '#f9fafb' }}>
                  <td style={{ fontSize: 12 }}>Total</td>
                  <td style={{ textAlign: 'right', fontFamily: 'monospace', fontSize: 12 }}>{fmt(PPH_CARDS.reduce((s, c) => s + (summaries[c.key]?.total_bruto || 0), 0))}</td>
                  <td style={{ textAlign: 'right', fontFamily: 'monospace', fontSize: 12 }}>{fmt(PPH_CARDS.reduce((s, c) => s + (summaries[c.key]?.total_pph || 0), 0))}</td>
                  <td style={{ textAlign: 'center', fontSize: 12 }}>{PPH_CARDS.reduce((s, c) => s + (summaries[c.key]?.transaction_count || 0), 0)}</td>
                </tr>
              </tfoot>
            </table>
          </div>

          <div className="erp-card" style={{ padding: 20 }}>
            <h3 style={{ fontSize: 14, fontWeight: 700, marginBottom: 16, display: 'flex', alignItems: 'center', gap: 8 }}>
              <Calendar size={16} color="#d97706" /> Kalender Pajak
            </h3>
            <div style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
              <div style={{ display: 'flex', alignItems: 'center', gap: 12, padding: '12px 16px', background: '#fef3c7', borderRadius: 8, border: '1px solid #fde68a' }}>
                <div style={{ width: 40, height: 40, borderRadius: 8, background: '#fff', display: 'flex', alignItems: 'center', justifyContent: 'center', fontWeight: 800, fontSize: 18, color: '#d97706' }}>10</div>
                <div>
                  <div style={{ fontWeight: 700, fontSize: 13 }}>Batas Setor PPh</div>
                  <div style={{ fontSize: 11, color: 'var(--text-faint)' }}>{deadlines.setor.toLocaleDateString('id-ID', { weekday: 'long', day: 'numeric', month: 'long', year: 'numeric' })}</div>
                </div>
              </div>
              <div style={{ display: 'flex', alignItems: 'center', gap: 12, padding: '12px 16px', background: '#dbeafe', borderRadius: 8, border: '1px solid #bfdbfe' }}>
                <div style={{ width: 40, height: 40, borderRadius: 8, background: '#fff', display: 'flex', alignItems: 'center', justifyContent: 'center', fontWeight: 800, fontSize: 18, color: '#2563eb' }}>20</div>
                <div>
                  <div style={{ fontWeight: 700, fontSize: 13 }}>Batas Lapor SPT</div>
                  <div style={{ fontSize: 11, color: 'var(--text-faint)' }}>{deadlines.lapor.toLocaleDateString('id-ID', { weekday: 'long', day: 'numeric', month: 'long', year: 'numeric' })}</div>
                </div>
              </div>
              <div style={{ padding: '10px 14px', background: '#f8fafc', borderRadius: 8, fontSize: 11, color: 'var(--text-faint)', lineHeight: 1.6 }}>
                <strong>Catatan:</strong> Batas waktu setor PPh adalah tanggal 10 bulan berikutnya. Batas waktu lapor SPT Masa PPh adalah tanggal 20 bulan berikutnya. Pastikan pembayaran dan pelaporan dilakukan tepat waktu untuk menghindari denda keterlambatan.
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}

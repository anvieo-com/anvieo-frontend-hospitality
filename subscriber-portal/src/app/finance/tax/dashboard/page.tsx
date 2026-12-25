'use client';

import React, { useState, useEffect, useCallback } from 'react';
import {
  TrendingUp, TrendingDown, AlertCircle, CheckCircle, Loader2, RefreshCw,
  Receipt, FileText, Building2, Calendar, Clock, ArrowRight,
  FileInput, FileOutput, Scissors, Banknote, FileCheck, CalendarDays, Check
} from 'lucide-react';
import { api } from '@/lib/api';
import { usePerm } from '@/components/PermissionGate';
import LoadingOverlay from '@/components/LoadingOverlay';

const formatRupiah = (n: number | string): string => {
  const num = typeof n === 'string' ? parseFloat(n) || 0 : n;
  return new Intl.NumberFormat('id-ID', { minimumFractionDigits: 0, maximumFractionDigits: 0 }).format(num);
};

interface Period {
  id: string;
  name: string;
  fiscal_year: number;
  period_number: number;
}

interface SummaryCard {
  label: string;
  value: number;
  color: string;
  bg: string;
  icon: React.ElementType;
  borderColor: string;
}

interface DeadlineItem {
  id: string;
  tax_type: string;
  description: string;
  due_date: string;
  action: 'setor' | 'lapor';
  status: 'pending' | 'done' | 'overdue';
}

interface TaxTransaction {
  id: string;
  date: string;
  type: string;
  reference: string;
  amount: number;
  status: 'posted' | 'draft' | 'void';
}

const SUMMARY_CARDS: Omit<SummaryCard, 'value'>[] = [
  { label: 'PPN Keluaran', color: '#2563eb', bg: '#dbeafe', icon: TrendingUp, borderColor: '#93c5fd' },
  { label: 'PPN Masukan', color: '#16a34a', bg: '#dcfce7', icon: TrendingDown, borderColor: '#86efac' },
  { label: 'PPN Terutang', color: '#dc2626', bg: '#fee2e2', icon: AlertCircle, borderColor: '#fca5a5' },
  { label: 'PPh 21', color: '#7c3aed', bg: '#ede9fe', icon: Receipt, borderColor: '#c4b5fd' },
  { label: 'PPh 23', color: '#d97706', bg: '#fef3c7', icon: FileText, borderColor: '#fcd34d' },
  { label: 'PPh 25', color: '#0d9488', bg: '#ccfbf1', icon: Building2, borderColor: '#5eead4' },
];

const QUICK_ACTIONS = [
  { label: 'Generate Faktur Keluaran', icon: FileOutput, href: '/finance/tax/ppn/keluaran', color: '#2563eb' },
  { label: 'Input Faktur Masukan', icon: FileInput, href: '/finance/tax/ppn/masukan', color: '#16a34a' },
  { label: 'Generate Bukti Potong', icon: Scissors, href: '/finance/tax/pph/bukti-potong', color: '#7c3aed' },
  { label: 'Input Setoran PPh 25', icon: Banknote, href: '/finance/tax/pph/pph25', color: '#d97706' },
  { label: 'Generate SPT', icon: FileCheck, href: '/finance/tax/spt-tahunan', color: '#dc2626' },
  { label: 'View Calendar', icon: CalendarDays, href: '/finance/tax/calendar', color: '#0d9488' },
];

const getDeadlineStatusColor = (status: string) => {
  if (status === 'done') return { bg: '#dcfce7', color: '#16a34a', border: '#86efac' };
  if (status === 'overdue') return { bg: '#fee2e2', color: '#dc2626', border: '#fca5a5' };
  return { bg: '#fef3c7', color: '#d97706', border: '#fcd34d' };
};

const getTransactionStatusBadge = (status: string) => {
  if (status === 'posted') return { bg: '#dcfce7', color: '#16a34a', label: 'Posted' };
  if (status === 'draft') return { bg: '#fef3c7', color: '#d97706', label: 'Draft' };
  return { bg: '#f1f5f9', color: '#64748b', label: 'Void' };
};

export default function TaxDashboardPage() {
  const { canRead } = usePerm('/finance/tax/dashboard');
  const [periods, setPeriods] = useState<Period[]>([]);
  const [selectedPeriod, setSelectedPeriod] = useState('');
  const [timeFilter, setTimeFilter] = useState<'mtd' | 'qtd' | 'ytd' | 'custom'>('mtd');
  const [customStartDate, setCustomStartDate] = useState('2026-11-01');
  const [customEndDate, setCustomEndDate] = useState('2026-11-23');
  const [summaries, setSummaries] = useState<Record<string, number>>({});
  const [deadlines, setDeadlines] = useState<DeadlineItem[]>([]);
  const [transactions, setTransactions] = useState<TaxTransaction[]>([]);
  const [loading, setLoading] = useState(true);
  const [toast, setToast] = useState<{ msg: string; ok: boolean } | null>(null);

  const notify = (msg: string, ok = true) => {
    setToast({ msg, ok });
    setTimeout(() => setToast(null), 3500);
  };

  const fetchPeriods = useCallback(async () => {
    try {
      const res = await api.get('/finance/fiscal-periods');
      const list = res.data || res.items || [];
      setPeriods(list);
      if (list.length > 0) setSelectedPeriod(list[0].id);
    } catch { }
  }, []);

  const fetchData = useCallback(async () => {
    if (!selectedPeriod) { setLoading(false); return; }
    setLoading(true);
    try {
      const [sumRes, deadRes, txRes] = await Promise.allSettled([
        api.get(`/finance/tax/dashboard/summary/${selectedPeriod}`),
        api.get(`/finance/tax/dashboard/deadlines/${selectedPeriod}`),
        api.get(`/finance/tax/dashboard/transactions/${selectedPeriod}`),
      ]);

      if (sumRes.status === 'fulfilled') {
        const d = sumRes.value?.data || sumRes.value || {};
        setSummaries({
          ppn_keluaran: d.ppn_keluaran || 0,
          ppn_masukan: d.ppn_masukan || 0,
          ppn_terutang: d.ppn_terutang || 0,
          pph21: d.pph21 || 0,
          pph23: d.pph23 || 0,
          pph25: d.pph25 || 0,
        });
      }

      if (deadRes.status === 'fulfilled') {
        setDeadlines(deadRes.value?.data || deadRes.value?.items || []);
      }

      if (txRes.status === 'fulfilled') {
        setTransactions(txRes.value?.data || txRes.value?.items || []);
      }
    } catch (e: any) {
      notify(e?.message || 'Gagal memuat data', false);
    } finally {
      setLoading(false);
    }
  }, [selectedPeriod]);

  useEffect(() => { fetchPeriods(); }, [fetchPeriods]);
  useEffect(() => { fetchData(); }, [fetchData]);

  const cardValues: SummaryCard[] = SUMMARY_CARDS.map((c, i) => ({
    ...c,
    value: [summaries.ppn_keluaran, summaries.ppn_masukan, summaries.ppn_terutang, summaries.pph21, summaries.pph23, summaries.pph25][i] || 0,
  }));

  return (
    <div className="erp-page">
      <LoadingOverlay loading={loading} text="Memuat Dashboard Pajak..." />
      {toast && (
        <div className={`erp-toast ${toast.ok ? 'success' : 'error'}`} style={{ position: 'fixed', top: 20, right: 20, zIndex: 9999 }}>
          {toast.ok ? <CheckCircle size={14} /> : <AlertCircle size={14} />} {toast.msg}
        </div>
      )}

      <div className="erp-topbar">
        <div>
          <div className="erp-topbar-title">Dashboard Pajak</div>
          <div className="erp-topbar-sub">Ringkasan Kewajiban & Pelaporan Pajak</div>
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
          <select
            className="erp-select"
            style={{ width: 180, height: 28, fontSize: 11 }}
            value={selectedPeriod}
            onChange={e => setSelectedPeriod(e.target.value)}
          >
            <option value="">Pilih Periode</option>
            {periods.map(p => (
              <option key={p.id} value={p.id}>{p.name}</option>
            ))}
          </select>
          <button type="button" className="erp-btn" onClick={fetchData} disabled={loading}>
            Refresh
          </button>
        </div>
      </div>

      <div className="erp-scroll">
        {/* Summary Cards */}
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(3, 1fr)', gap: 16, marginBottom: 24 }}>
          {cardValues.map(card => {
            const IconComp = card.icon;
            return (
              <div
                key={card.label}
                className="erp-card"
                style={{
                  padding: 20,
                  borderLeft: `4px solid ${card.borderColor}`,
                }}
              >
                <div style={{ display: 'flex', alignItems: 'center', gap: 12, marginBottom: 12 }}>
                  <div style={{
                    width: 40, height: 40, borderRadius: 8,
                    background: card.bg,
                    display: 'flex', alignItems: 'center', justifyContent: 'center',
                  }}>
                    <IconComp size={20} color={card.color} />
                  </div>
                  <div>
                    <div style={{ fontSize: 11, color: 'var(--text-faint)', fontWeight: 600 }}>{card.label}</div>
                    <div style={{ fontSize: 20, fontWeight: 700, color: card.color }}>
                      Rp {formatRupiah(card.value)}
                    </div>
                  </div>
                </div>
                <div style={{ fontSize: 11, color: 'var(--text-faint)' }}>
                  Periode: {periods.find(p => p.id === selectedPeriod)?.name || '-'}
                </div>
              </div>
            );
          })}
        </div>

        {/* Upcoming Deadlines & Quick Actions Row */}
        <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 16, marginBottom: 24 }}>
          {/* Upcoming Deadlines */}
          <div className="erp-card" style={{ padding: 0, overflow: 'hidden' }}>
            <div style={{
              padding: '14px 20px',
              borderBottom: '1px solid var(--border)',
              display: 'flex', alignItems: 'center', gap: 8,
            }}>
              <Calendar size={16} color="#d97706" />
              <span style={{ fontSize: 14, fontWeight: 700 }}>Jatuh Tempo Bulan Ini</span>
            </div>
            <div style={{ padding: 16 }}>
              {deadlines.length === 0 && (
                <div style={{ textAlign: 'center', padding: '32px 0', color: 'var(--text-faint)' }}>
                  <Calendar size={32} style={{ opacity: 0.15, marginBottom: 8 }} />
                  <p style={{ fontSize: 13 }}>Tidak ada jatuh tempo bulan ini</p>
                </div>
              )}
              {deadlines.length > 0 && (
                <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
                  {deadlines.map(dl => {
                    const colors = getDeadlineStatusColor(dl.status);
                    return (
                      <div
                        key={dl.id}
                        style={{
                          display: 'flex', alignItems: 'center', justifyContent: 'space-between',
                          padding: '10px 14px', borderRadius: 8,
                          background: colors.bg, border: `1px solid ${colors.border}`,
                        }}
                      >
                        <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
                          <div style={{
                            width: 32, height: 32, borderRadius: 6,
                            background: '#fff', display: 'flex', alignItems: 'center', justifyContent: 'center',
                            boxShadow: '0 1px 2px rgba(0,0,0,0.05)',
                          }}>
                            {dl.status === 'done' ? <CheckCircle size={16} color={colors.color} /> :
                              dl.status === 'overdue' ? <AlertCircle size={16} color={colors.color} /> :
                                <Clock size={16} color={colors.color} />}
                          </div>
                          <div>
                            <div style={{ fontSize: 12, fontWeight: 700, color: colors.color }}>{dl.tax_type}</div>
                            <div style={{ fontSize: 11, color: 'var(--text-faint)' }}>{dl.description}</div>
                          </div>
                        </div>
                        <div style={{ textAlign: 'right' }}>
                          <div style={{ fontSize: 11, fontWeight: 600, color: colors.color }}>
                            {dl.action === 'setor' ? 'Setor' : 'Lapor'}: {dl.due_date}
                          </div>
                          <span style={{
                            display: 'inline-block', padding: '1px 8px', borderRadius: 10,
                            fontSize: 10, fontWeight: 700, background: colors.bg, color: colors.color,
                            border: `1px solid ${colors.border}`, marginTop: 2,
                          }}>
                            {dl.status === 'done' ? 'Selesai' : dl.status === 'overdue' ? 'Terlambat' : 'Pending'}
                          </span>
                        </div>
                      </div>
                    );
                  })}
                </div>
              )}
            </div>
          </div>

          {/* Quick Actions */}
          <div className="erp-card" style={{ padding: 0, overflow: 'hidden' }}>
            <div style={{
              padding: '14px 20px',
              borderBottom: '1px solid var(--border)',
              display: 'flex', alignItems: 'center', gap: 8,
            }}>
              <ArrowRight size={16} color="#2563eb" />
              <span style={{ fontSize: 14, fontWeight: 700 }}>Aksi Cepat</span>
            </div>
            <div style={{ padding: 16 }}>
              <div style={{ display: 'grid', gridTemplateColumns: 'repeat(2, 1fr)', gap: 10 }}>
                {QUICK_ACTIONS.map(action => {
                  const IconComp = action.icon;
                  return (
                    <a
                      key={action.label}
                      href={action.href}
                      style={{
                        display: 'flex', alignItems: 'center', gap: 10,
                        padding: '12px 14px', borderRadius: 8,
                        background: '#f8fafc', border: '1px solid var(--border)',
                        textDecoration: 'none', color: 'inherit',
                        transition: 'all 0.15s',
                        cursor: 'pointer',
                      }}
                      onMouseEnter={e => {
                        (e.currentTarget as HTMLElement).style.borderColor = action.color;
                        (e.currentTarget as HTMLElement).style.background = '#fff';
                      }}
                      onMouseLeave={e => {
                        (e.currentTarget as HTMLElement).style.borderColor = 'var(--border)';
                        (e.currentTarget as HTMLElement).style.background = '#f8fafc';
                      }}
                    >
                      <div style={{
                        width: 32, height: 32, borderRadius: 6,
                        background: `${action.color}15`,
                        display: 'flex', alignItems: 'center', justifyContent: 'center',
                      }}>
                        <IconComp size={16} color={action.color} />
                      </div>
                      <span style={{ fontSize: 12, fontWeight: 600 }}>{action.label}</span>
                    </a>
                  );
                })}
              </div>
            </div>
          </div>
        </div>

        {/* Recent Transactions */}
        <div className="erp-card" style={{ padding: 0, overflow: 'hidden' }}>
          <div style={{
            padding: '14px 20px',
            borderBottom: '1px solid var(--border)',
            display: 'flex', alignItems: 'center', justifyContent: 'space-between',
          }}>
            <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
              <FileText size={16} color="#7c3aed" />
              <span style={{ fontSize: 14, fontWeight: 700 }}>Transaksi Terakhir</span>
            </div>
            <span style={{ fontSize: 11, color: 'var(--text-faint)' }}>10 transaksi terakhir</span>
          </div>
          <div style={{ overflowX: 'auto' }}>
            <table className="erp-table" style={{ marginBottom: 0 }}>
              <thead>
                <tr>
                  <th style={{ width: 120 }}>Tanggal</th>
                  <th style={{ width: 100 }}>Tipe</th>
                  <th>Referensi</th>
                  <th style={{ textAlign: 'right', width: 160 }}>Jumlah</th>
                  <th style={{ textAlign: 'center', width: 100 }}>Status</th>
                </tr>
              </thead>
              <tbody>
                {transactions.length === 0 && (
                  <tr>
                    <td colSpan={5} style={{ textAlign: 'center', padding: 40, color: 'var(--text-faint)' }}>
                      <FileText size={32} style={{ opacity: 0.15, marginBottom: 8 }} />
                      <p style={{ fontSize: 13 }}>Belum ada transaksi pajak</p>
                    </td>
                  </tr>
                )}
                {transactions.map(tx => {
                  const badge = getTransactionStatusBadge(tx.status);
                  return (
                    <tr key={tx.id}>
                      <td style={{ fontSize: 12, fontFamily: 'monospace' }}>{tx.date}</td>
                      <td>
                        <span style={{
                          padding: '2px 8px', borderRadius: 4, fontSize: 11, fontWeight: 700,
                          background: '#f1f5f9', color: '#475569',
                        }}>
                          {tx.type}
                        </span>
                      </td>
                      <td style={{ fontSize: 12 }}>{tx.reference}</td>
                      <td style={{ textAlign: 'right', fontFamily: 'monospace', fontSize: 12, fontWeight: 600 }}>
                        Rp {formatRupiah(tx.amount)}
                      </td>
                      <td style={{ textAlign: 'center' }}>
                        <span style={{
                          padding: '2px 10px', borderRadius: 10, fontSize: 10, fontWeight: 700,
                          background: badge.bg, color: badge.color,
                        }}>
                          {badge.label}
                        </span>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </div>
      </div>
    </div>
  );
}

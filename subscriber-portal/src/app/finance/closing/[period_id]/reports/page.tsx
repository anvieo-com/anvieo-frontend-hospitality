'use client';

import React, { useState, useEffect, useCallback } from 'react';
import { FileText, ArrowLeft, Loader2, Download, TrendingUp, TrendingDown, Scale } from 'lucide-react';
import { api } from '@/lib/api';
import { usePerm } from '@/components/PermissionGate';
import LoadingOverlay from '@/components/LoadingOverlay';
import { useParams } from 'next/navigation';

const fmt = (n: number | string) => new Intl.NumberFormat('id-ID', { minimumFractionDigits: 0 }).format(Number(n));

export default function ClosingReportsPage() {
  const params = useParams();
  const periodId = params.period_id as string;
  const { canRead } = usePerm('/finance/closing');

  const [data, setData] = useState<any>(null);
  const [loading, setLoading] = useState(true);
  const [activeTab, setActiveTab] = useState('trial_balance');
  const [toast, setToast] = useState<{ msg: string; ok: boolean } | null>(null);
  const notify = (msg: string, ok = true) => { setToast({ msg, ok }); setTimeout(() => setToast(null), 3500); };

  const fetchData = useCallback(async () => {
    setLoading(true);
    try {
      const res = await api.get(`/finance/closing/reports/${periodId}`);
      setData(res.data || res);
    } catch (e: any) { notify(e?.message || 'Gagal memuat laporan', false); }
    finally { setLoading(false); }
  }, [periodId]);

  useEffect(() => { fetchData(); }, [fetchData]);

  const tabs = [
    { id: 'trial_balance', label: 'Trial Balance', icon: Scale },
    { id: 'labar_rugi', label: 'Laba Rugi', icon: TrendingUp },
    { id: 'neraca', label: 'Neraca', icon: TrendingDown },
  ];

  return (
    <div className="erp-page">
      <LoadingOverlay loading={loading} text="Memuat laporan closing..." />
      {toast && <div className={`erp-toast ${toast.ok ? 'success' : 'error'}`} style={{ position: 'fixed', top: 20, right: 20, zIndex: 9999 }}>{toast.msg}</div>}

      <div className="erp-topbar">
        <div style={{ display: 'flex', alignItems: 'center', gap: 12 }}>
          <button className="erp-btn-icon" onClick={() => window.location.href = `/finance/closing/${periodId}`}><ArrowLeft size={16} /></button>
          <div>
            <div className="erp-topbar-title">Laporan Closing — {data?.period || '...'}</div>
            <div className="erp-topbar-sub">{data?.period_start || ''} s/d {data?.period_end || ''}</div>
          </div>
        </div>
      </div>

      <div className="erp-scroll">
        <div style={{ display: 'flex', gap: 8, marginBottom: 16 }}>
          {tabs.map(tab => {
            const Icon = tab.icon;
            return (
              <button key={tab.id} className="erp-btn" style={{ background: activeTab === tab.id ? '#2563eb' : '#fff', color: activeTab === tab.id ? '#fff' : '#374151', border: activeTab === tab.id ? '1px solid #2563eb' : '1px solid var(--border)' }} onClick={() => setActiveTab(tab.id)}>
                <Icon size={14} /> {tab.label}
              </button>
            );
          })}
        </div>

        {data && activeTab === 'trial_balance' && (
          <div className="erp-card">
            <div style={{ padding: '12px 16px', borderBottom: '1px solid var(--border)', display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
              <h3 style={{ fontSize: 14, fontWeight: 700 }}>Neraca Saldo (Trial Balance)</h3>
              <span style={{ padding: '2px 8px', borderRadius: 10, fontSize: 10, fontWeight: 700, background: data.trial_balance?.is_balanced ? '#d1fae5' : '#fee2e2', color: data.trial_balance?.is_balanced ? '#059669' : '#dc2626' }}>{data.trial_balance?.is_balanced ? 'BALANCED' : 'UNBALANCED'}</span>
            </div>
            <table className="erp-table">
              <thead><tr><th>Kode</th><th>Nama Akun</th><th>Tipe</th><th style={{ textAlign: 'right' }}>Debit</th><th style={{ textAlign: 'right' }}>Kredit</th><th style={{ textAlign: 'right' }}>Saldo</th></tr></thead>
              <tbody>
                {(data.trial_balance?.lines || []).map((line: any, i: number) => (
                  <tr key={i}>
                    <td style={{ fontFamily: 'monospace', fontSize: 12 }}>{line.account_code}</td>
                    <td>{line.account_name}</td>
                    <td><span style={{ fontSize: 10, padding: '1px 6px', borderRadius: 8, background: '#f3f4f6' }}>{line.account_type}</span></td>
                    <td style={{ textAlign: 'right' }}>{line.debit > 0 ? fmt(line.debit) : ''}</td>
                    <td style={{ textAlign: 'right' }}>{line.credit > 0 ? fmt(line.credit) : ''}</td>
                    <td style={{ textAlign: 'right', fontWeight: 600, color: line.balance >= 0 ? '#059669' : '#dc2626' }}>{fmt(line.balance)}</td>
                  </tr>
                ))}
              </tbody>
              <tfoot>
                <tr style={{ fontWeight: 700, background: '#f9fafb' }}>
                  <td colSpan={3}>Total</td>
                  <td style={{ textAlign: 'right' }}>{fmt(data.trial_balance?.total_debit || 0)}</td>
                  <td style={{ textAlign: 'right' }}>{fmt(data.trial_balance?.total_credit || 0)}</td>
                  <td></td>
                </tr>
              </tfoot>
            </table>
          </div>
        )}

        {data && activeTab === 'labar_rugi' && (
          <div>
            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(3, 1fr)', gap: 16, marginBottom: 16 }}>
              <div className="erp-card" style={{ padding: 16 }}>
                <div style={{ fontSize: 11, color: 'var(--text-faint)' }}>Total Pendapatan</div>
                <div style={{ fontSize: 20, fontWeight: 700, color: '#059669' }}>Rp {fmt(data.labar_rugi?.total_revenue || 0)}</div>
              </div>
              <div className="erp-card" style={{ padding: 16 }}>
                <div style={{ fontSize: 11, color: 'var(--text-faint)' }}>Total Beban</div>
                <div style={{ fontSize: 20, fontWeight: 700, color: '#dc2626' }}>Rp {fmt(data.labar_rugi?.total_expense || 0)}</div>
              </div>
              <div className="erp-card" style={{ padding: 16 }}>
                <div style={{ fontSize: 11, color: 'var(--text-faint)' }}>Laba Bersih</div>
                <div style={{ fontSize: 20, fontWeight: 700, color: (data.labar_rugi?.net_income || 0) >= 0 ? '#059669' : '#dc2626' }}>Rp {fmt(data.labar_rugi?.net_income || 0)}</div>
              </div>
            </div>

            <div className="erp-card" style={{ marginBottom: 16 }}>
              <h3 style={{ fontSize: 14, fontWeight: 700, padding: '12px 16px', borderBottom: '1px solid var(--border)' }}>Pendapatan</h3>
              <table className="erp-table">
                <thead><tr><th>Kode</th><th>Nama Akun</th><th style={{ textAlign: 'right' }}>Amount</th></tr></thead>
                <tbody>
                  {(data.labar_rugi?.revenue || []).map((item: any, i: number) => (
                    <tr key={i}><td style={{ fontFamily: 'monospace', fontSize: 12 }}>{item.account_code}</td><td>{item.account_name}</td><td style={{ textAlign: 'right' }}>Rp {fmt(Math.abs(item.balance))}</td></tr>
                  ))}
                </tbody>
                <tfoot><tr style={{ fontWeight: 700, background: '#f0fdf4' }}><td colSpan={2}>Total Pendapatan</td><td style={{ textAlign: 'right' }}>Rp {fmt(data.labar_rugi?.total_revenue || 0)}</td></tr></tfoot>
              </table>
            </div>

            <div className="erp-card">
              <h3 style={{ fontSize: 14, fontWeight: 700, padding: '12px 16px', borderBottom: '1px solid var(--border)' }}>Beban</h3>
              <table className="erp-table">
                <thead><tr><th>Kode</th><th>Nama Akun</th><th style={{ textAlign: 'right' }}>Amount</th></tr></thead>
                <tbody>
                  {(data.labar_rugi?.expenses || []).map((item: any, i: number) => (
                    <tr key={i}><td style={{ fontFamily: 'monospace', fontSize: 12 }}>{item.account_code}</td><td>{item.account_name}</td><td style={{ textAlign: 'right' }}>Rp {fmt(Math.abs(item.balance))}</td></tr>
                  ))}
                </tbody>
                <tfoot><tr style={{ fontWeight: 700, background: '#fef2f2' }}><td colSpan={2}>Total Beban</td><td style={{ textAlign: 'right' }}>Rp {fmt(data.labar_rugi?.total_expense || 0)}</td></tr></tfoot>
              </table>
            </div>
          </div>
        )}

        {data && activeTab === 'neraca' && (
          <div>
            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(3, 1fr)', gap: 16, marginBottom: 16 }}>
              <div className="erp-card" style={{ padding: 16 }}>
                <div style={{ fontSize: 11, color: 'var(--text-faint)' }}>Total Aset</div>
                <div style={{ fontSize: 20, fontWeight: 700 }}>Rp {fmt(data.neraca?.total_assets || 0)}</div>
              </div>
              <div className="erp-card" style={{ padding: 16 }}>
                <div style={{ fontSize: 11, color: 'var(--text-faint)' }}>Total Liabilitas</div>
                <div style={{ fontSize: 20, fontWeight: 700 }}>Rp {fmt(data.neraca?.total_liabilities || 0)}</div>
              </div>
              <div className="erp-card" style={{ padding: 16 }}>
                <div style={{ fontSize: 11, color: 'var(--text-faint)' }}>Total Ekuitas</div>
                <div style={{ fontSize: 20, fontWeight: 700 }}>Rp {fmt(data.neraca?.total_equity || 0)}</div>
              </div>
            </div>

            {[
              { title: 'Aset', items: data.neraca?.assets || [], total: data.neraca?.total_assets || 0, bg: '#eff6ff' },
              { title: 'Liabilitas', items: data.neraca?.liabilities || [], total: data.neraca?.total_liabilities || 0, bg: '#fef3c7' },
              { title: 'Ekuitas', items: data.neraca?.equity || [], total: data.neraca?.total_equity || 0, bg: '#d1fae5' },
            ].map(section => (
              <div key={section.title} className="erp-card" style={{ marginBottom: 16 }}>
                <h3 style={{ fontSize: 14, fontWeight: 700, padding: '12px 16px', borderBottom: '1px solid var(--border)' }}>{section.title}</h3>
                <table className="erp-table">
                  <thead><tr><th>Kode</th><th>Nama Akun</th><th style={{ textAlign: 'right' }}>Saldo</th></tr></thead>
                  <tbody>
                    {section.items.map((item: any, i: number) => (
                      <tr key={i}><td style={{ fontFamily: 'monospace', fontSize: 12 }}>{item.account_code}</td><td>{item.account_name}</td><td style={{ textAlign: 'right' }}>Rp {fmt(Math.abs(item.balance))}</td></tr>
                    ))}
                  </tbody>
                  <tfoot><tr style={{ fontWeight: 700, background: section.bg }}><td colSpan={2}>Total {section.title}</td><td style={{ textAlign: 'right' }}>Rp {fmt(Math.abs(section.total))}</td></tr></tfoot>
                </table>
              </div>
            ))}
          </div>
        )}

        {!data && !loading && (
          <div className="erp-card" style={{ padding: 40, textAlign: 'center' }}>
            <FileText size={32} style={{ opacity: 0.3, marginBottom: 8 }} />
            <p style={{ color: 'var(--text-faint)' }}>Tidak ada data laporan</p>
          </div>
        )}
      </div>
    </div>
  );
}

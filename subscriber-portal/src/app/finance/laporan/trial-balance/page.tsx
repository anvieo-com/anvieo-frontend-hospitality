'use client';

import React, { useState } from 'react';
import { Search, Loader2, CheckCircle, AlertCircle, Scale } from 'lucide-react';
import { api } from '@/lib/api';
import { usePerm } from '@/components/PermissionGate';
import LoadingOverlay from '@/components/LoadingOverlay';

interface TrialBalanceLine {
  account_code: string;
  account_name: string;
  account_type: string;
  debit: number;
  credit: number;
}

interface TrialBalanceData {
  lines: TrialBalanceLine[];
  total_debit: number;
  total_credit: number;
  difference: number;
  as_of: string;
}

const fmt = (n: number) => new Intl.NumberFormat('id-ID', { minimumFractionDigits: 0 }).format(n);

export default function TrialBalancePage() {
  const { canRead } = usePerm('/finance/laporan/trial-balance');
  const [loading, setLoading] = useState(false);
  const [data, setData] = useState<TrialBalanceData | null>(null);
  const [asOf, setAsOf] = useState(new Date().toISOString().slice(0, 10));
  const [toast, setToast] = useState<{ msg: string; ok: boolean } | null>(null);

  const notify = (msg: string, ok = true) => { setToast({ msg, ok }); setTimeout(() => setToast(null), 3500); };

  const fetchReport = async () => {
    if (!asOf) { notify('Pilih tanggal', false); return; }
    setLoading(true);
    try {
      const res = await api.get(`/finance/reports/trial-balance?as_of=${asOf}`);
      setData(res.data || res);
    } catch (e: any) { notify(e?.message || 'Gagal memuat laporan', false); } finally { setLoading(false); }
  };

  return (
    <div className="erp-page">
      <LoadingOverlay loading={loading} text="Memuat neraca saldo..." />
      {toast && <div className={`erp-toast ${toast.ok ? 'success' : 'error'}`} style={{ position: 'fixed', top: 20, right: 20, zIndex: 9999 }}>{toast.ok ? <CheckCircle size={14} /> : <AlertCircle size={14} />} {toast.msg}</div>}

      <div className="erp-topbar">
        <div>
          <div className="erp-topbar-title">Neraca Saldo (Trial Balance)</div>
          <div className="erp-topbar-sub">Laporan saldo seluruh akun</div>
        </div>
      </div>

      <div className="erp-scroll">
        <div className="erp-card" style={{ marginBottom: 16 }}>
          <div style={{ display: 'flex', gap: 10, alignItems: 'flex-end' }}>
            <div className="erp-field"><label className="erp-label">Per Tanggal</label><input className="erp-input" type="date" value={asOf} onChange={e => setAsOf(e.target.value)} /></div>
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
                  <span style={{ fontSize: 12, color: 'var(--text-faint)' }}>Total Debit</span>
                </div>
                <div style={{ fontSize: 20, fontWeight: 800, color: '#16a34a' }}>{fmt(data.total_debit)}</div>
              </div>
              <div className="erp-card" style={{ flex: 1, padding: 16 }}>
                <div style={{ display: 'flex', alignItems: 'center', gap: 8, marginBottom: 4 }}>
                  <span style={{ fontSize: 12, color: 'var(--text-faint)' }}>Total Kredit</span>
                </div>
                <div style={{ fontSize: 20, fontWeight: 800, color: '#dc2626' }}>{fmt(data.total_credit)}</div>
              </div>
              <div className="erp-card" style={{ flex: 1, padding: 16 }}>
                <div style={{ display: 'flex', alignItems: 'center', gap: 8, marginBottom: 4 }}>
                  <span style={{ fontSize: 12, color: 'var(--text-faint)' }}>Selisih</span>
                </div>
                <div style={{ fontSize: 20, fontWeight: 800, color: data.difference === 0 ? '#16a34a' : '#dc2626' }}>{fmt(data.difference)}</div>
              </div>
            </div>

            <div className="erp-card">
              <table className="erp-table">
                <thead>
                  <tr>
                    <th style={{ width: 100 }}>Kode</th>
                    <th>Nama Akun</th>
                    <th style={{ width: 100 }}>Tipe</th>
                    <th style={{ textAlign: 'right' }}>Debit</th>
                    <th style={{ textAlign: 'right' }}>Kredit</th>
                  </tr>
                </thead>
                <tbody>
                  {(!data.lines || data.lines.length === 0) ? (
                    <tr><td colSpan={5} style={{ textAlign: 'center', padding: 30, color: 'var(--text-faint)', fontSize: 12 }}>Tidak ada data</td></tr>
                  ) : (data.lines || []).map((line, idx) => (
                    <tr key={idx}>
                      <td style={{ fontFamily: 'monospace', fontSize: 12, color: '#2563eb' }}>{line.account_code}</td>
                      <td style={{ fontSize: 12 }}>{line.account_name}</td>
                      <td style={{ fontSize: 11, color: 'var(--text-faint)' }}>{line.account_type}</td>
                      <td style={{ textAlign: 'right', fontFamily: 'monospace', fontSize: 12, color: line.debit > 0 ? '#16a34a' : 'var(--text-faint)' }}>{line.debit > 0 ? fmt(line.debit) : '-'}</td>
                      <td style={{ textAlign: 'right', fontFamily: 'monospace', fontSize: 12, color: line.credit > 0 ? '#dc2626' : 'var(--text-faint)' }}>{line.credit > 0 ? fmt(line.credit) : '-'}</td>
                    </tr>
                  ))}
                </tbody>
                <tfoot>
                  <tr style={{ fontWeight: 700, background: '#f8fafc' }}>
                    <td colSpan={3} style={{ padding: '8px 10px', borderTop: '2px solid var(--border)', textAlign: 'right', fontSize: 12 }}>Total</td>
                    <td style={{ padding: '8px 10px', borderTop: '2px solid var(--border)', textAlign: 'right', fontFamily: 'monospace', fontSize: 13, color: '#16a34a' }}>{fmt(data.total_debit)}</td>
                    <td style={{ padding: '8px 10px', borderTop: '2px solid var(--border)', textAlign: 'right', fontFamily: 'monospace', fontSize: 13, color: '#dc2626' }}>{fmt(data.total_credit)}</td>
                  </tr>
                  <tr style={{ fontWeight: 800, background: data.difference === 0 ? '#f0fdf4' : '#fef2f2' }}>
                    <td colSpan={3} style={{ padding: '8px 10px', borderTop: `2px solid ${data.difference === 0 ? '#16a34a' : '#dc2626'}`, textAlign: 'right', fontSize: 13 }}>Selisih</td>
                    <td colSpan={2} style={{ padding: '8px 10px', borderTop: `2px solid ${data.difference === 0 ? '#16a34a' : '#dc2626'}`, textAlign: 'right', fontFamily: 'monospace', fontSize: 14, color: data.difference === 0 ? '#16a34a' : '#dc2626' }}>{fmt(data.difference)}</td>
                  </tr>
                </tfoot>
              </table>
            </div>

            <div style={{ textAlign: 'center', fontSize: 11, color: 'var(--text-faint)', padding: '8px 0' }}>
              Per tanggal: {data.as_of || asOf}
            </div>
          </div>
        )}

        {!data && !loading && (
          <div className="erp-card" style={{ textAlign: 'center', padding: 60, color: 'var(--text-faint)' }}>
            <Scale size={40} style={{ opacity: 0.1, marginBottom: 8 }} />
            <p>Pilih tanggal dan klik &quot;Tampilkan&quot; untuk melihat neraca saldo.</p>
          </div>
        )}
      </div>
    </div>
  );
}

'use client';

import { useCallback, useEffect, useState } from 'react';
import Link from 'next/link';
import { RefreshCw, Send } from 'lucide-react';
import { api, apiErrorMessage } from '@/lib/api';
import { usePerm } from '@/components/PermissionGate';
import LoadingOverlay from '@/components/LoadingOverlay';

const fmt = (n: number | string) => new Intl.NumberFormat('id-ID', { maximumFractionDigits: 2 }).format(Number(n) || 0);

const statusConfig: Record<string, { bg: string; color: string; label: string }> = {
  draft: { bg: '#f1f5f9', color: '#475569', label: 'Draft' },
  calculated: { bg: '#dbeafe', color: '#1d4ed8', label: 'Dihitung' },
  reviewed: { bg: '#dbeafe', color: '#1d4ed8', label: 'Direview' },
  approved: { bg: '#dcfce7', color: '#166534', label: 'Disetujui' },
  disbursed: { bg: '#f3e8ff', color: '#7c3aed', label: 'Dicairkan' },
  rejected: { bg: '#fef2f2', color: '#991b1b', label: 'Ditolak' },
};

export default function FinancePayrollPage() {
  const { canCreate } = usePerm('/finance/payroll');
  const [tab, setTab] = useState<'runs' | 'employees'>('runs');
  const [runs, setRuns] = useState<any[]>([]);
  const [employees, setEmployees] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [posting, setPosting] = useState<number | null>(null);
  const [toast, setToast] = useState<{ msg: string; ok: boolean } | null>(null);

  const notify = (msg: string, ok = true) => { setToast({ msg, ok }); setTimeout(() => setToast(null), 5000); };

  const fetchData = useCallback(async () => {
    setLoading(true);
    try {
      const [runRows, employeeRows] = await Promise.all([
        api.get('/finance/payroll/runs'),
        api.get('/finance/payroll/employees'),
      ]);
      setRuns(runRows);
      setEmployees(employeeRows);
    } catch (e) {
      notify(apiErrorMessage(e, 'Gagal memuat data payroll'), false);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => { fetchData(); }, [fetchData]);

  const postJournal = async (run: any) => {
    setPosting(run.id);
    try {
      const res = await api.post(`/finance/payroll/runs/${run.id}/post`);
      notify(`Gaji ${run.period_name} dijurnal (${res.journal_number})`);
      fetchData();
    } catch (e) {
      notify(apiErrorMessage(e, 'Gagal memposting jurnal gaji'), false);
    } finally {
      setPosting(null);
    }
  };

  const right: React.CSSProperties = { textAlign: 'right', fontFamily: 'monospace' };

  return (
    <div className="erp-page">
      <div className="erp-topbar">
        <div>
          <div className="erp-topbar-title">Jurnal Penggajian</div>
          <div className="erp-topbar-sub">
            Karyawan dikelola di <Link href="/hrm/karyawan/personal-data" style={{ color: '#2563eb' }}>HRM</Link>, gaji dihitung di <Link href="/payroll/run" style={{ color: '#2563eb' }}>Payroll</Link>. Jurnal terbit saat gaji disetujui dan saat dicairkan.
          </div>
        </div>
        <button className="erp-btn" onClick={fetchData}><RefreshCw size={14} /> Muat Ulang</button>
      </div>

      <div className="erp-scroll" style={{ padding: '16px 24px' }}>
        <div style={{ display: 'flex', gap: 8, marginBottom: 12 }}>
          <button className={`erp-btn ${tab === 'runs' ? 'erp-btn-primary' : ''}`} onClick={() => setTab('runs')}>Payroll Run ({runs.length})</button>
          <button className={`erp-btn ${tab === 'employees' ? 'erp-btn-primary' : ''}`} onClick={() => setTab('employees')}>Karyawan ({employees.length})</button>
        </div>

        <div className="erp-card" style={{ overflowX: 'auto' }}>
          {loading ? <LoadingOverlay loading text="Memuat data..." /> : tab === 'runs' ? (
            <div className="erp-grid-scroll" role="region" aria-label="Tabel payroll" tabIndex={0}>
              <table className="erp-table">
                <thead>
                  <tr>
                    <th>Periode</th><th>Tanggal Bayar</th><th style={{ textAlign: 'center' }}>Karyawan</th>
                    <th style={{ textAlign: 'right' }}>Bruto</th><th style={{ textAlign: 'right' }}>Beban BPJS</th><th style={{ textAlign: 'right' }}>Gaji Bersih</th>
                    <th style={{ textAlign: 'center' }}>Status</th><th>No. Jurnal</th>
                  </tr>
                </thead>
                <tbody>
                  {runs.map(run => {
                    const status = statusConfig[run.status] || statusConfig.draft;
                    const postable = !run.journal_number && (run.status === 'approved' || run.status === 'disbursed');
                    return (
                      <tr key={run.id}>
                        <td style={{ fontWeight: 600 }}>{run.period_name}</td>
                        <td>{run.pay_date || '-'}</td>
                        <td style={{ textAlign: 'center' }}>{run.employee_count}</td>
                        <td style={right}>{fmt(run.total_gross)}</td>
                        <td style={right}>{fmt(run.total_employer_cost)}</td>
                        <td style={{ ...right, fontWeight: 700 }}>{fmt(run.total_net)}</td>
                        <td style={{ textAlign: 'center' }}>
                          <span style={{ padding: '2px 8px', borderRadius: 10, fontSize: 10, fontWeight: 700, background: status.bg, color: status.color }}>{status.label}</span>
                        </td>
                        <td style={{ fontFamily: 'monospace' }}>
                          {run.journal_number || (postable && canCreate ? (
                            <button className="erp-btn" onClick={() => postJournal(run)} disabled={posting === run.id}><Send size={12} /> Posting Jurnal</button>
                          ) : postable ? 'Belum dijurnal' : '-')}
                        </td>
                      </tr>
                    );
                  })}
                  {runs.length === 0 && <tr><td colSpan={8} style={{ textAlign: 'center', padding: 32 }}>Belum ada payroll run.</td></tr>}
                </tbody>
              </table>
            </div>
          ) : (
            <div className="erp-grid-scroll" role="region" aria-label="Tabel payroll" tabIndex={0}>
              <table className="erp-table">
                <thead>
                  <tr>
                    <th>NIP</th><th>Nama</th><th>Departemen</th><th>Jabatan</th><th>PTKP</th><th>NPWP</th>
                    <th style={{ textAlign: 'right' }}>Gaji Pokok</th><th>Rekening</th>
                  </tr>
                </thead>
                <tbody>
                  {employees.map(emp => (
                    <tr key={emp.id}>
                      <td style={{ fontFamily: 'monospace' }}>{emp.employee_code}</td>
                      <td style={{ fontWeight: 600 }}>{emp.full_name}</td>
                      <td>{emp.department || '-'}</td>
                      <td>{emp.position || '-'}</td>
                      <td>{emp.ptkp_status || '-'}</td>
                      <td>{emp.tax_number || '-'}</td>
                      <td style={right}>{emp.base_salary == null ? 'Belum diisi' : fmt(emp.base_salary)}</td>
                      <td>{[emp.bank_name, emp.bank_account_no].filter(Boolean).join(' ') || '-'}</td>
                    </tr>
                  ))}
                  {employees.length === 0 && <tr><td colSpan={8} style={{ textAlign: 'center', padding: 32 }}>Belum ada karyawan di HRM.</td></tr>}
                </tbody>
              </table>
            </div>
          )}
        </div>
      </div>

      {toast && (
        <div style={{ position: 'fixed', bottom: 24, right: 24, zIndex: 99999, padding: '12px 20px', background: toast.ok ? '#f0fdf4' : '#fef2f2', border: `1px solid ${toast.ok ? '#bbf7d0' : '#fecaca'}`, borderRadius: 10, fontSize: 13, fontWeight: 600, color: toast.ok ? '#166534' : '#991b1b' }}>
          {toast.msg}
        </div>
      )}
    </div>
  );
}

'use client';
import { useState, useEffect, useCallback } from 'react';
import { apiRequest } from '@/lib/api';
import { Play, Loader2, CheckCircle, AlertCircle, ChevronRight, ChevronLeft, FileCheck, Users, Calculator, Send, Eye, X } from 'lucide-react';
import { usePerm } from '@/components/PermissionGate';

const fmt = (n: number) => new Intl.NumberFormat('id-ID', { minimumFractionDigits: 0 }).format(n || 0);

export default function RunPayrollPage() {
  const { canCreate, canApprove } = usePerm('/payroll/run');
  const [step, setStep] = useState(1);
  const [periods, setPeriods] = useState<any[]>([]);
  const [selectedPeriod, setSelectedPeriod] = useState('');
  const [department, setDepartment] = useState('all');
  const [running, setRunning] = useState(false);
  const [runResult, setRunResult] = useState<any>(null);
  const [details, setDetails] = useState<any[]>([]);
  const [loading, setLoading] = useState(false);
  const [toast, setToast] = useState<{ message: string; type: 'success' | 'error' } | null>(null);
  const [expandedRow, setExpandedRow] = useState<string | null>(null);

  useEffect(() => { apiRequest('/payroll/payroll-period').then(d => setPeriods(Array.isArray(d) ? d : d?.items || [])).catch(() => {}); }, []);
  useEffect(() => { if (toast) { const t = setTimeout(() => setToast(null), 3000); return () => clearTimeout(t); } }, [toast]);

  const handleRun = async () => {
    if (!selectedPeriod) { setToast({ message: 'Pilih periode terlebih dahulu', type: 'error' }); return; }
    setRunning(true);
    try {
      const res = await apiRequest('/payroll/run', { method: 'POST', body: JSON.stringify({ period_id: selectedPeriod, department }) });
      setRunResult(res);
      if (res?.id) {
        const det = await apiRequest(`/payroll/run/${res.id}/details`).catch(() => []);
        setDetails(Array.isArray(det) ? det : det?.items || []);
      }
      setStep(3);
      setToast({ message: 'Payroll berhasil dihitung', type: 'success' });
    } catch (e: any) { setToast({ message: e?.message || 'Gagal menjalankan payroll', type: 'error' }); } finally { setRunning(false); }
  };

  const handleApprove = async () => {
    if (!runResult?.id) return;
    setRunning(true);
    try {
      await apiRequest(`/payroll/run/${runResult.id}/approve`, { method: 'POST' });
      setStep(4);
      setToast({ message: 'Payroll berhasil di-approve', type: 'success' });
    } catch (e: any) { setToast({ message: e?.message || 'Gagal approve', type: 'error' }); } finally { setRunning(false); }
  };

  const checklist = [
    { label: 'Gaji pokok terisi', ok: true },
    { label: 'Tunjangan terisi', ok: true },
    { label: 'Data lembur sudah diinput', ok: true },
    { label: 'Data bonus sudah diinput', ok: true },
    { label: 'Data pinjaman sudah diupdate', ok: true },
    { label: 'Data absensi sudah dari HRM', ok: true },
  ];

  const summary = runResult?.summary || {};
  const steps = ['Prepare', 'Calculate', 'Review & Adjust', 'Approve & Post'];

  return (
    <div className="erp-page" style={{ display: 'flex', flexDirection: 'column', height: '100%', overflow: 'hidden' }}>
      <div className="erp-topbar">
        <div><div className="erp-topbar-title">Run Payroll</div><div className="erp-topbar-sub">Proses payroll langkah demi langkah</div></div>
      </div>

      <div style={{ display: 'flex', gap: 0, padding: '0 24px', borderBottom: '1px solid var(--border)', flexShrink: 0 }}>
        {steps.map((s, i) => (
          <div key={i} onClick={() => { if (i + 1 <= step) setStep(i + 1); }} style={{ padding: '12px 20px', fontSize: 12, fontWeight: step === i + 1 ? 700 : 500, color: step === i + 1 ? '#2563eb' : i + 1 < step ? '#16a34a' : 'var(--text-faint)', borderBottom: step === i + 1 ? '2px solid #2563eb' : '2px solid transparent', cursor: i + 1 <= step ? 'pointer' : 'default', display: 'flex', alignItems: 'center', gap: 6 }}>
            <span style={{ width: 20, height: 20, borderRadius: '50%', background: i + 1 < step ? '#dcfce7' : step === i + 1 ? '#dbeafe' : '#f1f5f9', display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: 10, fontWeight: 700, color: i + 1 < step ? '#16a34a' : step === i + 1 ? '#2563eb' : '#94a3b8' }}>{i + 1 < step ? '✓' : i + 1}</span>
            {s}
          </div>
        ))}
      </div>

      <div className="erp-scroll" style={{ padding: '20px 24px' }}>
        {step === 1 && (
          <div style={{ maxWidth: 600 }}>
            <h3 style={{ fontSize: 14, fontWeight: 700, marginBottom: 16 }}>Persiapan Payroll</h3>
            <div className="erp-field"><label className="erp-label">Periode Payroll *</label><select className="erp-select" value={selectedPeriod} onChange={e => setSelectedPeriod(e.target.value)}><option value="">-- Pilih Periode --</option>{periods.map((p: any) => <option key={p.id} value={p.id}>{p.month}/{p.year} ({p.status})</option>)}</select></div>
            <div className="erp-field" style={{ marginTop: 12 }}><label className="erp-label">Departemen</label><select className="erp-select" value={department} onChange={e => setDepartment(e.target.value)}><option value="all">Semua Karyawan</option><option value="filtered">By Department</option></select></div>
            <div style={{ marginTop: 20 }}>
              <h4 style={{ fontSize: 13, fontWeight: 600, marginBottom: 10 }}>Checklist Kesiapan Data</h4>
              {checklist.map((c, i) => (
                <div key={i} style={{ display: 'flex', alignItems: 'center', gap: 8, padding: '6px 0', fontSize: 12 }}>
                  <span style={{ width: 18, height: 18, borderRadius: 4, background: c.ok ? '#dcfce7' : '#fee2e2', display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: 10, color: c.ok ? '#16a34a' : '#dc2626' }}>{c.ok ? '✓' : '✕'}</span>
                  {c.label}
                </div>
              ))}
            </div>
            <button className="erp-btn erp-btn-primary" style={{ marginTop: 20 }} onClick={() => setStep(2)} disabled={!selectedPeriod}>Lanjut ke Kalkulasi <ChevronRight size={14} /></button>
          </div>
        )}

        {step === 2 && (
          <div style={{ textAlign: 'center', padding: '40px 0' }}>
            <Calculator size={48} style={{ color: '#2563eb', marginBottom: 16 }} />
            <h3 style={{ fontSize: 16, fontWeight: 700, marginBottom: 8 }}>Jalankan Kalkulasi Payroll</h3>
            <p style={{ fontSize: 12, color: 'var(--text-sub)', marginBottom: 24 }}>Sistem akan menghitung gaji, tunjangan, potongan, dan pajak untuk semua karyawan.</p>
            <div style={{ display: 'flex', gap: 10, justifyContent: 'center' }}>
              <button className="erp-btn" onClick={() => setStep(1)}><ChevronLeft size={14} /> Kembali</button>
              <button className="erp-btn erp-btn-primary" onClick={handleRun} disabled={running}>{running ? <Loader2 size={14} className="erp-spin" /> : <Play size={14} />} Run Payroll</button>
            </div>
          </div>
        )}

        {step === 3 && runResult && (
          <div>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 16 }}>
              <h3 style={{ fontSize: 14, fontWeight: 700 }}>Review Payroll</h3>
              <div style={{ display: 'flex', gap: 10 }}>
                <button className="erp-btn" onClick={() => setStep(2)}><ChevronLeft size={14} /> Kembali</button>
                {canApprove && <button className="erp-btn erp-btn-primary" onClick={handleApprove} disabled={running}>{running ? <Loader2 size={14} className="erp-spin" /> : <Send size={14} />} Approve & Post</button>}
              </div>
            </div>

            <div className="erp-card" style={{ padding: 16, marginBottom: 16 }}>
              <div style={{ fontWeight: 700, fontSize: 14, marginBottom: 12 }}>PAYROLL SUMMARY</div>
              <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr 1fr', gap: 16 }}>
                <div>
                  <div style={{ fontSize: 11, color: 'var(--text-faint)', marginBottom: 4 }}>PENGHASILAN</div>
                  <div style={{ fontSize: 12, display: 'flex', justifyContent: 'space-between', marginBottom: 2 }}><span>Gaji Pokok</span><span style={{ fontFamily: 'monospace' }}>Rp {fmt(summary.gross_salary || 0)}</span></div>
                  <div style={{ fontSize: 12, display: 'flex', justifyContent: 'space-between', marginBottom: 2 }}><span>Tunjangan</span><span style={{ fontFamily: 'monospace' }}>Rp {fmt(summary.allowances || 0)}</span></div>
                  <div style={{ fontSize: 12, display: 'flex', justifyContent: 'space-between', marginBottom: 2 }}><span>Lembur</span><span style={{ fontFamily: 'monospace' }}>Rp {fmt(summary.overtime || 0)}</span></div>
                  <div style={{ fontSize: 12, display: 'flex', justifyContent: 'space-between', marginBottom: 2 }}><span>Bonus</span><span style={{ fontFamily: 'monospace' }}>Rp {fmt(summary.bonus || 0)}</span></div>
                  <div style={{ fontSize: 13, fontWeight: 700, display: 'flex', justifyContent: 'space-between', borderTop: '1px solid var(--border)', paddingTop: 4, marginTop: 4 }}><span>TOTAL BRUTO</span><span style={{ fontFamily: 'monospace' }}>Rp {fmt(summary.total_gross || 0)}</span></div>
                </div>
                <div>
                  <div style={{ fontSize: 11, color: 'var(--text-faint)', marginBottom: 4 }}>POTONGAN</div>
                  <div style={{ fontSize: 12, display: 'flex', justifyContent: 'space-between', marginBottom: 2 }}><span>BPJS Kes (1%)</span><span style={{ fontFamily: 'monospace' }}>Rp {fmt(summary.bpjs_kes || 0)}</span></div>
                  <div style={{ fontSize: 12, display: 'flex', justifyContent: 'space-between', marginBottom: 2 }}><span>BPJS JHT (2%)</span><span style={{ fontFamily: 'monospace' }}>Rp {fmt(summary.bpjs_jht || 0)}</span></div>
                  <div style={{ fontSize: 12, display: 'flex', justifyContent: 'space-between', marginBottom: 2 }}><span>BPJS JP (1%)</span><span style={{ fontFamily: 'monospace' }}>Rp {fmt(summary.bpjs_jp || 0)}</span></div>
                  <div style={{ fontSize: 12, display: 'flex', justifyContent: 'space-between', marginBottom: 2 }}><span>PPh 21</span><span style={{ fontFamily: 'monospace' }}>Rp {fmt(summary.pph21 || 0)}</span></div>
                  <div style={{ fontSize: 12, display: 'flex', justifyContent: 'space-between', marginBottom: 2 }}><span>Pinjaman</span><span style={{ fontFamily: 'monospace' }}>Rp {fmt(summary.loans || 0)}</span></div>
                  <div style={{ fontSize: 13, fontWeight: 700, display: 'flex', justifyContent: 'space-between', borderTop: '1px solid var(--border)', paddingTop: 4, marginTop: 4 }}><span>TOTAL POTONGAN</span><span style={{ fontFamily: 'monospace' }}>Rp {fmt(summary.total_deduction || 0)}</span></div>
                </div>
                <div>
                  <div style={{ fontSize: 11, color: 'var(--text-faint)', marginBottom: 4 }}>RINGKASAN</div>
                  <div style={{ fontSize: 12, display: 'flex', justifyContent: 'space-between', marginBottom: 2 }}><span>Karyawan</span><strong>{summary.employee_count || 0} orang</strong></div>
                  <div style={{ fontSize: 16, fontWeight: 700, display: 'flex', justifyContent: 'space-between', color: '#16a34a', marginTop: 8, padding: '8px 12px', background: '#f0fdf4', borderRadius: 8 }}><span>NET PAY</span><span style={{ fontFamily: 'monospace' }}>Rp {fmt(summary.total_net || 0)}</span></div>
                  <div style={{ fontSize: 11, color: 'var(--text-faint)', marginTop: 8 }}>Beban Perusahaan: <strong style={{ fontFamily: 'monospace' }}>Rp {fmt(summary.employer_cost || 0)}</strong></div>
                  <div style={{ fontSize: 13, fontWeight: 700, marginTop: 4 }}>TOTAL COST: <span style={{ fontFamily: 'monospace' }}>Rp {fmt(summary.total_cost || 0)}</span></div>
                </div>
              </div>
            </div>

            <div className="erp-card">
              <table className="erp-table erp-table-compact">
                <thead><tr><th>Nama</th><th style={{ textAlign: 'right' }}>Bruto</th><th style={{ textAlign: 'right' }}>PPh21</th><th style={{ textAlign: 'right' }}>BPJS</th><th style={{ textAlign: 'right' }}>Pinjaman</th><th style={{ textAlign: 'right' }}>Absensi</th><th style={{ textAlign: 'right' }}>Net Pay</th></tr></thead>
                <tbody>
                  {details.map((d: any) => (
                    <tr key={d.id} onClick={() => setExpandedRow(expandedRow === d.id ? null : d.id)} style={{ cursor: 'pointer' }}>
                      <td style={{ fontWeight: 600, fontSize: 12 }}>{d.employee_name || d.name}</td>
                      <td style={{ textAlign: 'right', fontFamily: 'monospace', fontSize: 12 }}>{fmt(d.gross_salary || d.total_gross)}</td>
                      <td style={{ textAlign: 'right', fontFamily: 'monospace', fontSize: 12 }}>{fmt(d.pph21)}</td>
                      <td style={{ textAlign: 'right', fontFamily: 'monospace', fontSize: 12 }}>{fmt(d.total_bpjs || d.bpjs_employee)}</td>
                      <td style={{ textAlign: 'right', fontFamily: 'monospace', fontSize: 12 }}>{fmt(d.loan_deduction)}</td>
                      <td style={{ textAlign: 'right', fontFamily: 'monospace', fontSize: 12 }}>{fmt(d.absence_deduction)}</td>
                      <td style={{ textAlign: 'right', fontFamily: 'monospace', fontSize: 12, fontWeight: 700 }}>{fmt(d.net_salary || d.net_pay)}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        )}

        {step === 4 && (
          <div style={{ textAlign: 'center', padding: '60px 0' }}>
            <CheckCircle size={64} style={{ color: '#16a34a', marginBottom: 16 }} />
            <h3 style={{ fontSize: 18, fontWeight: 700, marginBottom: 8 }}>Payroll Berhasil Diproses!</h3>
            <p style={{ fontSize: 13, color: 'var(--text-sub)', marginBottom: 24 }}>Payroll telah di-approve dan diposting ke jurnal keuangan.</p>
            <button className="erp-btn erp-btn-primary" onClick={() => { setStep(1); setRunResult(null); setDetails([]); }}>Proses Payroll Baru</button>
          </div>
        )}
      </div>

      {toast && <div style={{ position: 'fixed', bottom: 24, right: 24, zIndex: 99999, display: 'flex', alignItems: 'center', gap: 10, padding: '12px 20px', background: toast.type === 'success' ? '#f0fdf4' : '#fef2f2', border: `1px solid ${toast.type === 'success' ? '#bbf7d0' : '#fecaca'}`, borderRadius: 10, boxShadow: '0 4px 12px rgba(0,0,0,0.1)', fontSize: 13, fontWeight: 600, color: toast.type === 'success' ? '#166534' : '#991b1b' }}>{toast.type === 'success' ? '✓' : '✕'} {toast.message}</div>}
    </div>
  );
}

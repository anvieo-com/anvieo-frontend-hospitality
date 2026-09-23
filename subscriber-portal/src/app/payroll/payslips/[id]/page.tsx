'use client';
import { useState, useEffect, useCallback } from 'react';
import { apiRequest } from '@/lib/api';
import { Loader2, ArrowLeft, Printer, Download, FileText } from 'lucide-react';
import { useRouter, useParams } from 'next/navigation';

const fmt = (n: number) => new Intl.NumberFormat('id-ID').format(n || 0);
const fmtCurrency = (n: number) => `Rp ${fmt(n)}`;

export default function DetailSlipGajiPage() {
  const router = useRouter();
  const params = useParams();
  const id = params?.id as string;
  const [data, setData] = useState<any>(null);
  const [loading, setLoading] = useState(true);
  const [toast, setToast] = useState<{ message: string; type: 'success' | 'error' } | null>(null);

  const fetchData = useCallback(async () => {
    if (!id) return;
    setLoading(true);
    try {
      const res = await apiRequest(`/payroll/payslips/${id}`);
      setData(res);
    } catch (err: any) {
      setToast({ message: err.message || 'Gagal memuat data', type: 'error' });
    } finally {
      setLoading(false);
    }
  }, [id]);

  useEffect(() => { fetchData(); }, [fetchData]);
  useEffect(() => { if (toast) { const t = setTimeout(() => setToast(null), 3000); return () => clearTimeout(t); } }, [toast]);

  const handlePrint = () => {
    window.print();
  };

  const handleDownloadPDF = async () => {
    try {
      const res = await apiRequest(`/payroll/payslips/${id}/pdf`);
      if (res?.url) window.open(res.url, '_blank');
      else setToast({ message: 'PDF berhasil diunduh', type: 'success' });
    } catch (err: any) {
      setToast({ message: err.message || 'Gagal download PDF', type: 'error' });
    }
  };

  if (loading) {
    return (
      <div className="erp-page" style={{ display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
        <Loader2 size={24} className="erp-spin" />
      </div>
    );
  }

  if (!data) {
    return (
      <div className="erp-page" style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center' }}>
        <FileText size={48} style={{ color: '#94a3b8', marginBottom: 16 }} />
        <p style={{ fontSize: 14, color: '#64748b' }}>Data slip gaji tidak ditemukan</p>
        <button className="erp-btn" style={{ marginTop: 12 }} onClick={() => router.back()}>Kembali</button>
      </div>
    );
  }

  const earnings = data.earnings || data.components?.filter((c: any) => c.type === 'earning') || [];
  const deductions = data.deductions_list || data.components?.filter((c: any) => c.type === 'deduction') || [];

  return (
    <div className="erp-page" style={{ display: 'flex', flexDirection: 'column', height: '100%', overflow: 'hidden' }}>
      <div className="erp-topbar" style={{ flexShrink: 0 }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: 12 }}>
          <button className="erp-btn-icon" onClick={() => router.back()}><ArrowLeft size={16} /></button>
          <div>
            <div className="erp-topbar-title">Detail Slip Gaji</div>
            <div className="erp-topbar-sub">{data.employee_name || '-'} — {data.periode || '-'}</div>
          </div>
        </div>
        <div style={{ display: 'flex', gap: 8 }}>
          <button className="erp-btn" onClick={handlePrint}><Printer size={14} /> Print</button>
          <button className="erp-btn erp-btn-primary" onClick={handleDownloadPDF}><Download size={14} /> Download PDF</button>
        </div>
      </div>

      <div className="erp-scroll" style={{ flex: 1, overflowY: 'auto', padding: '24px' }}>
        <div style={{ maxWidth: 700, margin: '0 auto', background: '#fff', border: '1px solid var(--border)', borderRadius: 8, padding: 32 }}>
          <div style={{ textAlign: 'center', borderBottom: '2px solid #1e293b', paddingBottom: 16, marginBottom: 20 }}>
            <h2 style={{ margin: 0, fontSize: 18, fontWeight: 700, letterSpacing: 1 }}>SLIP GAJI</h2>
            <p style={{ margin: '4px 0 0', fontSize: 13, color: '#475569' }}>Periode: {data.periode || '-'}</p>
          </div>

          <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '6px 24px', marginBottom: 20, fontSize: 13 }}>
            <div><span style={{ color: '#64748b' }}>Nama:</span> <strong>{data.employee_name || '-'}</strong></div>
            <div><span style={{ color: '#64748b' }}>NIK:</span> <strong>{data.nik || '-'}</strong></div>
            <div><span style={{ color: '#64748b' }}>Departemen:</span> <strong>{data.department || '-'}</strong></div>
            <div><span style={{ color: '#64748b' }}>Status PTKP:</span> <strong>{data.ptkp_status || '-'}</strong></div>
          </div>

          <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 24, marginBottom: 20 }}>
            <div>
              <h4 style={{ margin: '0 0 8px', fontSize: 12, fontWeight: 700, color: '#166534', textTransform: 'uppercase', borderBottom: '1px solid #e2e8f0', paddingBottom: 4 }}>Penghasilan</h4>
              <table style={{ width: '100%', fontSize: 12 }}>
                <tbody>
                  {earnings.length > 0 ? earnings.map((e: any, i: number) => (
                    <tr key={i}>
                      <td style={{ padding: '3px 0', color: '#475569' }}>{e.name || e.component_name}</td>
                      <td style={{ padding: '3px 0', textAlign: 'right', fontFamily: 'monospace' }}>{fmtCurrency(e.amount)}</td>
                    </tr>
                  )) : (
                    <>
                      <tr><td style={{ padding: '3px 0', color: '#475569' }}>Gaji Pokok</td><td style={{ padding: '3px 0', textAlign: 'right', fontFamily: 'monospace' }}>{fmtCurrency(data.basic_salary)}</td></tr>
                      {data.allowances?.map((a: any, i: number) => (
                        <tr key={i}><td style={{ padding: '3px 0', color: '#475569' }}>{a.name}</td><td style={{ padding: '3px 0', textAlign: 'right', fontFamily: 'monospace' }}>{fmtCurrency(a.amount)}</td></tr>
                      ))}
                    </>
                  )}
                </tbody>
              </table>
            </div>
            <div>
              <h4 style={{ margin: '0 0 8px', fontSize: 12, fontWeight: 700, color: '#991b1b', textTransform: 'uppercase', borderBottom: '1px solid #e2e8f0', paddingBottom: 4 }}>Potongan</h4>
              <table style={{ width: '100%', fontSize: 12 }}>
                <tbody>
                  {deductions.length > 0 ? deductions.map((d: any, i: number) => (
                    <tr key={i}>
                      <td style={{ padding: '3px 0', color: '#475569' }}>{d.name || d.component_name}</td>
                      <td style={{ padding: '3px 0', textAlign: 'right', fontFamily: 'monospace' }}>{fmtCurrency(d.amount)}</td>
                    </tr>
                  )) : (
                    <>
                      {data.bpjs_kesehatan != null && <tr><td style={{ padding: '3px 0', color: '#475569' }}>BPJS Kes</td><td style={{ padding: '3px 0', textAlign: 'right', fontFamily: 'monospace' }}>{fmtCurrency(data.bpjs_kesehatan)}</td></tr>}
                      {data.bpjs_jht != null && <tr><td style={{ padding: '3px 0', color: '#475569' }}>BPJS JHT</td><td style={{ padding: '3px 0', textAlign: 'right', fontFamily: 'monospace' }}>{fmtCurrency(data.bpjs_jht)}</td></tr>}
                      {data.bpjs_jp != null && <tr><td style={{ padding: '3px 0', color: '#475569' }}>BPJS JP</td><td style={{ padding: '3px 0', textAlign: 'right', fontFamily: 'monospace' }}>{fmtCurrency(data.bpjs_jp)}</td></tr>}
                      {data.pph21 != null && <tr><td style={{ padding: '3px 0', color: '#475569' }}>PPh 21</td><td style={{ padding: '3px 0', textAlign: 'right', fontFamily: 'monospace' }}>{fmtCurrency(data.pph21)}</td></tr>}
                    </>
                  )}
                </tbody>
              </table>
            </div>
          </div>

          <div style={{ borderTop: '2px solid #1e293b', paddingTop: 12, marginBottom: 16 }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: 13, marginBottom: 4 }}>
              <span style={{ fontWeight: 600 }}>Bruto</span>
              <span style={{ fontFamily: 'monospace', fontWeight: 600 }}>{fmtCurrency(data.bruto || data.gross_salary)}</span>
            </div>
            <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: 13, marginBottom: 4 }}>
              <span style={{ fontWeight: 600 }}>Total Potongan</span>
              <span style={{ fontFamily: 'monospace', fontWeight: 600, color: '#991b1b' }}>-{fmtCurrency(data.total_deduction || data.deductions)}</span>
            </div>
          </div>

          <div style={{ background: '#f0fdf4', border: '1px solid #bbf7d0', borderRadius: 8, padding: '12px 16px', textAlign: 'center', marginBottom: 16 }}>
            <div style={{ fontSize: 11, color: '#166534', fontWeight: 600, textTransform: 'uppercase', marginBottom: 4 }}>Net Pay</div>
            <div style={{ fontSize: 22, fontWeight: 800, color: '#166534', fontFamily: 'monospace' }}>{fmtCurrency(data.net_pay || data.net_salary)}</div>
          </div>

          <div style={{ fontSize: 12, color: '#64748b', borderTop: '1px solid #e2e8f0', paddingTop: 12 }}>
            <span>Bank: <strong>{data.bank_code || '-'}</strong></span>
            <span style={{ marginLeft: 16 }}>Rek: <strong>{data.bank_account_no || '-'}</strong></span>
            <span style={{ marginLeft: 16 }}>a/n: <strong>{data.bank_account_name || '-'}</strong></span>
          </div>
        </div>
      </div>

      {toast && (
        <div style={{ position: 'fixed', bottom: 24, right: 24, zIndex: 99999, display: 'flex', alignItems: 'center', gap: 10, padding: '12px 20px', background: toast.type === 'success' ? '#f0fdf4' : '#fef2f2', border: `1px solid ${toast.type === 'success' ? '#bbf7d0' : '#fecaca'}`, borderRadius: 10, boxShadow: '0 4px 12px rgba(0,0,0,0.1)', fontSize: 13, fontWeight: 600, color: toast.type === 'success' ? '#166534' : '#991b1b' }}>
          {toast.type === 'success' ? '✓' : '✕'} {toast.message}
        </div>
      )}
    </div>
  );
}

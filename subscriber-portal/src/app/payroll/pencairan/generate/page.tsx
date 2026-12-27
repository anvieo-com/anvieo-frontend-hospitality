'use client';
import { useState, useEffect, useCallback } from 'react';
import { apiErrorMessage, apiRequest } from '@/lib/api';
import { cookieHelper } from '@/lib/cookieHelper';
import { Loader2, FileDown, Eye, Banknote } from 'lucide-react';

const fmt = (n: number) => new Intl.NumberFormat('id-ID').format(n || 0);
const fmtCurrency = (n: number) => `Rp ${fmt(n)}`;

const bankFormats = [
  { value: 'bca', label: 'BCA' },
  { value: 'mandiri', label: 'Mandiri' },
  { value: 'bni', label: 'BNI' },
  { value: 'bri', label: 'BRI' },
  { value: 'generic', label: 'CSV Semua Bank' },
];

export default function GenerateBankFilePage() {
  const [runs, setRuns] = useState<any[]>([]);
  const [selectedRun, setSelectedRun] = useState('');
  const [bankFormat, setBankFormat] = useState('bca');
  const [preview, setPreview] = useState<any[]>([]);
  const [showPreview, setShowPreview] = useState(false);
  const [generating, setGenerating] = useState(false);
  const [loading, setLoading] = useState(true);
  const [toast, setToast] = useState<{ message: string; type: 'success' | 'error' } | null>(null);

  const fetchRuns = useCallback(async () => {
    setLoading(true);
    try {
      const data = await apiRequest('/payroll/disbursements');
      setRuns(Array.isArray(data) ? data : []);
    } catch (err: any) {
      setToast({ message: apiErrorMessage(err, 'Gagal memuat pencairan'), type: 'error' });
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => { fetchRuns(); }, [fetchRuns]);
  useEffect(() => { if (toast) { const t = setTimeout(() => setToast(null), 3000); return () => clearTimeout(t); } }, [toast]);

  const handlePreview = async () => {
    if (!selectedRun) { setToast({ message: 'Pilih pencairan terlebih dahulu', type: 'error' }); return; }
    try {
      const data = await apiRequest(`/payroll/disbursements/${selectedRun}`);
      setPreview(data?.details || []);
      setShowPreview(true);
    } catch (err: any) {
      setToast({ message: apiErrorMessage(err, 'Gagal memuat preview'), type: 'error' });
    }
  };

  const handleGenerate = async () => {
    if (!selectedRun) { setToast({ message: 'Pilih pencairan terlebih dahulu', type: 'error' }); return; }
    setGenerating(true);
    try {
      const res = await fetch(`/api/proxy/payroll/disbursements/${selectedRun}/generate`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${cookieHelper.get('auth_token')}` },
        body: JSON.stringify({ bank_format: bankFormat }),
      });
      if (!res.ok) throw new Error((await res.json().catch(() => null))?.detail || '');
      const url = URL.createObjectURL(await res.blob());
      const link = document.createElement('a');
      link.href = url;
      link.download = `payroll_${bankFormat}_${selectedRun}.csv`;
      link.click();
      URL.revokeObjectURL(url);
      setToast({ message: 'File bank berhasil di-generate!', type: 'success' });
    } catch (err: any) {
      setToast({ message: apiErrorMessage(err, 'Gagal generate file bank'), type: 'error' });
    } finally {
      setGenerating(false);
    }
  };

  return (
    <div className="erp-page" style={{ display: 'flex', flexDirection: 'column', height: '100%', overflow: 'hidden' }}>
      <div className="erp-topbar" style={{ flexShrink: 0 }}>
        <div>
          <div className="erp-topbar-title">Generate Bank File</div>
          <div className="erp-topbar-sub">Buat file transfer untuk bank</div>
        </div>
      </div>

      <div className="erp-scroll" style={{ flex: 1, overflowY: 'auto', padding: '24px' }}>
        <div className="erp-card" style={{ marginBottom: 24 }}>
          <div className="erp-card-header">
            <Banknote size={14} />
            <span style={{ fontWeight: 600, fontSize: 14 }}>Parameter</span>
          </div>
          <div style={{ padding: '16px 20px' }}>
            <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr auto', gap: 12, alignItems: 'end' }}>
              <div className="erp-field">
                <label className="erp-label">Pencairan <span style={{ color: '#ef4444' }}>*</span></label>
                <select className="erp-select" value={selectedRun} onChange={e => { setSelectedRun(e.target.value); setShowPreview(false); }} style={{ width: '100%' }}>
                  <option value="">-- Pilih Pencairan --</option>
                  {runs.map((r: any) => (
                    <option key={r.id} value={r.id}>{r.periode} — {r.status} ({r.employee_count || 0} karyawan)</option>
                  ))}
                </select>
              </div>
              <div className="erp-field">
                <label className="erp-label">Format Bank</label>
                <select className="erp-select" value={bankFormat} onChange={e => setBankFormat(e.target.value)} style={{ width: '100%' }}>
                  {bankFormats.map(b => <option key={b.value} value={b.value}>{b.label}</option>)}
                </select>
              </div>
              <div style={{ display: 'flex', gap: 8 }}>
                <button className="erp-btn" onClick={handlePreview} disabled={!selectedRun}><Eye size={14} /> Preview</button>
                <button className="erp-btn erp-btn-primary" onClick={handleGenerate} disabled={generating || !selectedRun}>
                  {generating ? <Loader2 size={14} className="erp-spin" /> : <FileDown size={14} />} Generate
                </button>
              </div>
            </div>
          </div>
        </div>

        {showPreview && (
          <div className="erp-card">
            <div className="erp-card-header">
              <Eye size={14} />
              <span style={{ fontWeight: 600, fontSize: 13 }}>Preview Transfer ({preview.length} karyawan)</span>
            </div>
            {preview.length === 0 ? (
              <div className="erp-empty"><Banknote size={32} style={{ marginBottom: 8 }} /><p style={{ fontSize: 12, margin: 0 }}>Tidak ada data</p></div>
            ) : (
              <table className="erp-table erp-table-compact">
                <thead>
                  <tr>
                    <th>No</th>
                    <th>Nama</th>
                    <th>Rekening</th>
                    <th>Bank</th>
                    <th style={{ textAlign: 'right' }}>Nominal</th>
                  </tr>
                </thead>
                <tbody>
                  {preview.map((d: any, i: number) => (
                    <tr key={d.id || i}>
                      <td>{i + 1}</td>
                      <td style={{ fontWeight: 600, fontSize: 12 }}>{d.employee_name || d.name || '-'}</td>
                      <td style={{ fontFamily: 'monospace', fontSize: 12 }}>{d.bank_account_no || d.account_no || '-'}</td>
                      <td style={{ fontSize: 12 }}>{d.bank_code || d.bank || '-'}</td>
                      <td style={{ textAlign: 'right', fontFamily: 'monospace', fontSize: 12, fontWeight: 700 }}>{fmtCurrency(d.net_salary || d.net_pay || d.amount)}</td>
                    </tr>
                  ))}
                </tbody>
                <tfoot>
                  <tr>
                    <td colSpan={4} style={{ fontWeight: 700, fontSize: 12 }}>Total</td>
                    <td style={{ textAlign: 'right', fontFamily: 'monospace', fontSize: 12, fontWeight: 700 }}>
                      {fmtCurrency(preview.reduce((sum: number, d: any) => sum + (d.net_salary || d.net_pay || d.amount || 0), 0))}
                    </td>
                  </tr>
                </tfoot>
              </table>
            )}
          </div>
        )}
      </div>

      {toast && (
        <div style={{ position: 'fixed', bottom: 24, right: 24, zIndex: 99999, display: 'flex', alignItems: 'center', gap: 10, padding: '12px 20px', background: toast.type === 'success' ? '#f0fdf4' : '#fef2f2', border: `1px solid ${toast.type === 'success' ? '#bbf7d0' : '#fecaca'}`, borderRadius: 10, boxShadow: '0 4px 12px rgba(0,0,0,0.1)', fontSize: 13, fontWeight: 600, color: toast.type === 'success' ? '#166534' : '#991b1b' }}>
          {toast.type === 'success' ? '✓' : '✕'} {toast.message}
        </div>
      )}
    </div>
  );
}

'use client';
import { useState, useEffect, useCallback } from 'react';
import { apiRequest } from '@/lib/api';
import { Loader2, Download, FileText, Archive, CheckCircle } from 'lucide-react';

export default function BulkDownloadPayslipsPage() {
  const [periodes, setPeriodes] = useState<string[]>([]);
  const [selectedPeriode, setSelectedPeriode] = useState('');
  const [format, setFormat] = useState('pdf');
  const [downloading, setDownloading] = useState(false);
  const [progress, setProgress] = useState(0);
  const [result, setResult] = useState<any>(null);
  const [toast, setToast] = useState<{ message: string; type: 'success' | 'error' } | null>(null);

  const fetchPeriodes = useCallback(async () => {
    try {
      const data = await apiRequest('/payroll/payslips').catch(() => []);
      const items = Array.isArray(data) ? data : data?.items || [];
      const uniquePeriodes = [...new Set(items.map((i: any) => i.periode).filter(Boolean))] as string[];
      setPeriodes(uniquePeriodes);
    } catch {}
  }, []);

  useEffect(() => { fetchPeriodes(); }, [fetchPeriodes]);
  useEffect(() => { if (toast) { const t = setTimeout(() => setToast(null), 3000); return () => clearTimeout(t); } }, [toast]);

  const handleDownload = async () => {
    if (!selectedPeriode) { setToast({ message: 'Pilih periode terlebih dahulu', type: 'error' }); return; }
    setDownloading(true);
    setProgress(0);
    setResult(null);

    const progressInterval = setInterval(() => {
      setProgress(prev => Math.min(prev + Math.random() * 10, 90));
    }, 800);

    try {
      const res = await apiRequest('/payroll/payslips/bulk-download', {
        method: 'POST',
        body: JSON.stringify({ periode: selectedPeriode, format }),
      });
      clearInterval(progressInterval);
      setProgress(100);
      setResult(res);
      if (res?.url) {
        window.open(res.url, '_blank');
      }
      setToast({ message: 'File ZIP berhasil diunduh!', type: 'success' });
    } catch (err: any) {
      clearInterval(progressInterval);
      setProgress(0);
      setToast({ message: err.message || 'Gagal download', type: 'error' });
    } finally {
      setDownloading(false);
    }
  };

  return (
    <div className="erp-page" style={{ display: 'flex', flexDirection: 'column', height: '100%', overflow: 'hidden' }}>
      <div className="erp-topbar" style={{ flexShrink: 0 }}>
        <div>
          <div className="erp-topbar-title">Bulk Download Payslips</div>
          <div className="erp-topbar-sub">Download semua slip gaji dalam satu file</div>
        </div>
      </div>

      <div className="erp-scroll" style={{ flex: 1, overflowY: 'auto', padding: '24px' }}>
        <div style={{ maxWidth: 500, margin: '0 auto' }}>
          <div className="erp-card">
            <div className="erp-card-header">
              <Archive size={16} style={{ color: '#3b82f6' }} />
              <span style={{ fontWeight: 600, fontSize: 14 }}>Parameter Download</span>
            </div>
            <div style={{ padding: '16px 20px' }}>
              <div className="erp-field">
                <label className="erp-label">Periode <span style={{ color: '#ef4444' }}>*</span></label>
                <select className="erp-select" value={selectedPeriode} onChange={e => setSelectedPeriode(e.target.value)} style={{ width: '100%' }}>
                  <option value="">-- Pilih Periode --</option>
                  {periodes.map(p => <option key={p} value={p}>{p}</option>)}
                </select>
              </div>

              <div className="erp-field">
                <label className="erp-label">Format File</label>
                <div style={{ display: 'flex', gap: 12 }}>
                  <label style={{ display: 'flex', alignItems: 'center', gap: 6, cursor: 'pointer', padding: '8px 16px', border: `1px solid ${format === 'pdf' ? '#3b82f6' : '#e2e8f0'}`, borderRadius: 6, background: format === 'pdf' ? '#eff6ff' : '#fff', fontSize: 13, fontWeight: format === 'pdf' ? 600 : 400 }}>
                    <input type="radio" name="fmt" value="pdf" checked={format === 'pdf'} onChange={e => setFormat(e.target.value)} style={{ display: 'none' }} />
                    <FileText size={14} /> PDF
                  </label>
                  <label style={{ display: 'flex', alignItems: 'center', gap: 6, cursor: 'pointer', padding: '8px 16px', border: `1px solid ${format === 'excel' ? '#3b82f6' : '#e2e8f0'}`, borderRadius: 6, background: format === 'excel' ? '#eff6ff' : '#fff', fontSize: 13, fontWeight: format === 'excel' ? 600 : 400 }}>
                    <input type="radio" name="fmt" value="excel" checked={format === 'excel'} onChange={e => setFormat(e.target.value)} style={{ display: 'none' }} />
                    <FileText size={14} /> Excel
                  </label>
                </div>
              </div>

              {downloading && (
                <div style={{ margin: '16px 0' }}>
                  <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: 12, marginBottom: 6 }}>
                    <span style={{ color: '#475569' }}>Mengompres file...</span>
                    <span style={{ fontFamily: 'monospace', fontWeight: 600 }}>{Math.round(progress)}%</span>
                  </div>
                  <div style={{ height: 8, background: '#e2e8f0', borderRadius: 4, overflow: 'hidden' }}>
                    <div style={{ height: '100%', width: `${progress}%`, background: 'linear-gradient(90deg, #8b5cf6, #3b82f6)', borderRadius: 4, transition: 'width 0.3s ease' }} />
                  </div>
                </div>
              )}

              {result && (
                <div style={{ margin: '16px 0', padding: 16, background: '#f0fdf4', border: '1px solid #bbf7d0', borderRadius: 8, display: 'flex', alignItems: 'center', gap: 12 }}>
                  <CheckCircle size={20} color="#16a34a" />
                  <div>
                    <div style={{ fontWeight: 600, fontSize: 13, color: '#166534' }}>Download Berhasil</div>
                    <div style={{ fontSize: 12, color: '#475569' }}>{result.count || 0} file {format.toUpperCase()} berhasil dikompres</div>
                  </div>
                </div>
              )}

              <div style={{ marginTop: 20 }}>
                <button className="erp-btn erp-btn-primary" onClick={handleDownload} disabled={downloading || !selectedPeriode} style={{ width: '100%', justifyContent: 'center' }}>
                  {downloading ? <><Loader2 size={14} className="erp-spin" /> Mengompres...</> : <><Download size={14} /> Download ZIP</>}
                </button>
              </div>
            </div>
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

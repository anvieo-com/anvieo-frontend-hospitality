'use client';
import { useState, useEffect, useCallback, useRef } from 'react';
import { apiRequest } from '@/lib/api';
import { Loader2, Upload, CheckCircle, XCircle, FileText, AlertTriangle } from 'lucide-react';

const fmt = (n: number) => new Intl.NumberFormat('id-ID').format(n || 0);
const fmtCurrency = (n: number) => `Rp ${fmt(n)}`;

export default function UploadKonfirmasiPage() {
  const [disbursements, setDisbursements] = useState<any[]>([]);
  const [selectedDisb, setSelectedDisb] = useState('');
  const [file, setFile] = useState<File | null>(null);
  const [uploading, setUploading] = useState(false);
  const [results, setResults] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const fileRef = useRef<HTMLInputElement>(null);
  const [toast, setToast] = useState<{ message: string; type: 'success' | 'error' } | null>(null);

  const fetchDisbursements = useCallback(async () => {
    setLoading(true);
    try {
      const data = await apiRequest('/payroll/disbursements').catch(() => []);
      const items = Array.isArray(data) ? data : data?.items || [];
      setDisbursements(items.filter((d: any) => d.status === 'generated' || d.status === 'uploaded'));
    } catch {} finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => { fetchDisbursements(); }, [fetchDisbursements]);
  useEffect(() => { if (toast) { const t = setTimeout(() => setToast(null), 3000); return () => clearTimeout(t); } }, [toast]);

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const f = e.target.files?.[0];
    if (f) setFile(f);
  };

  const handleUpload = async () => {
    if (!selectedDisb) { setToast({ message: 'Pilih disbursement terlebih dahulu', type: 'error' }); return; }
    if (!file) { setToast({ message: 'Pilih file konfirmasi terlebih dahulu', type: 'error' }); return; }
    setUploading(true);
    setResults([]);

    try {
      const formData = new FormData();
      formData.append('file', file);
      const res = await apiRequest(`/payroll/disbursements/${selectedDisb}/upload-confirmation`, {
        method: 'POST',
        body: formData,
        headers: {},
      });
      setResults(Array.isArray(res) ? res : res?.items || res?.results || []);
      setToast({ message: 'File berhasil diupload dan di-match!', type: 'success' });
    } catch (err: any) {
      setToast({ message: err.message || 'Gagal upload file', type: 'error' });
    } finally {
      setUploading(false);
    }
  };

  const successCount = results.filter(r => r.status === 'success').length;
  const failedCount = results.filter(r => r.status === 'failed').length;

  return (
    <div className="erp-page" style={{ display: 'flex', flexDirection: 'column', height: '100%', overflow: 'hidden' }}>
      <div className="erp-topbar" style={{ flexShrink: 0 }}>
        <div>
          <div className="erp-topbar-title">Upload Konfirmasi Transfer</div>
          <div className="erp-topbar-sub">Upload file konfirmasi dari bank untuk auto-match</div>
        </div>
      </div>

      <div className="erp-scroll" style={{ flex: 1, overflowY: 'auto', padding: '24px' }}>
        <div className="erp-card" style={{ marginBottom: 24 }}>
          <div className="erp-card-header">
            <Upload size={14} />
            <span style={{ fontWeight: 600, fontSize: 14 }}>Upload File</span>
          </div>
          <div style={{ padding: '16px 20px' }}>
            <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr auto', gap: 12, alignItems: 'end' }}>
              <div className="erp-field">
                <label className="erp-label">Disbursement <span style={{ color: '#ef4444' }}>*</span></label>
                <select className="erp-select" value={selectedDisb} onChange={e => { setSelectedDisb(e.target.value); setResults([]); }} style={{ width: '100%' }}>
                  <option value="">-- Pilih Disbursement --</option>
                  {disbursements.map((d: any) => (
                    <option key={d.id} value={d.id}>{d.periode} — {d.bank} ({d.status})</option>
                  ))}
                </select>
              </div>
              <div className="erp-field">
                <label className="erp-label">File Konfirmasi <span style={{ color: '#ef4444' }}>*</span></label>
                <div style={{ display: 'flex', gap: 8, alignItems: 'center' }}>
                  <input ref={fileRef} type="file" accept=".csv,.xlsx,.xls,.txt" onChange={handleFileChange} style={{ display: 'none' }} />
                  <button className="erp-btn" onClick={() => fileRef.current?.click()} style={{ flex: 1 }}>
                    <FileText size={14} /> {file ? file.name : 'Pilih File'}
                  </button>
                </div>
              </div>
              <button className="erp-btn erp-btn-primary" onClick={handleUpload} disabled={uploading || !selectedDisb || !file}>
                {uploading ? <Loader2 size={14} className="erp-spin" /> : <Upload size={14} />} Upload & Match
              </button>
            </div>
          </div>
        </div>

        {results.length > 0 && (
          <>
            <div style={{ display: 'flex', gap: 16, marginBottom: 16 }}>
              <div className="erp-card" style={{ padding: 12, flex: 1, display: 'flex', alignItems: 'center', gap: 8 }}>
                <CheckCircle size={16} color="#16a34a" />
                <div><div style={{ fontSize: 10, color: '#64748b' }}>Success</div><div style={{ fontSize: 16, fontWeight: 700, color: '#166534' }}>{successCount}</div></div>
              </div>
              <div className="erp-card" style={{ padding: 12, flex: 1, display: 'flex', alignItems: 'center', gap: 8 }}>
                <XCircle size={16} color="#ef4444" />
                <div><div style={{ fontSize: 10, color: '#64748b' }}>Failed</div><div style={{ fontSize: 16, fontWeight: 700, color: '#991b1b' }}>{failedCount}</div></div>
              </div>
              <div className="erp-card" style={{ padding: 12, flex: 1, display: 'flex', alignItems: 'center', gap: 8 }}>
                <AlertTriangle size={16} color="#f59e0b" />
                <div><div style={{ fontSize: 10, color: '#64748b' }}>Total</div><div style={{ fontSize: 16, fontWeight: 700 }}>{results.length}</div></div>
              </div>
            </div>

            <div className="erp-card">
              <div className="erp-card-header">
                <FileText size={14} />
                <span style={{ fontWeight: 600, fontSize: 13 }}>Hasil Matching</span>
              </div>
              <table className="erp-table erp-table-compact">
                <thead>
                  <tr>
                    <th>Nama</th>
                    <th>Rekening</th>
                    <th style={{ textAlign: 'right' }}>Nominal</th>
                    <th style={{ textAlign: 'center' }}>Status</th>
                    <th>Reference</th>
                  </tr>
                </thead>
                <tbody>
                  {results.map((r: any, i: number) => (
                    <tr key={i}>
                      <td style={{ fontWeight: 600, fontSize: 12 }}>{r.employee_name || r.name || '-'}</td>
                      <td style={{ fontFamily: 'monospace', fontSize: 12 }}>{r.account_no || '-'}</td>
                      <td style={{ textAlign: 'right', fontFamily: 'monospace', fontSize: 12 }}>{fmtCurrency(r.amount)}</td>
                      <td style={{ textAlign: 'center' }}>
                        <span style={{
                          display: 'inline-block', padding: '2px 10px', borderRadius: 8, fontSize: 10, fontWeight: 600,
                          background: r.status === 'success' ? '#dcfce7' : '#fef2f2',
                          color: r.status === 'success' ? '#166534' : '#991b1b',
                        }}>
                          {r.status === 'success' ? 'Success' : 'Failed'}
                        </span>
                      </td>
                      <td style={{ fontFamily: 'monospace', fontSize: 12, color: '#64748b' }}>{r.reference || '-'}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </>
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

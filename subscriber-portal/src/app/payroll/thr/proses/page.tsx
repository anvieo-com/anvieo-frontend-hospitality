'use client';
import { useState, useEffect, useCallback } from 'react';
import { apiRequest } from '@/lib/api';
import { Plus, Edit2, Trash2, Search, Loader2, Gift, X } from 'lucide-react';
import { usePerm } from '@/components/PermissionGate';

const fmt = (n: number) => new Intl.NumberFormat('id-ID').format(n || 0);

interface THRRow {
  employee_id: string;
  employee_name: string;
  work_months: number;
  basic_salary: number;
  proportion: number;
  thr_amount: number;
  status?: string;
}

export default function ProsesTHRPage() {
  const { canCreate, canApprove } = usePerm('/payroll/thr/proses');
  const [tahun, setTahun] = useState(new Date().getFullYear());
  const [loading, setLoading] = useState(false);
  const [processing, setProcessing] = useState(false);
  const [approving, setApproving] = useState(false);
  const [preview, setPreview] = useState<THRRow[]>([]);
  const [search, setSearch] = useState('');
  const [generated, setGenerated] = useState(false);
  const [toast, setToast] = useState<{ message: string; type: 'success' | 'error' } | null>(null);

  useEffect(() => { if (toast) { const t = setTimeout(() => setToast(null), 3000); return () => clearTimeout(t); } }, [toast]);

  const handlePreview = async () => {
    setLoading(true);
    setPreview([]);
    setGenerated(false);
    try {
      const data = await apiRequest('/payroll/thr/calculate', { method: 'POST', body: JSON.stringify({ year: tahun, preview_only: true }) });
      setPreview(Array.isArray(data) ? data : data?.items || []);
      if ((Array.isArray(data) ? data : data?.items || []).length === 0) {
        setToast({ message: 'Tidak ada karyawan yang memenuhi syarat THR', type: 'error' });
      }
    } catch (err: any) {
      setToast({ message: err.message || 'Gagal memuat preview THR', type: 'error' });
    } finally { setLoading(false); }
  };

  const handleProses = async () => {
    if (preview.length === 0) { setToast({ message: 'Jalankan preview terlebih dahulu', type: 'error' }); return; }
    if (!confirm(`Yakin ingin memproses THR ${tahun} untuk ${preview.length} karyawan?`)) return;
    setProcessing(true);
    try {
      await apiRequest('/payroll/thr/calculate', { method: 'POST', body: JSON.stringify({ year: tahun, preview_only: false }) });
      setGenerated(true);
      setToast({ message: `THR ${tahun} berhasil diproses untuk ${preview.length} karyawan!`, type: 'success' });
      handlePreview();
    } catch (err: any) {
      setToast({ message: err.message || 'Gagal memproses THR', type: 'error' });
    } finally { setProcessing(false); }
  };

  const handleApprove = async () => {
    if (!confirm(`Yakin ingin approve dan posting THR ${tahun}?`)) return;
    setApproving(true);
    try {
      await apiRequest('/payroll/thr/approve', { method: 'POST', body: JSON.stringify({ year: tahun }) });
      setToast({ message: `THR ${tahun} berhasil di-approve dan diposting!`, type: 'success' });
      handlePreview();
    } catch (err: any) {
      setToast({ message: err.message || 'Gagal approve THR', type: 'error' });
    } finally { setApproving(false); }
  };

  const filtered = preview.filter((r: THRRow) => {
    if (!search) return true;
    const s = search.toLowerCase();
    return (r.employee_name || '').toLowerCase().includes(s) || (r.employee_id || '').toLowerCase().includes(s);
  });

  const totalTHR = filtered.reduce((s, r) => s + r.thr_amount, 0);

  const years = Array.from({ length: 5 }, (_, i) => new Date().getFullYear() - 2 + i);

  return (
    <div className="erp-page" style={{ display: 'flex', flexDirection: 'column', height: '100%', overflow: 'hidden' }}>
      <div className="erp-topbar" style={{ flexShrink: 0 }}>
        <div>
          <div className="erp-topbar-title">Proses THR</div>
          <div className="erp-topbar-sub">Hitung dan proses Tunjangan Hari Raya karyawan</div>
        </div>
        <div style={{ display: 'flex', gap: 10, alignItems: 'center' }}>
          <div style={{ position: 'relative' }}>
            <Search size={14} style={{ position: 'absolute', left: 10, top: '50%', transform: 'translateY(-50%)', color: '#94a3b8' }} />
            <input className="erp-input" value={search} onChange={e => setSearch(e.target.value)} placeholder="Cari karyawan..." style={{ paddingLeft: 32, width: 200 }} />
          </div>
        </div>
      </div>

      <div className="erp-scroll" style={{ flex: 1, overflowY: 'auto', padding: '20px 24px' }}>
        <div className="erp-card" style={{ marginBottom: 16, padding: 16 }}>
          <div style={{ display: 'flex', alignItems: 'flex-end', gap: 16 }}>
            <div className="erp-field" style={{ marginBottom: 0 }}>
              <label className="erp-label">Tahun</label>
              <select className="erp-select" value={tahun} onChange={e => setTahun(parseInt(e.target.value))} style={{ width: 120 }}>
                {years.map(y => <option key={y} value={y}>{y}</option>)}
              </select>
            </div>
            <button className="erp-btn erp-btn-primary" onClick={handlePreview} disabled={loading}>
              {loading ? <Loader2 size={14} className="erp-spin" /> : <Search size={14} />}
              {loading ? 'Memuat...' : 'Preview THR'}
            </button>
            {preview.length > 0 && canCreate && (
              <button className="erp-btn" style={{ background: '#16a34a', color: 'white', border: 'none' }} onClick={handleProses} disabled={processing}>
                {processing ? <Loader2 size={14} className="erp-spin" /> : <Gift size={14} />}
                {processing ? 'Memproses...' : 'Proses THR'}
              </button>
            )}
            {preview.length > 0 && canApprove && (
              <button className="erp-btn" style={{ background: '#7c3aed', color: 'white', border: 'none' }} onClick={handleApprove} disabled={approving}>
                {approving ? <Loader2 size={14} className="erp-spin" /> : <Gift size={14} />}
                {approving ? 'Approving...' : 'Approve & Post'}
              </button>
            )}
            {preview.length > 0 && (
              <div style={{ marginLeft: 'auto', textAlign: 'right' }}>
                <div style={{ fontSize: 11, color: '#64748b' }}>Total THR {tahun}</div>
                <div style={{ fontSize: 18, fontWeight: 700, fontFamily: 'monospace', color: '#16a34a' }}>Rp {fmt(totalTHR)}</div>
                <div style={{ fontSize: 11, color: '#94a3b8' }}>{filtered.length} karyawan</div>
              </div>
            )}
          </div>
        </div>

        {preview.length === 0 && !loading ? (
          <div className="erp-card" style={{ textAlign: 'center', padding: 60 }}>
            <Gift size={48} style={{ color: '#94a3b8', marginBottom: 12 }} />
            <p style={{ fontWeight: 600, fontSize: 14, margin: '0 0 4px' }}>Belum Ada Preview THR</p>
            <p style={{ fontSize: 12, color: '#64748b', margin: 0 }}>Pilih tahun dan klik &quot;Preview THR&quot; untuk melihat perhitungan.</p>
          </div>
        ) : (
          <div className="erp-card">
            <table className="erp-table erp-table-compact">
              <thead>
                <tr>
                  <th style={{ width: 50 }}>No</th>
                  <th>Nama Karyawan</th>
                  <th style={{ textAlign: 'center' }}>Masa Kerja (bln)</th>
                  <th style={{ textAlign: 'right' }}>Gaji Pokok</th>
                  <th style={{ textAlign: 'center' }}>Proporsi</th>
                  <th style={{ textAlign: 'right' }}>THR Amount</th>
                  <th style={{ textAlign: 'center' }}>Status</th>
                </tr>
              </thead>
              <tbody>
                {filtered.map((row: THRRow, idx: number) => (
                  <tr key={row.employee_id || idx}>
                    <td>{idx + 1}</td>
                    <td>
                      <div style={{ fontWeight: 600, fontSize: 12 }}>{row.employee_name || '-'}</div>
                      <div style={{ fontSize: 10, color: '#94a3b8', fontFamily: 'monospace' }}>{row.employee_id}</div>
                    </td>
                    <td style={{ textAlign: 'center', fontFamily: 'monospace', fontSize: 12 }}>{row.work_months}</td>
                    <td style={{ textAlign: 'right', fontFamily: 'monospace', fontSize: 12 }}>Rp {fmt(row.basic_salary)}</td>
                    <td style={{ textAlign: 'center', fontSize: 12 }}>
                      <span style={{ padding: '2px 8px', borderRadius: 8, fontSize: 10, fontWeight: 600, background: row.proportion >= 1 ? '#dcfce7' : '#fef3c7', color: row.proportion >= 1 ? '#166534' : '#92400e' }}>
                        {(row.proportion * 100).toFixed(0)}%
                      </span>
                    </td>
                    <td style={{ textAlign: 'right', fontFamily: 'monospace', fontSize: 13, fontWeight: 700, color: '#16a34a' }}>Rp {fmt(row.thr_amount)}</td>
                    <td style={{ textAlign: 'center' }}>
                      <span style={{ display: 'inline-block', padding: '2px 8px', borderRadius: 8, fontSize: 10, fontWeight: 600, background: row.status === 'approved' ? '#dcfce7' : row.status === 'posted' ? '#f3e8ff' : '#f1f5f9', color: row.status === 'approved' ? '#166534' : row.status === 'posted' ? '#7c3aed' : '#475569' }}>
                        {row.status === 'approved' ? 'Approved' : row.status === 'posted' ? 'Posted' : 'Draft'}
                      </span>
                    </td>
                  </tr>
                ))}
              </tbody>
              {filtered.length > 0 && (
                <tfoot>
                  <tr style={{ fontWeight: 700, background: '#f8fafc' }}>
                    <td colSpan={5} style={{ textAlign: 'right', fontSize: 13 }}>TOTAL</td>
                    <td style={{ textAlign: 'right', fontFamily: 'monospace', fontSize: 14, color: '#16a34a' }}>Rp {fmt(totalTHR)}</td>
                    <td></td>
                  </tr>
                </tfoot>
              )}
            </table>
          </div>
        )}
      </div>

      <div className="erp-card-footer" style={{ borderTop: '1px solid var(--border)', background: 'var(--surface)', padding: '12px 24px', flexShrink: 0, display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
        <span style={{ fontSize: 12, color: '#94a3b8' }}>{filtered.length} karyawan | THR {tahun}</span>
      </div>

      {toast && (
        <div style={{ position: 'fixed', bottom: 24, right: 24, zIndex: 99999, display: 'flex', alignItems: 'center', gap: 10, padding: '12px 20px', background: toast.type === 'success' ? '#f0fdf4' : '#fef2f2', border: `1px solid ${toast.type === 'success' ? '#bbf7d0' : '#fecaca'}`, borderRadius: 10, boxShadow: '0 4px 12px rgba(0,0,0,0.1)', fontSize: 13, fontWeight: 600, color: toast.type === 'success' ? '#166534' : '#991b1b' }}>
          {toast.type === 'success' ? '✓' : '✕'} {toast.message}
        </div>
      )}
    </div>
  );
}

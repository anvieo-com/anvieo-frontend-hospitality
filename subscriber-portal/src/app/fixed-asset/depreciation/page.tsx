'use client';
import React, { useState, useEffect, useCallback } from 'react';
import { Play, Loader2, CheckCircle, AlertCircle, TrendingDown, Eye } from 'lucide-react';
import { api } from '@/lib/api';
import { usePerm } from '@/components/PermissionGate';
import LoadingOverlay from '@/components/LoadingOverlay';

export default function DepreciationPage() {
  const { canCreate } = usePerm('/fixed-asset/depreciation');
  const now = new Date();
  const [year, setYear] = useState(now.getFullYear());
  const [month, setMonth] = useState(now.getMonth() + 1);
  const [preview, setPreview] = useState<any[]>([]);
  const [loading, setLoading] = useState(false);
  const [running, setRunning] = useState(false);
  const [result, setResult] = useState<any>(null);
  const [toast, setToast] = useState<{ msg: string; ok: boolean } | null>(null);

  const notify = (msg: string, ok = true) => { setToast({ msg, ok }); setTimeout(() => setToast(null), 3500); };
  const fmt = (n: number) => n?.toLocaleString('id-ID', { maximumFractionDigits: 0 }) || '0';
  const months = ['Januari', 'Februari', 'Maret', 'April', 'Mei', 'Juni', 'Juli', 'Agustus', 'September', 'Oktober', 'November', 'Desember'];

  const fetchPreview = useCallback(async () => {
    setLoading(true);
    setPreview([]);
    setResult(null);
    try {
      const res = await api.get(`/fixed-asset/depreciation/preview?year=${year}&month=${month}`);
      if (res.success) setPreview(res.data || []);
    } catch (e: any) { notify(e?.message || 'Gagal memuat preview', false); }
    finally { setLoading(false); }
  }, [year, month]);

  useEffect(() => { fetchPreview(); }, [fetchPreview]);

  const handleRun = async () => {
    if (!confirm(`Jalankan penyusutan untuk ${months[month - 1]} ${year}?`)) return;
    setRunning(true);
    try {
      const res = await api.post('/fixed-asset/depreciation/run', { year, month });
      if (res.success) {
        setResult(res.data);
        const errors: string[] = res.data.errors || [];
        if (errors.length > 0) {
          notify(`${res.data.processed} aset disusutkan, ${errors.length} gagal. ${errors[0]}`, false);
        } else {
          notify(`Berhasil! ${res.data.processed} aset disusutkan`);
        }
        fetchPreview();
      }
    } catch (e: any) { notify(e?.message || 'Gagal menjalankan penyusutan', false); }
    finally { setRunning(false); }
  };

  const totalDepr = preview.reduce((sum: number, p: any) => sum + (p.depreciation_amount || 0), 0);

  return (
    <div className="erp-page">
      <LoadingOverlay loading={loading} text="Memuat preview penyusutan..." />
      {toast && <div className={`erp-toast ${toast.ok ? 'success' : 'error'}`} style={{ position: 'fixed', top: 20, right: 20, zIndex: 9999 }}>{toast.ok ? <CheckCircle size={14} /> : <AlertCircle size={14} />} {toast.msg}</div>}

      <div className="erp-topbar">
        <div>
          <div className="erp-topbar-title">Jalankan Penyusutan</div>
          <div className="erp-topbar-sub">Proses penyusutan bulanan untuk semua aset aktif</div>
        </div>
        <div style={{ display: 'flex', gap: 10, alignItems: 'center' }}>
          <select className="erp-select" style={{ width: 120 }} value={month} onChange={e => setMonth(parseInt(e.target.value))}>
            {months.map((m, i) => <option key={i + 1} value={i + 1}>{m}</option>)}
          </select>
          <input className="erp-input" type="number" style={{ width: 80 }} value={year} onChange={e => setYear(parseInt(e.target.value))} />
          {canCreate && (
            <button className="erp-btn erp-btn-primary" onClick={handleRun} disabled={running || preview.length === 0}>
              {running ? <Loader2 size={14} className="erp-spin" /> : <Play size={14} />} Jalankan
            </button>
          )}
        </div>
      </div>

      <div className="erp-scroll">
        {result && (
          <div className="erp-card" style={{ padding: 16, marginBottom: 16 }}>
            <div style={{ fontWeight: 700, fontSize: 13, marginBottom: 8 }}>Hasil Penyusutan</div>
            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(4, 1fr)', gap: 12 }}>
              <div><div style={{ fontSize: 11, color: 'var(--text-faint)' }}>Diproses</div><div style={{ fontSize: 18, fontWeight: 700, color: '#16a34a' }}>{result.processed}</div></div>
              <div><div style={{ fontSize: 11, color: 'var(--text-faint)' }}>Dilewati</div><div style={{ fontSize: 18, fontWeight: 700 }}>{result.skipped}</div></div>
              <div><div style={{ fontSize: 11, color: 'var(--text-faint)' }}>Total Depr</div><div style={{ fontSize: 18, fontWeight: 700, fontFamily: 'monospace' }}>Rp {fmt(result.total_depreciation)}</div></div>
              <div><div style={{ fontSize: 11, color: 'var(--text-faint)' }}>Jurnal</div><div style={{ fontSize: 18, fontWeight: 700 }}>{result.journal_ids?.length || 0}</div></div>
            </div>
            {result.errors?.length > 0 && (
              <div style={{ marginTop: 8, padding: '8px 12px', background: '#fef2f2', borderRadius: 6, fontSize: 11, color: '#dc2626' }}>
                {result.errors.map((e: string, i: number) => <div key={i}>{e}</div>)}
              </div>
            )}
          </div>
        )}

        <div className="erp-card">
          <div style={{ padding: '12px 16px', borderBottom: '1px solid var(--border)', display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
            <span style={{ fontWeight: 600, fontSize: 13 }}>Preview — {months[month - 1]} {year}</span>
            <span style={{ fontSize: 12, fontFamily: 'monospace', fontWeight: 700 }}>Total: Rp {fmt(totalDepr)}</span>
          </div>
          <table className="erp-table">
            <thead>
              <tr>
                <th style={{ width: 100 }}>Kode</th>
                <th>Deskripsi</th>
                <th style={{ width: 100, textAlign: 'center' }}>Kategori</th>
                <th style={{ width: 130, textAlign: 'right' }}>NBV Saat Ini</th>
                <th style={{ width: 130, textAlign: 'right' }}>Penyusutan</th>
                <th style={{ width: 80, textAlign: 'center' }}>Status</th>
              </tr>
            </thead>
            <tbody>
              {preview.length === 0 ? (
                <tr><td colSpan={6} style={{ textAlign: 'center', padding: 40, color: 'var(--text-faint)' }}><TrendingDown size={32} style={{ opacity: 0.1, marginBottom: 8 }} /><p>Tidak ada aset yang perlu disusutkan untuk periode ini.</p></td></tr>
              ) : preview.map((item: any) => (
                <tr key={item.asset_id}>
                  <td><span style={{ fontFamily: 'monospace', fontWeight: 700, fontSize: 12, color: '#2563eb' }}>{item.asset_code}</span></td>
                  <td style={{ fontWeight: 500, fontSize: 12 }}>{item.description}</td>
                  <td style={{ textAlign: 'center', fontSize: 11 }}>{item.category}</td>
                  <td style={{ textAlign: 'right', fontFamily: 'monospace', fontSize: 12 }}>{fmt(item.current_nbv)}</td>
                  <td style={{ textAlign: 'right', fontFamily: 'monospace', fontSize: 12, fontWeight: 700, color: '#d97706' }}>{fmt(item.depreciation_amount)}</td>
                  <td style={{ textAlign: 'center' }}><span style={{ padding: '2px 6px', borderRadius: 8, fontSize: 10, fontWeight: 600, background: '#fef3c7', color: '#92400e' }}>{item.status}</span></td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}

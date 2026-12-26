'use client';
import LoadingOverlay from "@/components/LoadingOverlay";
import { useState, useEffect, useCallback } from 'react';
import { apiRequest } from '@/lib/api';
import { Loader2, ShieldCheck, Download } from 'lucide-react';
import { usePerm } from '@/components/PermissionGate';

const fmt = (n: number) => new Intl.NumberFormat('id-ID').format(n || 0);

interface BPJSRekap {
  jenis: string;
  tarif_kry: number;
  tarif_prsh: number;
  total_kry: number;
  total_prsh: number;
}

export default function RekapBPJSPage() {
  usePerm('/payroll/laporan/rekap-bpjs');
  const [runs, setRuns] = useState<any[]>([]);
  const [rekap, setRekap] = useState<BPJSRekap[]>([]);
  const [loading, setLoading] = useState(true);
  const [selectedRun, setSelectedRun] = useState('');
  const [toast, setToast] = useState<{ message: string; type: 'success' | 'error' } | null>(null);

  const fetchRuns = useCallback(async () => {
    setLoading(true);
    try {
      const data = await apiRequest('/payroll/run').catch(() => []);
      const runList = Array.isArray(data) ? data : data?.items || [];
      setRuns(runList);
      if (runList.length > 0) {
        const latest = runList.find((r: any) => r.status === 'approved' || r.status === 'disbursed') || runList[0];
        setSelectedRun(latest.id);
      }
    } catch (err: any) {
      setToast({ message: err.message || 'Gagal memuat data', type: 'error' });
    } finally {
      setLoading(false);
    }
  }, []);

  const fetchRekap = useCallback(async () => {
    if (!selectedRun) { setRekap([]); return; }
    setLoading(true);
    try {
      const det = await apiRequest(`/payroll/run/${selectedRun}/details`).catch(() => []);
      const detailList: any[] = Array.isArray(det) ? det : det?.items || [];

      const bpjsTypes = [
        { key: 'kes', label: 'BPJS Kesehatan', tarif_kry: 1, tarif_prsh: 4 },
        { key: 'jht', label: 'Jaminan Hari Tua', tarif_kry: 2, tarif_prsh: 3.7 },
        { key: 'jp', label: 'Jaminan Pensiun', tarif_kry: 1, tarif_prsh: 2 },
        { key: 'jkk', label: 'Jaminan Kecelakaan Kerja', tarif_kry: 0, tarif_prsh: 0.24 },
        { key: 'jkm', label: 'Jaminan Kematian', tarif_kry: 0, tarif_prsh: 0.3 },
      ];

      const result: BPJSRekap[] = bpjsTypes.map(bt => {
        const total_kry = detailList.reduce((s: number, d: any) => s + Number(d[`bpjs_${bt.key}_employee`] || d[`bpjs_${bt.key}_kry`] || 0), 0);
        const total_prsh = detailList.reduce((s: number, d: any) => s + Number(d[`bpjs_${bt.key}_employer`] || d[`bpjs_${bt.key}_prsh`] || d[`bpjs_${bt.key}`] || 0), 0);
        return { jenis: bt.label, tarif_kry: bt.tarif_kry, tarif_prsh: bt.tarif_prsh, total_kry, total_prsh };
      });

      setRekap(result);
    } catch (err: any) {
      setToast({ message: err.message || 'Gagal memuat rekap', type: 'error' });
    } finally {
      setLoading(false);
    }
  }, [selectedRun]);

  useEffect(() => { fetchRuns(); }, [fetchRuns]);
  useEffect(() => { fetchRekap(); }, [fetchRekap]);
  useEffect(() => { if (toast) { const t = setTimeout(() => setToast(null), 3000); return () => clearTimeout(t); } }, [toast]);

  const grandTotal = rekap.reduce((s: number, r: BPJSRekap) => s + r.total_kry + r.total_prsh, 0);

  const handleExport = () => {
    const w = window.open('', '_blank');
    if (!w) return;
    w.document.write(`<html><head><title>Rekap BPJS</title><style>body{font-family:Arial,sans-serif;padding:24px}table{width:100%;border-collapse:collapse;margin-top:16px}th,td{border:1px solid #ddd;padding:6px 10px;font-size:12px}th{background:#f5f5f5}.right{text-align:right}.bold{font-weight:700}</style></head><body>`);
    w.document.write(`<h2 style="margin:0">Rekap BPJS</h2><p>Run: ${runs.find(r => r.id === selectedRun)?.periode || selectedRun}</p>`);
    w.document.write('<table><thead><tr><th>Jenis</th><th class="right">Tarif Kry (%)</th><th class="right">Tarif Prsh (%)</th><th class="right">Total Kry</th><th class="right">Total Prsh</th><th class="right">Grand Total</th></tr></thead><tbody>');
    rekap.forEach(r => {
      w.document.write(`<tr><td>${r.jenis}</td><td class="right">${r.tarif_kry}%</td><td class="right">${r.tarif_prsh}%</td><td class="right">${fmt(r.total_kry)}</td><td class="right">${fmt(r.total_prsh)}</td><td class="right bold">${fmt(r.total_kry + r.total_prsh)}</td></tr>`);
    });
    w.document.write(`<tr style="font-weight:700;background:#f0fdf4"><td colspan="3">GRAND TOTAL</td><td class="right">${fmt(rekap.reduce((s, r) => s + r.total_kry, 0))}</td><td class="right">${fmt(rekap.reduce((s, r) => s + r.total_prsh, 0))}</td><td class="right">${fmt(grandTotal)}</td></tr>`);
    w.document.write('</tbody></table></body></html>');
    w.document.close();
    w.print();
  };

  return (
    <div className="erp-page" style={{ display: 'flex', flexDirection: 'column', height: '100%', overflow: 'hidden' }}>
      <div className="erp-topbar" style={{ flexShrink: 0 }}>
        <div>
          <div className="erp-topbar-title"><ShieldCheck size={18} style={{ marginRight: 8, verticalAlign: 'middle' }} />Rekap BPJS</div>
          <div className="erp-topbar-sub">Ringkasan iuran BPJS per jenis</div>
        </div>
        <div style={{ display: 'flex', gap: 10, alignItems: 'center' }}>
          <select className="erp-select" value={selectedRun} onChange={e => setSelectedRun(e.target.value)} style={{ width: 200 }}>
            <option value="">-- Pilih Run --</option>
            {runs.map((r: any) => <option key={r.id} value={r.id}>{r.periode || r.period_name || r.run_date} ({r.status})</option>)}
          </select>
          <button className="erp-btn" onClick={handleExport}><Download size={14} /> Export</button>
        </div>
      </div>

      <div className="erp-scroll" style={{ flex: 1, overflowY: 'auto', padding: '0 24px' }}>
        <div className="erp-card" style={{ borderBottom: 'none', borderBottomLeftRadius: 0, borderBottomRightRadius: 0 }}>
          {loading ? (
              <LoadingOverlay loading text="Memuat data..." />
            ) : rekap.length === 0 ? (
            <div className="erp-empty"><ShieldCheck size={32} style={{ marginBottom: 8 }} /><p style={{ fontWeight: 600, margin: '0 0 4px' }}>Tidak Ada Data</p><p style={{ fontSize: 12, margin: 0 }}>Pilih payroll run untuk melihat rekap BPJS.</p></div>
          ) : (
            <table className="erp-table erp-table-compact">
              <thead>
                <tr>
                  <th>Jenis</th>
                  <th style={{ textAlign: 'right' }}>Tarif Karyawan (%)</th>
                  <th style={{ textAlign: 'right' }}>Tarif Perusahaan (%)</th>
                  <th style={{ textAlign: 'right' }}>Total Karyawan</th>
                  <th style={{ textAlign: 'right' }}>Total Perusahaan</th>
                  <th style={{ textAlign: 'right' }}>Grand Total</th>
                </tr>
              </thead>
              <tbody>
                {rekap.map((r: BPJSRekap, idx: number) => (
                  <tr key={idx}>
                    <td style={{ fontWeight: 600 }}>{r.jenis}</td>
                    <td style={{ textAlign: 'right', fontFamily: 'monospace' }}>{r.tarif_kry}%</td>
                    <td style={{ textAlign: 'right', fontFamily: 'monospace' }}>{r.tarif_prsh}%</td>
                    <td style={{ textAlign: 'right', fontFamily: 'monospace' }}>{fmt(r.total_kry)}</td>
                    <td style={{ textAlign: 'right', fontFamily: 'monospace' }}>{fmt(r.total_prsh)}</td>
                    <td style={{ textAlign: 'right', fontFamily: 'monospace', fontWeight: 700 }}>{fmt(r.total_kry + r.total_prsh)}</td>
                  </tr>
                ))}
                <tr style={{ fontWeight: 700, background: '#f0fdf4' }}>
                  <td colSpan={3}>GRAND TOTAL</td>
                  <td style={{ textAlign: 'right', fontFamily: 'monospace' }}>{fmt(rekap.reduce((s, r) => s + r.total_kry, 0))}</td>
                  <td style={{ textAlign: 'right', fontFamily: 'monospace' }}>{fmt(rekap.reduce((s, r) => s + r.total_prsh, 0))}</td>
                  <td style={{ textAlign: 'right', fontFamily: 'monospace', fontSize: 14 }}>{fmt(grandTotal)}</td>
                </tr>
              </tbody>
            </table>
          )}
        </div>
      </div>

      <div className="erp-card-footer" style={{ borderTop: '1px solid var(--border)', background: 'var(--surface)', padding: '12px 24px', flexShrink: 0, display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
        <span style={{ fontSize: 12, color: '#94a3b8' }}>{rekap.length} jenis BPJS</span>
        <span style={{ fontSize: 13, fontWeight: 700 }}>Grand Total: Rp {fmt(grandTotal)}</span>
      </div>

      {toast && (
        <div style={{
          position: 'fixed', bottom: 24, right: 24, zIndex: 99999, display: 'flex', alignItems: 'center', gap: 10, padding: '12px 20px',
          background: toast.type === 'success' ? '#f0fdf4' : '#fef2f2', border: `1px solid ${toast.type === 'success' ? '#bbf7d0' : '#fecaca'}`,
          borderRadius: 10, boxShadow: '0 4px 12px rgba(0,0,0,0.1)', fontSize: 13, fontWeight: 600, color: toast.type === 'success' ? '#166534' : '#991b1b',
        }}>
          {toast.type === 'success' ? '✓' : '✕'} {toast.message}
        </div>
      )}
    </div>
  );
}

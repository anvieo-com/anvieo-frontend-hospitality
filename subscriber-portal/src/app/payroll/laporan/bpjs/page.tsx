'use client';
import LoadingOverlay from "@/components/LoadingOverlay";
import { useState, useEffect, useCallback } from 'react';
import { apiRequest } from '@/lib/api';
import { Search, Loader2, Shield, Download } from 'lucide-react';
import { usePerm } from '@/components/PermissionGate';

const fmt = (n: number) => new Intl.NumberFormat('id-ID').format(n || 0);

export default function DetailBPJSPage() {
  usePerm('/payroll/laporan/bpjs');
  const [runs, setRuns] = useState<any[]>([]);
  const [details, setDetails] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState('');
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

  const fetchDetails = useCallback(async () => {
    if (!selectedRun) { setDetails([]); return; }
    setLoading(true);
    try {
      const det = await apiRequest(`/payroll/run/${selectedRun}/details`).catch(() => []);
      setDetails(Array.isArray(det) ? det : det?.items || []);
    } catch (err: any) {
      setToast({ message: err.message || 'Gagal memuat detail', type: 'error' });
    } finally {
      setLoading(false);
    }
  }, [selectedRun]);

  useEffect(() => { fetchRuns(); }, [fetchRuns]);
  useEffect(() => { fetchDetails(); }, [fetchDetails]);
  useEffect(() => { if (toast) { const t = setTimeout(() => setToast(null), 3000); return () => clearTimeout(t); } }, [toast]);

  const filtered = details.filter((d: any) =>
    !search ||
    (d.employee_name || d.name || '').toLowerCase().includes(search.toLowerCase()) ||
    (d.nik || d.employee_id || '').toLowerCase().includes(search.toLowerCase())
  );

  const totals = filtered.reduce((acc: any, d: any) => ({
    kes_kry: acc.kes_kry + Number(d.bpjs_kes_employee || d.bpjs_kes_kry || 0),
    kes_prsh: acc.kes_prsh + Number(d.bpjs_kes_employer || d.bpjs_kes_prsh || 0),
    jht_kry: acc.jht_kry + Number(d.bpjs_jht_employee || d.bpjs_jht_kry || 0),
    jht_prsh: acc.jht_prsh + Number(d.bpjs_jht_employer || d.bpjs_jht_prsh || 0),
    jp_kry: acc.jp_kry + Number(d.bpjs_jp_employee || d.bpjs_jp_kry || 0),
    jp_prsh: acc.jp_prsh + Number(d.bpjs_jp_employer || d.bpjs_jp_prsh || 0),
    jkk: acc.jkk + Number(d.bpjs_jkk || 0),
    jkm: acc.jkm + Number(d.bpjs_jkm || 0),
  }), { kes_kry: 0, kes_prsh: 0, jht_kry: 0, jht_prsh: 0, jp_kry: 0, jp_prsh: 0, jkk: 0, jkm: 0 });

  const handleExport = () => {
    const w = window.open('', '_blank');
    if (!w) return;
    w.document.write(`<html><head><title>Detail BPJS</title><style>body{font-family:Arial,sans-serif;padding:24px}table{width:100%;border-collapse:collapse;margin-top:16px}th,td{border:1px solid #ddd;padding:6px 10px;font-size:11px}th{background:#f5f5f5}.right{text-align:right}.bold{font-weight:700}</style></head><body>`);
    w.document.write(`<h2 style="margin:0">Detail BPJS Per Karyawan</h2><p>Run: ${runs.find(r => r.id === selectedRun)?.periode || selectedRun}</p>`);
    w.document.write('<table><thead><tr><th>No</th><th>Nama</th><th class="right">Kes (Kry)</th><th class="right">Kes (Prsh)</th><th class="right">JHT (Kry)</th><th class="right">JHT (Prsh)</th><th class="right">JP (Kry)</th><th class="right">JP (Prsh)</th><th class="right">JKK</th><th class="right">JKM</th></tr></thead><tbody>');
    filtered.forEach((d: any, idx: number) => {
      w.document.write(`<tr><td>${idx + 1}</td><td>${d.employee_name || d.name || '-'}</td><td class="right">${fmt(d.bpjs_kes_employee || d.bpjs_kes_kry)}</td><td class="right">${fmt(d.bpjs_kes_employer || d.bpjs_kes_prsh)}</td><td class="right">${fmt(d.bpjs_jht_employee || d.bpjs_jht_kry)}</td><td class="right">${fmt(d.bpjs_jht_employer || d.bpjs_jht_prsh)}</td><td class="right">${fmt(d.bpjs_jp_employee || d.bpjs_jp_kry)}</td><td class="right">${fmt(d.bpjs_jp_employer || d.bpjs_jp_prsh)}</td><td class="right">${fmt(d.bpjs_jkk)}</td><td class="right">${fmt(d.bpjs_jkm)}</td></tr>`);
    });
    w.document.write('</tbody></table></body></html>');
    w.document.close();
    w.print();
  };

  return (
    <div className="erp-page" style={{ display: 'flex', flexDirection: 'column', height: '100%', overflow: 'hidden' }}>
      <div className="erp-topbar" style={{ flexShrink: 0 }}>
        <div>
          <div className="erp-topbar-title"><Shield size={18} style={{ marginRight: 8, verticalAlign: 'middle' }} />Detail BPJS</div>
          <div className="erp-topbar-sub">Rincian iuran BPJS per karyawan</div>
        </div>
        <div style={{ display: 'flex', gap: 10, alignItems: 'center' }}>
          <select className="erp-select" value={selectedRun} onChange={e => setSelectedRun(e.target.value)} style={{ width: 200 }}>
            <option value="">-- Pilih Run --</option>
            {runs.map((r: any) => <option key={r.id} value={r.id}>{r.periode || r.period_name || r.run_date} ({r.status})</option>)}
          </select>
          <div style={{ position: 'relative' }}>
            <Search size={14} style={{ position: 'absolute', left: 10, top: '50%', transform: 'translateY(-50%)', color: '#94a3b8' }} />
            <input className="erp-input" value={search} onChange={e => setSearch(e.target.value)} placeholder="Cari karyawan..." style={{ paddingLeft: 32, width: 200 }} />
          </div>
          <button className="erp-btn" onClick={handleExport}><Download size={14} /> Export</button>
        </div>
      </div>

      <div className="erp-scroll" style={{ flex: 1, overflowY: 'auto', padding: '0 24px' }}>
        <div className="erp-card" style={{ borderBottom: 'none', borderBottomLeftRadius: 0, borderBottomRightRadius: 0 }}>
          {loading ? (
              <LoadingOverlay loading text="Memuat data..." />
            ) : filtered.length === 0 ? (
            <div className="erp-empty"><Shield size={32} style={{ marginBottom: 8 }} /><p style={{ fontWeight: 600, margin: '0 0 4px' }}>Tidak Ada Data BPJS</p><p style={{ fontSize: 12, margin: 0 }}>Pilih payroll run untuk melihat detail BPJS.</p></div>
          ) : (
            <table className="erp-table erp-table-compact">
              <thead>
                <tr>
                  <th style={{ width: 50 }}>No</th>
                  <th>Nama</th>
                  <th style={{ textAlign: 'right' }}>Kes (Kry)</th>
                  <th style={{ textAlign: 'right' }}>Kes (Prsh)</th>
                  <th style={{ textAlign: 'right' }}>JHT (Kry)</th>
                  <th style={{ textAlign: 'right' }}>JHT (Prsh)</th>
                  <th style={{ textAlign: 'right' }}>JP (Kry)</th>
                  <th style={{ textAlign: 'right' }}>JP (Prsh)</th>
                  <th style={{ textAlign: 'right' }}>JKK</th>
                  <th style={{ textAlign: 'right' }}>JKM</th>
                </tr>
              </thead>
              <tbody>
                {filtered.map((d: any, idx: number) => (
                  <tr key={d.id || idx}>
                    <td>{idx + 1}</td>
                    <td style={{ fontWeight: 600 }}>{d.employee_name || d.name}</td>
                    <td style={{ textAlign: 'right', fontFamily: 'monospace', fontSize: 12 }}>{fmt(d.bpjs_kes_employee || d.bpjs_kes_kry)}</td>
                    <td style={{ textAlign: 'right', fontFamily: 'monospace', fontSize: 12 }}>{fmt(d.bpjs_kes_employer || d.bpjs_kes_prsh)}</td>
                    <td style={{ textAlign: 'right', fontFamily: 'monospace', fontSize: 12 }}>{fmt(d.bpjs_jht_employee || d.bpjs_jht_kry)}</td>
                    <td style={{ textAlign: 'right', fontFamily: 'monospace', fontSize: 12 }}>{fmt(d.bpjs_jht_employer || d.bpjs_jht_prsh)}</td>
                    <td style={{ textAlign: 'right', fontFamily: 'monospace', fontSize: 12 }}>{fmt(d.bpjs_jp_employee || d.bpjs_jp_kry)}</td>
                    <td style={{ textAlign: 'right', fontFamily: 'monospace', fontSize: 12 }}>{fmt(d.bpjs_jp_employer || d.bpjs_jp_prsh)}</td>
                    <td style={{ textAlign: 'right', fontFamily: 'monospace', fontSize: 12 }}>{fmt(d.bpjs_jkk)}</td>
                    <td style={{ textAlign: 'right', fontFamily: 'monospace', fontSize: 12 }}>{fmt(d.bpjs_jkm)}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          )}
        </div>
      </div>

      <div className="erp-card-footer" style={{ borderTop: '1px solid var(--border)', background: 'var(--surface)', padding: '12px 24px', flexShrink: 0, display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
        <span style={{ fontSize: 12, color: '#94a3b8' }}>{filtered.length} karyawan</span>
        <span style={{ fontSize: 12, fontWeight: 600 }}>
          Total: Kes {fmt(totals.kes_kry + totals.kes_prsh)} | JHT {fmt(totals.jht_kry + totals.jht_prsh)} | JP {fmt(totals.jp_kry + totals.jp_prsh)} | JKK {fmt(totals.jkk)} | JKM {fmt(totals.jkm)}
        </span>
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

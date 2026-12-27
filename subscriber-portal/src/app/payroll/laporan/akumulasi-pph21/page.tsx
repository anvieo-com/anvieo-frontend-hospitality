'use client';
import LoadingOverlay from "@/components/LoadingOverlay";
import { useState, useEffect, useCallback } from 'react';
import { apiRequest } from '@/lib/api';
import { Search, Loader2, FileText, Download } from 'lucide-react';
import { usePerm } from '@/components/PermissionGate';

const fmt = (n: number) => new Intl.NumberFormat('id-ID').format(n || 0);

export default function AkumulasiPPh21Page() {
  usePerm('/payroll/laporan/akumulasi-pph21');
  const [items, setItems] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [year, setYear] = useState(String(new Date().getFullYear()));
  const [search, setSearch] = useState('');
  const [toast, setToast] = useState<{ message: string; type: 'success' | 'error' } | null>(null);

  const fetchData = useCallback(async () => {
    setLoading(true);
    try {
      const runs = await apiRequest('/payroll/run').catch(() => []);
      const runList = Array.isArray(runs) ? runs : runs?.items || [];
      const approvedRuns = runList.filter((r: any) => String(r.period_year) === year && ['approved', 'disbursed'].includes(r.status));

      const employeeMap: Record<string, any> = {};

      for (const run of approvedRuns) {
        try {
          const details = await apiRequest(`/payroll/run/${run.id}/details`).catch(() => []);
          const detailList = Array.isArray(details) ? details : details?.items || [];
          for (const d of detailList) {
            const key = d.employee_id || d.employee_name;
            if (!employeeMap[key]) {
              employeeMap[key] = {
                employee_name: d.employee_name || d.name,
                employee_id: d.employee_id,
                nik: d.nik || d.employee_id || '-',
                ptkp: d.ptkp_status || '-',
                bruto_ytd: 0,
                pph21_ytd: 0,
                pph21_bulan_ini: 0,
              };
            }
            employeeMap[key].bruto_ytd += Number(d.gross_salary || d.total_gross || 0);
            employeeMap[key].pph21_ytd += Number(d.pph21 || 0);
            if (Number(year) === new Date().getFullYear() && Number(run.period_month) === new Date().getMonth() + 1) {
              employeeMap[key].pph21_bulan_ini += Number(d.pph21 || 0);
            }
          }
        } catch { /* skip */ }
      }

      setItems(Object.values(employeeMap));
    } catch (err: any) {
      setToast({ message: err.message || 'Gagal memuat data', type: 'error' });
    } finally {
      setLoading(false);
    }
  }, [year]);

  useEffect(() => { fetchData(); }, [fetchData]);
  useEffect(() => { if (toast) { const t = setTimeout(() => setToast(null), 3000); return () => clearTimeout(t); } }, [toast]);

  const filtered = items.filter((item: any) =>
    !search ||
    (item.employee_name || '').toLowerCase().includes(search.toLowerCase()) ||
    (item.nik || '').toLowerCase().includes(search.toLowerCase())
  );

  const totalPPh21YTD = filtered.reduce((s: number, i: any) => s + i.pph21_ytd, 0);

  const handleExport = () => {
    const w = window.open('', '_blank');
    if (!w) return;
    w.document.write(`<html><head><title>Akumulasi PPh 21</title><style>body{font-family:Arial,sans-serif;padding:24px}table{width:100%;border-collapse:collapse;margin-top:16px}th,td{border:1px solid #ddd;padding:6px 10px;font-size:12px}th{background:#f5f5f5}.right{text-align:right}.bold{font-weight:700}</style></head><body>`);
    w.document.write(`<h2 style="margin:0">Akumulasi PPh 21 YTD</h2><p>Total PPh 21 YTD: Rp ${fmt(totalPPh21YTD)}</p>`);
    w.document.write('<table><thead><tr><th>No</th><th>Nama</th><th>NIK</th><th>PTKP</th><th class="right">Bruto YTD</th><th class="right">PPh21 YTD</th><th class="right">PPh21 Bulan Ini</th></tr></thead><tbody>');
    filtered.forEach((item: any, idx: number) => {
      w.document.write(`<tr><td>${idx + 1}</td><td>${item.employee_name}</td><td>${item.nik}</td><td>${item.ptkp}</td><td class="right">${fmt(item.bruto_ytd)}</td><td class="right bold">${fmt(item.pph21_ytd)}</td><td class="right">${fmt(item.pph21_bulan_ini)}</td></tr>`);
    });
    w.document.write('</tbody></table></body></html>');
    w.document.close();
    w.print();
  };

  return (
    <div className="erp-page" style={{ display: 'flex', flexDirection: 'column', height: '100%', overflow: 'hidden' }}>
      <div className="erp-topbar" style={{ flexShrink: 0 }}>
        <div>
          <div className="erp-topbar-title"><FileText size={18} style={{ marginRight: 8, verticalAlign: 'middle' }} />Akumulasi PPh 21</div>
          <div className="erp-topbar-sub">Kumulatif PPh 21 per karyawan (Year-to-Date)</div>
        </div>
        <div style={{ display: 'flex', gap: 10, alignItems: 'center' }}>
          <input className="erp-input" type="number" min={2000} max={2100} aria-label="Tahun payroll" value={year} onChange={e => setYear(e.target.value)} style={{ width: 110 }} />
          <div style={{ position: 'relative' }}>
            <Search size={14} style={{ position: 'absolute', left: 10, top: '50%', transform: 'translateY(-50%)', color: '#94a3b8' }} />
            <input className="erp-input" value={search} onChange={e => setSearch(e.target.value)} placeholder="Cari karyawan..." style={{ paddingLeft: 32, width: 220 }} />
          </div>
          <button className="erp-btn" onClick={handleExport}><Download size={14} /> Export</button>
        </div>
      </div>

      <div className="erp-scroll" style={{ flex: 1, overflowY: 'auto', padding: '0 24px' }}>
        <div className="erp-card" style={{ borderBottom: 'none', borderBottomLeftRadius: 0, borderBottomRightRadius: 0 }}>
          {loading ? (
              <LoadingOverlay loading text="Memuat data..." />
            ) : filtered.length === 0 ? (
            <div className="erp-empty"><FileText size={32} style={{ marginBottom: 8 }} /><p style={{ fontWeight: 600, margin: '0 0 4px' }}>Belum Ada Data PPh 21</p><p style={{ fontSize: 12, margin: 0 }}>Jalankan payroll terlebih dahulu untuk melihat akumulasi PPh 21.</p></div>
          ) : (
            <table className="erp-table erp-table-compact">
              <thead>
                <tr>
                  <th style={{ width: 50 }}>No</th>
                  <th>Nama</th>
                  <th>NIK</th>
                  <th>PTKP</th>
                  <th style={{ textAlign: 'right' }}>Bruto YTD</th>
                  <th style={{ textAlign: 'right' }}>PPh21 YTD</th>
                  <th style={{ textAlign: 'right' }}>PPh21 Bulan Ini</th>
                </tr>
              </thead>
              <tbody>
                {filtered.map((item: any, idx: number) => (
                  <tr key={item.employee_id || idx}>
                    <td>{idx + 1}</td>
                    <td style={{ fontWeight: 600 }}>{item.employee_name}</td>
                    <td style={{ fontFamily: 'monospace', fontSize: 12 }}>{item.nik}</td>
                    <td>{item.ptkp}</td>
                    <td style={{ textAlign: 'right', fontFamily: 'monospace' }}>{fmt(item.bruto_ytd)}</td>
                    <td style={{ textAlign: 'right', fontFamily: 'monospace', fontWeight: 700 }}>{fmt(item.pph21_ytd)}</td>
                    <td style={{ textAlign: 'right', fontFamily: 'monospace' }}>{fmt(item.pph21_bulan_ini)}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          )}
        </div>
      </div>

      <div className="erp-card-footer" style={{ borderTop: '1px solid var(--border)', background: 'var(--surface)', padding: '12px 24px', flexShrink: 0, display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
        <span style={{ fontSize: 12, color: '#94a3b8' }}>{filtered.length} karyawan</span>
        <span style={{ fontSize: 13, fontWeight: 700 }}>Total PPh 21 YTD: Rp {fmt(totalPPh21YTD)}</span>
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

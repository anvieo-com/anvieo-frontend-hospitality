'use client';
import LoadingOverlay from "@/components/LoadingOverlay";
import { useState, useEffect, useCallback } from 'react';
import { apiRequest } from '@/lib/api';
import { Loader2, FileText, Download, Search } from 'lucide-react';
import { usePerm } from '@/components/PermissionGate';

const fmt = (n: number) => new Intl.NumberFormat('id-ID').format(n || 0);

const months = [
  { value: '1', label: 'Januari' }, { value: '2', label: 'Februari' }, { value: '3', label: 'Maret' },
  { value: '4', label: 'April' }, { value: '5', label: 'Mei' }, { value: '6', label: 'Juni' },
  { value: '7', label: 'Juli' }, { value: '8', label: 'Agustus' }, { value: '9', label: 'September' },
  { value: '10', label: 'Oktober' }, { value: '11', label: 'November' }, { value: '12', label: 'Desember' },
];

export default function SptMasaPage() {
  usePerm('/payroll/laporan/spt-masa');
  const [runs, setRuns] = useState<any[]>([]);
  const [details, setDetails] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [selectedMonth, setSelectedMonth] = useState((new Date().getMonth() + 1).toString());
  const [selectedYear, setSelectedYear] = useState(new Date().getFullYear().toString());
  const [search, setSearch] = useState('');
  const [toast, setToast] = useState<{ message: string; type: 'success' | 'error' } | null>(null);

  const years = Array.from({ length: 5 }, (_, i) => (new Date().getFullYear() - i).toString());

  const fetchData = useCallback(async () => {
    setLoading(true);
    try {
      const runsData = await apiRequest('/payroll/run').catch(() => []);
      const runList = Array.isArray(runsData) ? runsData : runsData?.items || [];
      setRuns(runList);

      const matchingRun = runList.find((r: any) => {
        const runMonth = String(r.month || '');
        const runYear = String(r.year || (r.periode || '').split('/')[1] || (r.run_date || '').substring(0, 4));
        return runMonth === selectedMonth && runYear === selectedYear && (r.status === 'approved' || r.status === 'posted');
      });

      if (matchingRun) {
        const det = await apiRequest(`/payroll/run/${matchingRun.id}/details`).catch(() => []);
        setDetails(Array.isArray(det) ? det : det?.items || []);
      } else {
        setDetails([]);
      }
    } catch (err: any) {
      setToast({ message: err.message || 'Gagal memuat data', type: 'error' });
    } finally {
      setLoading(false);
    }
  }, [selectedMonth, selectedYear]);

  useEffect(() => { fetchData(); }, [fetchData]);
  useEffect(() => { if (toast) { const t = setTimeout(() => setToast(null), 3000); return () => clearTimeout(t); } }, [toast]);

  const filtered = details.filter((d: any) =>
    !search ||
    (d.employee_name || d.name || '').toLowerCase().includes(search.toLowerCase()) ||
    (d.nik || d.employee_id || '').toLowerCase().includes(search.toLowerCase())
  );

  const summary = {
    total_bruto: filtered.reduce((s: number, d: any) => s + Number(d.gross_salary || d.total_gross || 0), 0),
    total_pph21: filtered.reduce((s: number, d: any) => s + Number(d.pph21 || 0), 0),
    total_bpjs_employee: filtered.reduce((s: number, d: any) => s + Number(d.total_bpjs || d.bpjs_employee || 0), 0),
    employee_count: filtered.length,
  };

  const handleExportCSV = () => {
    if (filtered.length === 0) { setToast({ message: 'Tidak ada data untuk diexport', type: 'error' }); return; }
    const header = 'Nama;NIK;Bruto;PPh21;BPJS Karyawan;Net Pay\n';
    const rows = filtered.map((d: any) =>
      `${d.employee_name || d.name || ''};${d.nik || d.employee_id || ''};${d.gross_salary || d.total_gross || 0};${d.pph21 || 0};${d.total_bpjs || d.bpjs_employee || 0};${d.net_salary || d.net_pay || 0}`
    ).join('\n');
    const blob = new Blob([header + rows], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `SPT_Masa_PPh21_${selectedMonth}_${selectedYear}.csv`;
    a.click();
    URL.revokeObjectURL(url);
    setToast({ message: 'CSV berhasil didownload', type: 'success' });
  };

  const handlePrint = () => {
    const w = window.open('', '_blank');
    if (!w) return;
    w.document.write(`<html><head><title>SPT Masa PPh 21 - ${months.find(m => m.value === selectedMonth)?.label} ${selectedYear}</title><style>body{font-family:Arial,sans-serif;padding:24px}table{width:100%;border-collapse:collapse;margin-top:16px}th,td{border:1px solid #ddd;padding:6px 10px;font-size:12px}th{background:#f5f5f5}.right{text-align:right}.bold{font-weight:700}</style></head><body>`);
    w.document.write(`<h2 style="margin:0">SPT Masa PPh 21</h2><p>Periode: ${months.find(m => m.value === selectedMonth)?.label} ${selectedYear}</p>`);
    w.document.write(`<p>Karyawan: ${summary.employee_count} | Bruto: Rp ${fmt(summary.total_bruto)} | PPh21: Rp ${fmt(summary.total_pph21)}</p>`);
    w.document.write('<table><thead><tr><th>No</th><th>Nama</th><th>NIK</th><th class="right">Bruto</th><th class="right">PPh21</th><th class="right">BPJS</th><th class="right">Net Pay</th></tr></thead><tbody>');
    filtered.forEach((d: any, idx: number) => {
      w.document.write(`<tr><td>${idx + 1}</td><td>${d.employee_name || d.name || '-'}</td><td>${d.nik || d.employee_id || '-'}</td><td class="right">${fmt(d.gross_salary || d.total_gross)}</td><td class="right bold">${fmt(d.pph21)}</td><td class="right">${fmt(d.total_bpjs || d.bpjs_employee)}</td><td class="right">${fmt(d.net_salary || d.net_pay)}</td></tr>`);
    });
    w.document.write('</tbody></table></body></html>');
    w.document.close();
    w.print();
  };

  return (
    <div className="erp-page" style={{ display: 'flex', flexDirection: 'column', height: '100%', overflow: 'hidden' }}>
      <div className="erp-topbar" style={{ flexShrink: 0 }}>
        <div>
          <div className="erp-topbar-title"><FileText size={18} style={{ marginRight: 8, verticalAlign: 'middle' }} />SPT Masa PPh 21</div>
          <div className="erp-topbar-sub">Generate SPT Masa PPh 21 untuk e-Filing</div>
        </div>
        <div style={{ display: 'flex', gap: 10, alignItems: 'center' }}>
          <select className="erp-select" value={selectedMonth} onChange={e => setSelectedMonth(e.target.value)} style={{ width: 130 }}>
            {months.map(m => <option key={m.value} value={m.value}>{m.label}</option>)}
          </select>
          <select className="erp-select" value={selectedYear} onChange={e => setSelectedYear(e.target.value)} style={{ width: 100 }}>
            {years.map(y => <option key={y} value={y}>{y}</option>)}
          </select>
          <div style={{ position: 'relative' }}>
            <Search size={14} style={{ position: 'absolute', left: 10, top: '50%', transform: 'translateY(-50%)', color: '#94a3b8' }} />
            <input className="erp-input" value={search} onChange={e => setSearch(e.target.value)} placeholder="Cari..." style={{ paddingLeft: 32, width: 180 }} />
          </div>
          <button className="erp-btn" onClick={handleExportCSV}><Download size={14} /> CSV</button>
          <button className="erp-btn" onClick={handlePrint}><FileText size={14} /> Print</button>
        </div>
      </div>

      <div className="erp-scroll" style={{ flex: 1, overflowY: 'auto', padding: '0 24px' }}>
        <div className="erp-card" style={{ padding: 16, marginBottom: 16 }}>
          <div style={{ fontWeight: 700, fontSize: 14, marginBottom: 12 }}>RINGKASAN SPT MASA</div>
          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(4, 1fr)', gap: 16 }}>
            <div><div style={{ fontSize: 11, color: '#94a3b8', marginBottom: 4 }}>KARYAWAN</div><div style={{ fontSize: 18, fontWeight: 700 }}>{summary.employee_count}</div></div>
            <div><div style={{ fontSize: 11, color: '#94a3b8', marginBottom: 4 }}>TOTAL BRUTO</div><div style={{ fontSize: 18, fontWeight: 700, fontFamily: 'monospace' }}>Rp {fmt(summary.total_bruto)}</div></div>
            <div><div style={{ fontSize: 11, color: '#94a3b8', marginBottom: 4 }}>TOTAL PPh 21</div><div style={{ fontSize: 18, fontWeight: 700, fontFamily: 'monospace', color: '#dc2626' }}>Rp {fmt(summary.total_pph21)}</div></div>
            <div><div style={{ fontSize: 11, color: '#94a3b8', marginBottom: 4 }}>TOTAL BPJS (Karyawan)</div><div style={{ fontSize: 18, fontWeight: 700, fontFamily: 'monospace' }}>Rp {fmt(summary.total_bpjs_employee)}</div></div>
          </div>
        </div>

        <div className="erp-card" style={{ borderBottom: 'none', borderBottomLeftRadius: 0, borderBottomRightRadius: 0 }}>
          {loading ? (
              <LoadingOverlay loading text="Memuat data..." />
            ) : filtered.length === 0 ? (
            <div className="erp-empty"><FileText size={32} style={{ marginBottom: 8 }} /><p style={{ fontWeight: 600, margin: '0 0 4px' }}>Tidak Ada Data</p><p style={{ fontSize: 12, margin: 0 }}>Tidak ada payroll yang di-approve untuk periode ini.</p></div>
          ) : (
            <table className="erp-table erp-table-compact">
              <thead>
                <tr>
                  <th style={{ width: 50 }}>No</th>
                  <th>Nama</th>
                  <th>NIK</th>
                  <th style={{ textAlign: 'right' }}>Bruto</th>
                  <th style={{ textAlign: 'right' }}>PPh21</th>
                  <th style={{ textAlign: 'right' }}>BPJS (Kry)</th>
                  <th style={{ textAlign: 'right' }}>Net Pay</th>
                </tr>
              </thead>
              <tbody>
                {filtered.map((d: any, idx: number) => (
                  <tr key={d.id || idx}>
                    <td>{idx + 1}</td>
                    <td style={{ fontWeight: 600 }}>{d.employee_name || d.name}</td>
                    <td style={{ fontFamily: 'monospace', fontSize: 12 }}>{d.nik || d.employee_id || '-'}</td>
                    <td style={{ textAlign: 'right', fontFamily: 'monospace' }}>{fmt(d.gross_salary || d.total_gross)}</td>
                    <td style={{ textAlign: 'right', fontFamily: 'monospace', fontWeight: 700 }}>{fmt(d.pph21)}</td>
                    <td style={{ textAlign: 'right', fontFamily: 'monospace' }}>{fmt(d.total_bpjs || d.bpjs_employee)}</td>
                    <td style={{ textAlign: 'right', fontFamily: 'monospace' }}>{fmt(d.net_salary || d.net_pay)}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          )}
        </div>
      </div>

      <div className="erp-card-footer" style={{ borderTop: '1px solid var(--border)', background: 'var(--surface)', padding: '12px 24px', flexShrink: 0, display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
        <span style={{ fontSize: 12, color: '#94a3b8' }}>{filtered.length} karyawan</span>
        <span style={{ fontSize: 13, fontWeight: 700 }}>Total PPh 21: Rp {fmt(summary.total_pph21)}</span>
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

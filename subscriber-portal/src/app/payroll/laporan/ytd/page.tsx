'use client';
import { useState, useEffect, useCallback } from 'react';
import { apiRequest } from '@/lib/api';
import { Search, Loader2, List, Printer, TrendingUp } from 'lucide-react';
import { usePerm } from '@/components/PermissionGate';

const fmt = (n: number) => new Intl.NumberFormat('id-ID').format(n || 0);

export default function YTDPage() {
  const { canPrint } = usePerm('/payroll/laporan/ytd');
  const [runs, setRuns] = useState<any[]>([]);
  const [ytdData, setYtdData] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [year, setYear] = useState(String(new Date().getFullYear()));
  const [search, setSearch] = useState('');
  const [filterFrom, setFilterFrom] = useState('');
  const [filterTo, setFilterTo] = useState('');
  const [toast, setToast] = useState<{ message: string; type: 'success' | 'error' } | null>(null);

  const fetchData = useCallback(async () => {
    setLoading(true);
    try {
      const runsData = await apiRequest('/payroll/run').catch(() => []);
      const runsList = Array.isArray(runsData) ? runsData : runsData?.items || [];
      setRuns(runsList);

      const employeeMap: Record<string, { name: string; bruto: number; pph21: number; bpjs: number; net: number; months: number }> = {};

      for (const run of runsList) {
        if (String(run.period_year) !== year || !['approved', 'disbursed'].includes(run.status)) continue;
        const month = String(run.period_month).padStart(2, '0');
        if ((filterFrom && month < filterFrom) || (filterTo && month > filterTo)) continue;
        try {
          const details = await apiRequest(`/payroll/run/${run.id}/details`).catch(() => []);
          const detailList = Array.isArray(details) ? details : details?.items || [];
          for (const d of detailList) {
            const key = d.employee_id || d.employee_name || d.name;
            if (!key) continue;
            if (!employeeMap[key]) {
              employeeMap[key] = { name: d.employee_name || d.name || '-', bruto: 0, pph21: 0, bpjs: 0, net: 0, months: 0 };
            }
            employeeMap[key].bruto += Number(d.gross_salary || d.total_gross || 0);
            employeeMap[key].pph21 += Number(d.pph21 || 0);
            employeeMap[key].bpjs += Number(d.total_bpjs || d.bpjs_employee || 0);
            employeeMap[key].net += Number(d.net_salary || d.net_pay || 0);
            employeeMap[key].months += 1;
          }
        } catch { /* skip */ }
      }

      setYtdData(Object.values(employeeMap));
    } catch (err: any) {
      setToast({ message: err.message || 'Gagal memuat data', type: 'error' });
    } finally {
      setLoading(false);
    }
  }, [year, filterFrom, filterTo]);

  useEffect(() => { fetchData(); }, [fetchData]);
  useEffect(() => { if (toast) { const t = setTimeout(() => setToast(null), 3000); return () => clearTimeout(t); } }, [toast]);

  const periodes = Array.from({ length: 12 }, (_, index) => String(index + 1).padStart(2, '0'));
  const filteredRuns = runs.filter(run => {
    const month = String(run.period_month).padStart(2, '0');
    return String(run.period_year) === year && ['approved', 'disbursed'].includes(run.status) &&
      (!filterFrom || month >= filterFrom) && (!filterTo || month <= filterTo);
  });

  const filtered = ytdData.filter((item: any) => {
    if (!search) return true;
    return item.name.toLowerCase().includes(search.toLowerCase());
  });

  const totalBruto = filtered.reduce((s: number, i: any) => s + i.bruto, 0);
  const totalPph = filtered.reduce((s: number, i: any) => s + i.pph21, 0);
  const totalBpjs = filtered.reduce((s: number, i: any) => s + i.bpjs, 0);
  const totalNet = filtered.reduce((s: number, i: any) => s + i.net, 0);

  const handlePrint = () => {
    const w = window.open('', '_blank');
    if (!w) return;
    w.document.write(`<html><head><title>YTD Report</title><style>body{font-family:Arial,sans-serif;padding:24px}table{width:100%;border-collapse:collapse;margin-top:16px}th,td{border:1px solid #ddd;padding:6px 10px;font-size:12px}th{background:#f5f5f5}.right{text-align:right}.bold{font-weight:700}</style></head><body>`);
    w.document.write(`<h2 style="margin:0">Year-to-Date Report</h2><p>Dicetak: ${new Date().toLocaleDateString('id-ID')}</p>`);
    w.document.write('<table><thead><tr><th>Nama</th><th class="right">Bruto YTD</th><th class="right">PPh21 YTD</th><th class="right">BPJS YTD</th><th class="right">Net YTD</th><th class="right">Bulan</th></tr></thead><tbody>');
    filtered.forEach((r: any) => {
      w.document.write(`<tr><td>${r.name}</td><td class="right">${fmt(r.bruto)}</td><td class="right">${fmt(r.pph21)}</td><td class="right">${fmt(r.bpjs)}</td><td class="right bold">${fmt(r.net)}</td><td class="right">${r.months}</td></tr>`);
    });
    w.document.write(`<tr style="background:#f0fdf4;font-weight:700"><td>TOTAL</td><td class="right">${fmt(totalBruto)}</td><td class="right">${fmt(totalPph)}</td><td class="right">${fmt(totalBpjs)}</td><td class="right">${fmt(totalNet)}</td><td></td></tr>`);
    w.document.write('</tbody></table></body></html>');
    w.document.close();
    w.print();
  };

  return (
    <div className="erp-page" style={{ display: 'flex', flexDirection: 'column', height: '100%', overflow: 'hidden' }}>
      <div className="erp-topbar" style={{ flexShrink: 0 }}>
        <div>
          <div className="erp-topbar-title">Year-to-Date Report</div>
          <div className="erp-topbar-sub">Akumulasi penghasilan & potongan karyawan per tahun</div>
        </div>
        <div style={{ display: 'flex', gap: 10, alignItems: 'center' }}>
          <input className="erp-input" type="number" min={2000} max={2100} aria-label="Tahun payroll" value={year} onChange={e => setYear(e.target.value)} style={{ width: 110 }} />
          <div style={{ position: 'relative' }}>
            <Search size={14} style={{ position: 'absolute', left: 10, top: '50%', transform: 'translateY(-50%)', color: '#94a3b8' }} />
            <input className="erp-input" value={search} onChange={e => setSearch(e.target.value)} placeholder="Cari karyawan..." style={{ paddingLeft: 32, width: 180 }} />
          </div>
          <select className="erp-select" value={filterFrom} onChange={e => setFilterFrom(e.target.value)} style={{ width: 140 }}>
            <option value="">Dari Periode</option>
            {periodes.map(p => <option key={p} value={p}>{p}</option>)}
          </select>
          <select className="erp-select" value={filterTo} onChange={e => setFilterTo(e.target.value)} style={{ width: 140 }}>
            <option value="">Sampai Periode</option>
            {periodes.map(p => <option key={p} value={p}>{p}</option>)}
          </select>
          {canPrint && <button className="erp-btn" onClick={handlePrint}><Printer size={14} /> Print</button>}
        </div>
      </div>

      <div className="erp-scroll" style={{ flex: 1, overflowY: 'auto', padding: '0 24px' }}>
        <div className="erp-card" style={{ borderBottom: 'none', borderBottomLeftRadius: 0, borderBottomRightRadius: 0 }}>
          {loading ? (
            <div className="erp-empty"><Loader2 size={24} className="erp-spin" /><p style={{ margin: '8px 0 0', fontSize: 13 }}>Menghitung YTD...</p></div>
          ) : filtered.length === 0 ? (
            <div className="erp-empty"><TrendingUp size={32} style={{ marginBottom: 8 }} /><p style={{ fontWeight: 600, margin: '0 0 4px' }}>Belum Ada Data</p><p style={{ fontSize: 12, margin: 0 }}>Data YTD belum tersedia.</p></div>
          ) : (
            <table className="erp-table erp-table-compact">
              <thead>
                <tr>
                  <th>Nama</th>
                  <th style={{ textAlign: 'right' }}>Bruto YTD</th>
                  <th style={{ textAlign: 'right' }}>PPh21 YTD</th>
                  <th style={{ textAlign: 'right' }}>BPJS YTD</th>
                  <th style={{ textAlign: 'right' }}>Net YTD</th>
                  <th style={{ textAlign: 'center' }}>Bulan Dilaporkan</th>
                </tr>
              </thead>
              <tbody>
                {filtered.map((item: any, idx: number) => (
                  <tr key={idx}>
                    <td style={{ fontWeight: 600, fontSize: 12 }}>{item.name}</td>
                    <td style={{ textAlign: 'right', fontFamily: 'monospace', fontSize: 12 }}>Rp {fmt(item.bruto)}</td>
                    <td style={{ textAlign: 'right', fontFamily: 'monospace', fontSize: 12 }}>Rp {fmt(item.pph21)}</td>
                    <td style={{ textAlign: 'right', fontFamily: 'monospace', fontSize: 12 }}>Rp {fmt(item.bpjs)}</td>
                    <td style={{ textAlign: 'right', fontFamily: 'monospace', fontSize: 12, fontWeight: 700 }}>Rp {fmt(item.net)}</td>
                    <td style={{ textAlign: 'center', fontFamily: 'monospace', fontSize: 12 }}>{item.months} bulan</td>
                  </tr>
                ))}
              </tbody>
              <tfoot>
                <tr style={{ fontWeight: 700, background: '#f0fdf4' }}>
                  <td>TOTAL</td>
                  <td style={{ textAlign: 'right', fontFamily: 'monospace' }}>Rp {fmt(totalBruto)}</td>
                  <td style={{ textAlign: 'right', fontFamily: 'monospace' }}>Rp {fmt(totalPph)}</td>
                  <td style={{ textAlign: 'right', fontFamily: 'monospace' }}>Rp {fmt(totalBpjs)}</td>
                  <td style={{ textAlign: 'right', fontFamily: 'monospace' }}>Rp {fmt(totalNet)}</td>
                  <td></td>
                </tr>
              </tfoot>
            </table>
          )}
        </div>
      </div>

      <div className="erp-card-footer" style={{ borderTop: '1px solid var(--border)', background: 'var(--surface)', padding: '12px 24px', flexShrink: 0, display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
        <span style={{ fontSize: 12, color: '#94a3b8' }}>{filtered.length} karyawan</span>
        <span style={{ fontSize: 12, fontWeight: 700 }}>Total Net YTD: Rp {fmt(totalNet)}</span>
      </div>

      {toast && (
        <div style={{ position: 'fixed', bottom: 24, right: 24, zIndex: 99999, display: 'flex', alignItems: 'center', gap: 10, padding: '12px 20px', background: toast.type === 'success' ? '#f0fdf4' : '#fef2f2', border: `1px solid ${toast.type === 'success' ? '#bbf7d0' : '#fecaca'}`, borderRadius: 10, boxShadow: '0 4px 12px rgba(0,0,0,0.1)', fontSize: 13, fontWeight: 600, color: toast.type === 'success' ? '#166534' : '#991b1b' }}>
          {toast.type === 'success' ? '✓' : '✕'} {toast.message}
        </div>
      )}
    </div>
  );
}

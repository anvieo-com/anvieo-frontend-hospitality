'use client';
import LoadingOverlay from "@/components/LoadingOverlay";
import { useState, useEffect, useCallback } from 'react';
import { apiRequest } from '@/lib/api';
import { Search, Loader2, List, Printer, TrendingUp, TrendingDown, Minus } from 'lucide-react';
import { usePerm } from '@/components/PermissionGate';

const fmt = (n: number) => new Intl.NumberFormat('id-ID').format(n || 0);

export default function RekapPeriodePage() {
  const { canPrint } = usePerm('/payroll/laporan/rekap-periode');
  const [items, setItems] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState('');
  const [filterYear, setFilterYear] = useState('');
  const [toast, setToast] = useState<{ message: string; type: 'success' | 'error' } | null>(null);

  const fetchData = useCallback(async () => {
    setLoading(true);
    try {
      const data = await apiRequest('/payroll/run').catch(() => []);
      setItems(Array.isArray(data) ? data : data?.items || []);
    } catch (err: any) {
      setToast({ message: err.message || 'Gagal memuat data', type: 'error' });
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => { fetchData(); }, [fetchData]);
  useEffect(() => { if (toast) { const t = setTimeout(() => setToast(null), 3000); return () => clearTimeout(t); } }, [toast]);

  const years = [...new Set(items.map((i: any) => {
    const p = i.periode || i.period_name || '';
    const match = p.match(/\d{4}/);
    return match ? match[0] : '';
  }).filter(Boolean))].sort().reverse();

  const filtered = items.filter((item: any) => {
    if (filterYear) {
      const p = item.periode || item.period_name || '';
      if (!p.includes(filterYear)) return false;
    }
    if (search) {
      const s = search.toLowerCase();
      return (item.periode || '').toLowerCase().includes(s) || (item.period_name || '').toLowerCase().includes(s);
    }
    return true;
  }).sort((a: any, b: any) => (b.periode || '').localeCompare(a.periode || ''));

  const totalBruto = filtered.reduce((s: number, i: any) => s + Number(i.total_bruto || i.total_gross || 0), 0);
  const totalPph = filtered.reduce((s: number, i: any) => s + Number(i.total_pph21 || i.pph21 || 0), 0);
  const totalBpjs = filtered.reduce((s: number, i: any) => s + Number(i.total_bpjs || 0), 0);
  const totalNet = filtered.reduce((s: number, i: any) => s + Number(i.total_net || 0), 0);
  const totalEmployer = filtered.reduce((s: number, i: any) => s + Number(i.total_employer_cost || i.employer_cost || 0), 0);

  const getTrend = (idx: number) => {
    if (idx >= filtered.length - 1) return null;
    const curr = Number(filtered[idx].total_net || 0);
    const prev = Number(filtered[idx + 1].total_net || 0);
    if (prev === 0) return null;
    const pct = ((curr - prev) / prev) * 100;
    return pct;
  };

  const handlePrint = () => {
    const w = window.open('', '_blank');
    if (!w) return;
    w.document.write(`<html><head><title>Rekap Payroll Periode</title><style>body{font-family:Arial,sans-serif;padding:24px}table{width:100%;border-collapse:collapse;margin-top:16px}th,td{border:1px solid #ddd;padding:6px 10px;font-size:12px}th{background:#f5f5f5}.right{text-align:right}.bold{font-weight:700}.total{background:#f0fdf4}</style></head><body>`);
    w.document.write(`<h2 style="margin:0">Rekap Payroll Periode</h2><p>Dicetak: ${new Date().toLocaleDateString('id-ID')}</p>`);
    w.document.write('<table><thead><tr><th>Periode</th><th class="right">Karyawan</th><th class="right">Bruto</th><th class="right">PPh21</th><th class="right">BPJS</th><th class="right">Net</th><th class="right">Beban Perush</th></tr></thead><tbody>');
    filtered.forEach((r: any) => {
      w.document.write(`<tr><td>${r.periode || r.period_name || '-'}</td><td class="right">${r.employee_count || 0}</td><td class="right">${fmt(r.total_bruto || r.total_gross || 0)}</td><td class="right">${fmt(r.total_pph21 || r.pph21 || 0)}</td><td class="right">${fmt(r.total_bpjs || 0)}</td><td class="right bold">${fmt(r.total_net || 0)}</td><td class="right">${fmt(r.total_employer_cost || r.employer_cost || 0)}</td></tr>`);
    });
    w.document.write(`<tr class="total bold"><td>TOTAL</td><td class="right">${filtered.reduce((s: number, i: any) => s + Number(i.employee_count || 0), 0)}</td><td class="right">${fmt(totalBruto)}</td><td class="right">${fmt(totalPph)}</td><td class="right">${fmt(totalBpjs)}</td><td class="right">${fmt(totalNet)}</td><td class="right">${fmt(totalEmployer)}</td></tr>`);
    w.document.write('</tbody></table></body></html>');
    w.document.close();
    w.print();
  };

  return (
    <div className="erp-page" style={{ display: 'flex', flexDirection: 'column', height: '100%', overflow: 'hidden' }}>
      <div className="erp-topbar" style={{ flexShrink: 0 }}>
        <div>
          <div className="erp-topbar-title">Rekap Periode</div>
          <div className="erp-topbar-sub">Ringkasan payroll per periode: bruto, potongan, net, beban perusahaan</div>
        </div>
        <div style={{ display: 'flex', gap: 10, alignItems: 'center' }}>
          <div style={{ position: 'relative' }}>
            <Search size={14} style={{ position: 'absolute', left: 10, top: '50%', transform: 'translateY(-50%)', color: '#94a3b8' }} />
            <input className="erp-input" value={search} onChange={e => setSearch(e.target.value)} placeholder="Cari periode..." style={{ paddingLeft: 32, width: 180 }} />
          </div>
          <select className="erp-select" value={filterYear} onChange={e => setFilterYear(e.target.value)} style={{ width: 120 }}>
            <option value="">Semua Tahun</option>
            {years.map(y => <option key={y} value={y}>{y}</option>)}
          </select>
          {canPrint && <button className="erp-btn" onClick={handlePrint}><Printer size={14} /> Print</button>}
        </div>
      </div>

      <div className="erp-scroll" style={{ flex: 1, overflowY: 'auto', padding: '0 24px' }}>
        <div className="erp-card" style={{ borderBottom: 'none', borderBottomLeftRadius: 0, borderBottomRightRadius: 0 }}>
          {loading ? (
              <LoadingOverlay loading text="Memuat data..." />
            ) : filtered.length === 0 ? (
            <div className="erp-empty"><List size={32} style={{ marginBottom: 8 }} /><p style={{ fontWeight: 600, margin: '0 0 4px' }}>Belum Ada Data</p><p style={{ fontSize: 12, margin: 0 }}>Jalankan payroll terlebih dahulu.</p></div>
          ) : (
            <table className="erp-table erp-table-compact">
              <thead>
                <tr>
                  <th>Periode</th>
                  <th style={{ textAlign: 'center' }}>Karyawan</th>
                  <th style={{ textAlign: 'right' }}>Bruto</th>
                  <th style={{ textAlign: 'right' }}>PPh21</th>
                  <th style={{ textAlign: 'right' }}>BPJS</th>
                  <th style={{ textAlign: 'right' }}>Net</th>
                  <th style={{ textAlign: 'right' }}>Beban Perush</th>
                  <th style={{ textAlign: 'center', width: 80 }}>Trend</th>
                </tr>
              </thead>
              <tbody>
                {filtered.map((item: any, idx: number) => {
                  const trend = getTrend(idx);
                  return (
                    <tr key={item.id}>
                      <td style={{ fontWeight: 600, fontSize: 12 }}>{item.periode || item.period_name || '-'}</td>
                      <td style={{ textAlign: 'center', fontFamily: 'monospace', fontSize: 12 }}>{item.employee_count || 0}</td>
                      <td style={{ textAlign: 'right', fontFamily: 'monospace', fontSize: 12 }}>Rp {fmt(item.total_bruto || item.total_gross || 0)}</td>
                      <td style={{ textAlign: 'right', fontFamily: 'monospace', fontSize: 12 }}>Rp {fmt(item.total_pph21 || item.pph21 || 0)}</td>
                      <td style={{ textAlign: 'right', fontFamily: 'monospace', fontSize: 12 }}>Rp {fmt(item.total_bpjs || 0)}</td>
                      <td style={{ textAlign: 'right', fontFamily: 'monospace', fontSize: 12, fontWeight: 700 }}>Rp {fmt(item.total_net || 0)}</td>
                      <td style={{ textAlign: 'right', fontFamily: 'monospace', fontSize: 12 }}>Rp {fmt(item.total_employer_cost || item.employer_cost || 0)}</td>
                      <td style={{ textAlign: 'center' }}>
                        {trend !== null ? (
                          <span style={{ display: 'inline-flex', alignItems: 'center', gap: 2, fontSize: 11, fontWeight: 600, color: trend > 0 ? '#16a34a' : trend < 0 ? '#dc2626' : '#94a3b8' }}>
                            {trend > 0 ? <TrendingUp size={12} /> : trend < 0 ? <TrendingDown size={12} /> : <Minus size={12} />}
                            {Math.abs(trend).toFixed(1)}%
                          </span>
                        ) : <span style={{ fontSize: 11, color: '#94a3b8' }}>-</span>}
                      </td>
                    </tr>
                  );
                })}
              </tbody>
              <tfoot>
                <tr style={{ fontWeight: 700, background: '#f0fdf4' }}>
                  <td>TOTAL</td>
                  <td style={{ textAlign: 'center', fontFamily: 'monospace' }}>{filtered.reduce((s: number, i: any) => s + Number(i.employee_count || 0), 0)}</td>
                  <td style={{ textAlign: 'right', fontFamily: 'monospace' }}>Rp {fmt(totalBruto)}</td>
                  <td style={{ textAlign: 'right', fontFamily: 'monospace' }}>Rp {fmt(totalPph)}</td>
                  <td style={{ textAlign: 'right', fontFamily: 'monospace' }}>Rp {fmt(totalBpjs)}</td>
                  <td style={{ textAlign: 'right', fontFamily: 'monospace' }}>Rp {fmt(totalNet)}</td>
                  <td style={{ textAlign: 'right', fontFamily: 'monospace' }}>Rp {fmt(totalEmployer)}</td>
                  <td></td>
                </tr>
              </tfoot>
            </table>
          )}
        </div>
      </div>

      <div className="erp-card-footer" style={{ borderTop: '1px solid var(--border)', background: 'var(--surface)', padding: '12px 24px', flexShrink: 0, display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
        <span style={{ fontSize: 12, color: '#94a3b8' }}>{filtered.length} periode</span>
        <span style={{ fontSize: 12, fontWeight: 700 }}>Total Net: Rp {fmt(totalNet)}</span>
      </div>

      {toast && (
        <div style={{ position: 'fixed', bottom: 24, right: 24, zIndex: 99999, display: 'flex', alignItems: 'center', gap: 10, padding: '12px 20px', background: toast.type === 'success' ? '#f0fdf4' : '#fef2f2', border: `1px solid ${toast.type === 'success' ? '#bbf7d0' : '#fecaca'}`, borderRadius: 10, boxShadow: '0 4px 12px rgba(0,0,0,0.1)', fontSize: 13, fontWeight: 600, color: toast.type === 'success' ? '#166534' : '#991b1b' }}>
          {toast.type === 'success' ? '✓' : '✕'} {toast.message}
        </div>
      )}
    </div>
  );
}

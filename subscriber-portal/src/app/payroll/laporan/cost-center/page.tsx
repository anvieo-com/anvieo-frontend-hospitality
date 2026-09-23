'use client';
import LoadingOverlay from "@/components/LoadingOverlay";
import { useState, useEffect, useCallback } from 'react';
import { apiRequest } from '@/lib/api';
import { Search, Loader2, List, Printer, Building2 } from 'lucide-react';
import { usePerm } from '@/components/PermissionGate';

const fmt = (n: number) => new Intl.NumberFormat('id-ID').format(n || 0);

export default function CostCenterPage() {
  const { canPrint } = usePerm('/payroll/laporan/cost-center');
  const [items, setItems] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState('');
  const [toast, setToast] = useState<{ message: string; type: 'success' | 'error' } | null>(null);

  const fetchData = useCallback(async () => {
    setLoading(true);
    try {
      const data = await apiRequest('/payroll/reports/salary-cost').catch(() => []);
      setItems(Array.isArray(data) ? data : data?.items || []);
    } catch (err: any) {
      setToast({ message: err.message || 'Gagal memuat data', type: 'error' });
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => { fetchData(); }, [fetchData]);
  useEffect(() => { if (toast) { const t = setTimeout(() => setToast(null), 3000); return () => clearTimeout(t); } }, [toast]);

  const filtered = items.filter((item: any) => {
    if (!search) return true;
    const s = search.toLowerCase();
    return (item.department || item.cost_center || '').toLowerCase().includes(s);
  });

  const totalCost = filtered.reduce((s: number, i: any) => s + Number(i.total_cost || 0), 0);
  const totalBruto = filtered.reduce((s: number, i: any) => s + Number(i.total_gross || i.bruto || 0), 0);
  const totalBpjs = filtered.reduce((s: number, i: any) => s + Number(i.total_bpjs || i.bpjs || 0), 0);
  const totalEmployees = filtered.reduce((s: number, i: any) => s + Number(i.employee_count || 0), 0);
  const maxCost = Math.max(...filtered.map((i: any) => Number(i.total_cost || 0)), 1);

  const handlePrint = () => {
    const w = window.open('', '_blank');
    if (!w) return;
    w.document.write(`<html><head><title>Cost Center Report</title><style>body{font-family:Arial,sans-serif;padding:24px}table{width:100%;border-collapse:collapse;margin-top:16px}th,td{border:1px solid #ddd;padding:6px 10px;font-size:12px}th{background:#f5f5f5}.right{text-align:right}.bold{font-weight:700}</style></head><body>`);
    w.document.write(`<h2 style="margin:0">Payroll Cost per Cost Center</h2><p>Dicetak: ${new Date().toLocaleDateString('id-ID')}</p>`);
    w.document.write('<table><thead><tr><th>Department</th><th class="right">Karyawan</th><th class="right">Bruto</th><th class="right">BPJS</th><th class="right">Total Cost</th><th class="right">% of Total</th></tr></thead><tbody>');
    filtered.forEach((r: any) => {
      const cost = Number(r.total_cost || 0);
      const pct = totalCost > 0 ? ((cost / totalCost) * 100).toFixed(1) : '0.0';
      w.document.write(`<tr><td>${r.department || r.cost_center || '-'}</td><td class="right">${r.employee_count || 0}</td><td class="right">${fmt(r.total_gross || r.bruto || 0)}</td><td class="right">${fmt(r.total_bpjs || r.bpjs || 0)}</td><td class="right bold">${fmt(cost)}</td><td class="right">${pct}%</td></tr>`);
    });
    w.document.write(`<tr style="background:#f0fdf4;font-weight:700"><td>TOTAL</td><td class="right">${totalEmployees}</td><td class="right">${fmt(totalBruto)}</td><td class="right">${fmt(totalBpjs)}</td><td class="right">${fmt(totalCost)}</td><td class="right">100%</td></tr>`);
    w.document.write('</tbody></table></body></html>');
    w.document.close();
    w.print();
  };

  return (
    <div className="erp-page" style={{ display: 'flex', flexDirection: 'column', height: '100%', overflow: 'hidden' }}>
      <div className="erp-topbar" style={{ flexShrink: 0 }}>
        <div>
          <div className="erp-topbar-title">Cost Center Report</div>
          <div className="erp-topbar-sub">Biaya payroll per departemen / cost center</div>
        </div>
        <div style={{ display: 'flex', gap: 10, alignItems: 'center' }}>
          <div style={{ position: 'relative' }}>
            <Search size={14} style={{ position: 'absolute', left: 10, top: '50%', transform: 'translateY(-50%)', color: '#94a3b8' }} />
            <input className="erp-input" value={search} onChange={e => setSearch(e.target.value)} placeholder="Cari department..." style={{ paddingLeft: 32, width: 200 }} />
          </div>
          {canPrint && <button className="erp-btn" onClick={handlePrint}><Printer size={14} /> Print</button>}
        </div>
      </div>

      <div className="erp-scroll" style={{ flex: 1, overflowY: 'auto', padding: '20px 24px' }}>
        {loading ? (
              <LoadingOverlay loading text="Memuat data..." />
            ) : filtered.length === 0 ? (
          <div className="erp-empty"><Building2 size={32} style={{ marginBottom: 8 }} /><p style={{ fontWeight: 600, margin: '0 0 4px' }}>Belum Ada Data</p><p style={{ fontSize: 12, margin: 0 }}>Data cost center belum tersedia.</p></div>
        ) : (
          <>
            {/* Bar Chart */}
            <div className="erp-card" style={{ padding: 20, marginBottom: 16 }}>
              <div style={{ fontWeight: 700, fontSize: 14, marginBottom: 16 }}>Distribusi Biaya per Department</div>
              <div style={{ display: 'flex', alignItems: 'flex-end', gap: 8, height: 200 }}>
                {filtered.map((item: any, idx: number) => {
                  const cost = Number(item.total_cost || 0);
                  const height = Math.max(4, (cost / maxCost) * 160);
                  const colors = ['#3b82f6', '#16a34a', '#f59e0b', '#ef4444', '#8b5cf6', '#06b6d4', '#ec4899', '#84cc16'];
                  const color = colors[idx % colors.length];
                  return (
                    <div key={idx} style={{ flex: 1, display: 'flex', flexDirection: 'column', alignItems: 'center', gap: 4, minWidth: 0 }}>
                      <div style={{ fontSize: 9, color: '#64748b', fontFamily: 'monospace', whiteSpace: 'nowrap' }}>Rp {fmt(cost)}</div>
                      <div style={{ width: '100%', maxWidth: 60, height, background: color, borderRadius: '4px 4px 0 0', transition: 'height 0.3s' }} />
                      <div style={{ fontSize: 9, color: '#94a3b8', textAlign: 'center', lineHeight: 1.1, wordBreak: 'break-word', maxWidth: 80 }}>{item.department || item.cost_center || '-'}</div>
                    </div>
                  );
                })}
              </div>
            </div>

            {/* Table */}
            <div className="erp-card">
              <table className="erp-table erp-table-compact">
                <thead>
                  <tr>
                    <th>Department</th>
                    <th style={{ textAlign: 'center' }}>Karyawan</th>
                    <th style={{ textAlign: 'right' }}>Bruto</th>
                    <th style={{ textAlign: 'right' }}>BPJS</th>
                    <th style={{ textAlign: 'right' }}>Total Cost</th>
                    <th style={{ textAlign: 'right', width: 100 }}>% of Total</th>
                  </tr>
                </thead>
                <tbody>
                  {filtered.map((item: any, idx: number) => {
                    const cost = Number(item.total_cost || 0);
                    const pct = totalCost > 0 ? (cost / totalCost) * 100 : 0;
                    return (
                      <tr key={idx}>
                        <td style={{ fontWeight: 600, fontSize: 12 }}>{item.department || item.cost_center || '-'}</td>
                        <td style={{ textAlign: 'center', fontFamily: 'monospace', fontSize: 12 }}>{item.employee_count || 0}</td>
                        <td style={{ textAlign: 'right', fontFamily: 'monospace', fontSize: 12 }}>Rp {fmt(item.total_gross || item.bruto || 0)}</td>
                        <td style={{ textAlign: 'right', fontFamily: 'monospace', fontSize: 12 }}>Rp {fmt(item.total_bpjs || item.bpjs || 0)}</td>
                        <td style={{ textAlign: 'right', fontFamily: 'monospace', fontSize: 12, fontWeight: 700 }}>Rp {fmt(cost)}</td>
                        <td style={{ textAlign: 'right' }}>
                          <div style={{ display: 'flex', alignItems: 'center', gap: 6, justifyContent: 'flex-end' }}>
                            <div style={{ width: 50, height: 6, background: '#f1f5f9', borderRadius: 3, overflow: 'hidden' }}>
                              <div style={{ width: `${pct}%`, height: '100%', background: '#3b82f6', borderRadius: 3 }} />
                            </div>
                            <span style={{ fontSize: 11, fontFamily: 'monospace', fontWeight: 600, minWidth: 40, textAlign: 'right' }}>{pct.toFixed(1)}%</span>
                          </div>
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
                <tfoot>
                  <tr style={{ fontWeight: 700, background: '#f0fdf4' }}>
                    <td>TOTAL</td>
                    <td style={{ textAlign: 'center', fontFamily: 'monospace' }}>{totalEmployees}</td>
                    <td style={{ textAlign: 'right', fontFamily: 'monospace' }}>Rp {fmt(totalBruto)}</td>
                    <td style={{ textAlign: 'right', fontFamily: 'monospace' }}>Rp {fmt(totalBpjs)}</td>
                    <td style={{ textAlign: 'right', fontFamily: 'monospace' }}>Rp {fmt(totalCost)}</td>
                    <td style={{ textAlign: 'right', fontFamily: 'monospace' }}>100%</td>
                  </tr>
                </tfoot>
              </table>
            </div>
          </>
        )}
      </div>

      <div className="erp-card-footer" style={{ borderTop: '1px solid var(--border)', background: 'var(--surface)', padding: '12px 24px', flexShrink: 0, display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
        <span style={{ fontSize: 12, color: '#94a3b8' }}>{filtered.length} department</span>
        <span style={{ fontSize: 12, fontWeight: 700 }}>Total Cost: Rp {fmt(totalCost)}</span>
      </div>

      {toast && (
        <div style={{ position: 'fixed', bottom: 24, right: 24, zIndex: 99999, display: 'flex', alignItems: 'center', gap: 10, padding: '12px 20px', background: toast.type === 'success' ? '#f0fdf4' : '#fef2f2', border: `1px solid ${toast.type === 'success' ? '#bbf7d0' : '#fecaca'}`, borderRadius: 10, boxShadow: '0 4px 12px rgba(0,0,0,0.1)', fontSize: 13, fontWeight: 600, color: toast.type === 'success' ? '#166534' : '#991b1b' }}>
          {toast.type === 'success' ? '✓' : '✕'} {toast.message}
        </div>
      )}
    </div>
  );
}

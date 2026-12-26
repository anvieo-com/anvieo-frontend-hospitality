'use client';
import LoadingOverlay from "@/components/LoadingOverlay";
import { useState, useEffect, useCallback } from 'react';
import { apiRequest } from '@/lib/api';
import { Plus, Edit2, Trash2, Search, Loader2, List, X } from 'lucide-react';
import { usePerm } from '@/components/PermissionGate';

const fmt = (n: number) => new Intl.NumberFormat('id-ID').format(n || 0);

const statusConfig: Record<string, { bg: string; text: string; label: string }> = {
  draft: { bg: '#f1f5f9', text: '#475569', label: 'Draft' },
  calculated: { bg: '#dbeafe', text: '#1d4ed8', label: 'Calculated' },
  approved: { bg: '#dcfce7', text: '#166534', label: 'Approved' },
  disbursed: { bg: '#f3e8ff', text: '#7c3aed', label: 'Dicairkan' },
  rejected: { bg: '#fef2f2', text: '#991b1b', label: 'Ditolak' },
};

export default function DaftarRunPayrollPage() {
  const { canPrint } = usePerm('/payroll/proses/daftar-run');
  const [items, setItems] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState('');
  const [filterPeriode, setFilterPeriode] = useState('');
  const [filterStatus, setFilterStatus] = useState('');
  const [expandedRow, setExpandedRow] = useState<string | null>(null);
  const [detailLoading, setDetailLoading] = useState<string | null>(null);
  const [runDetails, setRunDetails] = useState<Record<string, any[]>>({});
  const [toast, setToast] = useState<{ message: string; type: 'success' | 'error' } | null>(null);

  const endpoint = '/payroll/run';

  const fetchData = useCallback(async () => {
    setLoading(true);
    try {
      const data = await apiRequest(endpoint).catch(() => []);
      setItems(Array.isArray(data) ? data : data?.items || []);
    } catch (err: any) {
      setToast({ message: err.message || 'Gagal memuat data', type: 'error' });
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => { fetchData(); }, [fetchData]);
  useEffect(() => { if (toast) { const t = setTimeout(() => setToast(null), 3000); return () => clearTimeout(t); } }, [toast]);

  const toggleExpand = async (id: string) => {
    if (expandedRow === id) { setExpandedRow(null); return; }
    setExpandedRow(id);
    if (!runDetails[id]) {
      setDetailLoading(id);
      try {
        const det = await apiRequest(`/payroll/run/${id}/details`).catch(() => []);
        setRunDetails(prev => ({ ...prev, [id]: Array.isArray(det) ? det : det?.items || [] }));
      } catch { setRunDetails(prev => ({ ...prev, [id]: [] })); }
      finally { setDetailLoading(null); }
    }
  };

  const handlePrint = (run: any) => {
    const w = window.open('', '_blank');
    if (!w) return;
    const details = runDetails[run.id] || [];
    w.document.write(`<html><head><title>Payroll Summary - ${run.periode}</title><style>body{font-family:Arial,sans-serif;padding:24px}table{width:100%;border-collapse:collapse;margin-top:16px}th,td{border:1px solid #ddd;padding:6px 10px;font-size:12px;text-align:left}th{background:#f5f5f5}.right{text-align:right}.bold{font-weight:700}</style></head><body>`);
    w.document.write(`<h2 style="margin:0">Payroll Summary</h2><p>Periode: ${run.periode || '-'} | Status: ${run.status} | Run Date: ${run.run_date || '-'}</p>`);
    w.document.write(`<p>Karyawan: ${run.employee_count || 0} | Bruto: Rp ${fmt(run.total_bruto)} | Net: Rp ${fmt(run.total_net)}</p>`);
    if (details.length) {
      w.document.write('<table><thead><tr><th>Nama</th><th class="right">Bruto</th><th class="right">PPh21</th><th class="right">BPJS</th><th class="right">Net Pay</th></tr></thead><tbody>');
      details.forEach((d: any) => { w.document.write(`<tr><td>${d.employee_name || d.name || '-'}</td><td class="right">${fmt(d.gross_salary || d.total_gross)}</td><td class="right">${fmt(d.pph21)}</td><td class="right">${fmt(d.total_bpjs || d.bpjs_employee)}</td><td class="right bold">${fmt(d.net_salary || d.net_pay)}</td></tr>`); });
      w.document.write('</tbody></table>');
    }
    w.document.write('</body></html>');
    w.document.close();
    w.print();
  };

  const periodes = [...new Set(items.map((i: any) => i.periode).filter(Boolean))];

  const filtered = items.filter((item: any) => {
    if (filterPeriode && item.periode !== filterPeriode) return false;
    if (filterStatus && item.status !== filterStatus) return false;
    if (search) {
      const s = search.toLowerCase();
      return (item.periode || '').toLowerCase().includes(s) || (item.status || '').toLowerCase().includes(s);
    }
    return true;
  });

  return (
    <div className="erp-page" style={{ display: 'flex', flexDirection: 'column', height: '100%', overflow: 'hidden' }}>
      <div className="erp-topbar" style={{ flexShrink: 0 }}>
        <div>
          <div className="erp-topbar-title">Daftar Run Payroll</div>
          <div className="erp-topbar-sub">Riwayat proses payroll yang sudah dijalankan</div>
        </div>
        <div style={{ display: 'flex', gap: 10, alignItems: 'center' }}>
          <div style={{ position: 'relative' }}>
            <Search size={14} style={{ position: 'absolute', left: 10, top: '50%', transform: 'translateY(-50%)', color: '#94a3b8' }} />
            <input className="erp-input" value={search} onChange={e => setSearch(e.target.value)} placeholder="Cari..." style={{ paddingLeft: 32, width: 180 }} />
          </div>
          <select className="erp-select" value={filterPeriode} onChange={e => setFilterPeriode(e.target.value)} style={{ width: 160 }}>
            <option value="">Semua Periode</option>
            {periodes.map(p => <option key={p} value={p}>{p}</option>)}
          </select>
          <select className="erp-select" value={filterStatus} onChange={e => setFilterStatus(e.target.value)} style={{ width: 140 }}>
            <option value="">Semua Status</option>
            {Object.entries(statusConfig).map(([k, v]) => <option key={k} value={k}>{v.label}</option>)}
          </select>
        </div>
      </div>

      <div className="erp-scroll" style={{ flex: 1, overflowY: 'auto', padding: '0 24px' }}>
        <div className="erp-card" style={{ borderBottom: 'none', borderBottomLeftRadius: 0, borderBottomRightRadius: 0 }}>
          {loading ? (
              <LoadingOverlay loading text="Memuat data..." />
            ) : filtered.length === 0 ? (
            <div className="erp-empty"><List size={32} style={{ marginBottom: 8 }} /><p style={{ fontWeight: 600, margin: '0 0 4px' }}>Belum Ada Run Payroll</p><p style={{ fontSize: 12, margin: 0 }}>Jalankan payroll dari menu Run Payroll.</p></div>
          ) : (
            <table className="erp-table erp-table-compact">
              <thead>
                <tr>
                  <th style={{ width: 40 }}></th>
                  <th>Periode</th>
                  <th>Run Date</th>
                  <th style={{ textAlign: 'center' }}>Employee Count</th>
                  <th style={{ textAlign: 'right' }}>Total Bruto</th>
                  <th style={{ textAlign: 'right' }}>Total Net</th>
                  <th>No. Jurnal</th>
                  <th style={{ textAlign: 'center' }}>Status</th>
                  <th style={{ width: 80, textAlign: 'right' }}>Aksi</th>
                </tr>
              </thead>
              <tbody>
                {filtered.map((item: any) => {
                  const sc = statusConfig[item.status] || statusConfig.draft;
                  const isExpanded = expandedRow === item.id;
                  return (
                    <>
                      <tr key={item.id} onClick={() => toggleExpand(item.id)} style={{ cursor: 'pointer' }}>
                        <td style={{ textAlign: 'center', fontSize: 10, color: '#94a3b8' }}>{isExpanded ? '▼' : '▶'}</td>
                        <td style={{ fontWeight: 600, fontSize: 12 }}>{item.periode || '-'}</td>
                        <td style={{ fontSize: 12 }}>{item.run_date || '-'}</td>
                        <td style={{ textAlign: 'center', fontFamily: 'monospace', fontSize: 12 }}>{item.employee_count || 0}</td>
                        <td style={{ textAlign: 'right', fontFamily: 'monospace', fontSize: 12 }}>Rp {fmt(item.total_bruto)}</td>
                        <td style={{ textAlign: 'right', fontFamily: 'monospace', fontSize: 12, fontWeight: 700 }}>Rp {fmt(item.total_net)}</td>
                        <td style={{ fontFamily: 'monospace', fontSize: 12 }}>{item.journal_number || '-'}</td>
                        <td style={{ textAlign: 'center' }}>
                          <span style={{ display: 'inline-block', padding: '2px 10px', borderRadius: 8, fontSize: 10, fontWeight: 600, background: sc.bg, color: sc.text }}>{sc.label}</span>
                        </td>
                        <td style={{ textAlign: 'right' }}>
                          {canPrint && <button className="erp-btn-icon" onClick={e => { e.stopPropagation(); handlePrint(item); }} title="Print Summary"><List size={13} color="#3b82f6" /></button>}
                        </td>
                      </tr>
                      {isExpanded && (
                        <tr key={`${item.id}-detail`}>
                          <td colSpan={9} style={{ padding: 0, background: '#f8fafc' }}>
                            {detailLoading === item.id ? (
                              <div style={{ padding: 16, textAlign: 'center' }}><Loader2 size={18} className="erp-spin" /></div>
                            ) : (runDetails[item.id] || []).length === 0 ? (
                              <div style={{ padding: 16, textAlign: 'center', fontSize: 12, color: '#94a3b8' }}>Tidak ada detail</div>
                            ) : (
                              <table className="erp-table erp-table-compact" style={{ margin: 0 }}>
                                <thead><tr><th>Nama</th><th style={{ textAlign: 'right' }}>Bruto</th><th style={{ textAlign: 'right' }}>PPh21</th><th style={{ textAlign: 'right' }}>BPJS</th><th style={{ textAlign: 'right' }}>Pinjaman</th><th style={{ textAlign: 'right' }}>Absensi</th><th style={{ textAlign: 'right' }}>Net Pay</th></tr></thead>
                                <tbody>
                                  {(runDetails[item.id] || []).map((d: any) => (
                                    <tr key={d.id}>
                                      <td style={{ fontWeight: 600, fontSize: 12 }}>{d.employee_name || d.name}</td>
                                      <td style={{ textAlign: 'right', fontFamily: 'monospace', fontSize: 12 }}>{fmt(d.gross_salary || d.total_gross)}</td>
                                      <td style={{ textAlign: 'right', fontFamily: 'monospace', fontSize: 12 }}>{fmt(d.pph21)}</td>
                                      <td style={{ textAlign: 'right', fontFamily: 'monospace', fontSize: 12 }}>{fmt(d.total_bpjs || d.bpjs_employee)}</td>
                                      <td style={{ textAlign: 'right', fontFamily: 'monospace', fontSize: 12 }}>{fmt(d.loan_deduction)}</td>
                                      <td style={{ textAlign: 'right', fontFamily: 'monospace', fontSize: 12 }}>{fmt(d.absence_deduction)}</td>
                                      <td style={{ textAlign: 'right', fontFamily: 'monospace', fontSize: 12, fontWeight: 700 }}>{fmt(d.net_salary || d.net_pay)}</td>
                                    </tr>
                                  ))}
                                </tbody>
                              </table>
                            )}
                          </td>
                        </tr>
                      )}
                    </>
                  );
                })}
              </tbody>
            </table>
          )}
        </div>
      </div>

      <div className="erp-card-footer" style={{ borderTop: '1px solid var(--border)', background: 'var(--surface)', padding: '12px 24px', flexShrink: 0, display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
        <span style={{ fontSize: 12, color: '#94a3b8' }}>{filtered.length} run payroll</span>
      </div>

      {toast && (
        <div style={{ position: 'fixed', bottom: 24, right: 24, zIndex: 99999, display: 'flex', alignItems: 'center', gap: 10, padding: '12px 20px', background: toast.type === 'success' ? '#f0fdf4' : '#fef2f2', border: `1px solid ${toast.type === 'success' ? '#bbf7d0' : '#fecaca'}`, borderRadius: 10, boxShadow: '0 4px 12px rgba(0,0,0,0.1)', fontSize: 13, fontWeight: 600, color: toast.type === 'success' ? '#166534' : '#991b1b' }}>
          {toast.type === 'success' ? '✓' : '✕'} {toast.message}
        </div>
      )}
    </div>
  );
}

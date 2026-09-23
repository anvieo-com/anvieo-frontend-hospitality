'use client';
import { useState, useEffect, useCallback } from 'react';
import { apiRequest } from '@/lib/api';
import { Search, Loader2, List, Printer, Settings, Eye, X } from 'lucide-react';
import { usePerm } from '@/components/PermissionGate';

const fmt = (n: number) => new Intl.NumberFormat('id-ID').format(n || 0);

const ALL_COLUMNS = [
  { key: 'employee_name', label: 'Nama Karyawan', align: 'left' as const },
  { key: 'nip', label: 'NIP', align: 'left' as const },
  { key: 'department', label: 'Department', align: 'left' as const },
  { key: 'position', label: 'Jabatan', align: 'left' as const },
  { key: 'basic_salary', label: 'Gaji Pokok', align: 'right' as const },
  { key: 'allowances', label: 'Tunjangan', align: 'right' as const },
  { key: 'overtime', label: 'Lembur', align: 'right' as const },
  { key: 'bonus', label: 'Bonus', align: 'right' as const },
  { key: 'gross_salary', label: 'Bruto', align: 'right' as const },
  { key: 'pph21', label: 'PPh21', align: 'right' as const },
  { key: 'bpjs_kes', label: 'BPJS Kes', align: 'right' as const },
  { key: 'bpjs_jht', label: 'BPJS JHT', align: 'right' as const },
  { key: 'bpjs_jp', label: 'BPJS JP', align: 'right' as const },
  { key: 'loan_deduction', label: 'Pinjaman', align: 'right' as const },
  { key: 'absence_deduction', label: 'Potongan Absensi', align: 'right' as const },
  { key: 'total_deduction', label: 'Total Potongan', align: 'right' as const },
  { key: 'net_salary', label: 'Net Pay', align: 'right' as const },
  { key: 'employer_bpjs', label: 'BPJS Perush', align: 'right' as const },
  { key: 'total_cost', label: 'Total Cost', align: 'right' as const },
];

export default function CustomReportPage() {
  const { canPrint } = usePerm('/payroll/laporan/custom');
  const [runs, setRuns] = useState<any[]>([]);
  const [selectedRun, setSelectedRun] = useState('');
  const [details, setDetails] = useState<any[]>([]);
  const [loading, setLoading] = useState(false);
  const [search, setSearch] = useState('');
  const [selectedCols, setSelectedCols] = useState<Set<string>>(new Set(['employee_name', 'gross_salary', 'pph21', 'net_salary']));
  const [showConfig, setShowConfig] = useState(true);
  const [toast, setToast] = useState<{ message: string; type: 'success' | 'error' } | null>(null);

  useEffect(() => { apiRequest('/payroll/run').then(d => setRuns(Array.isArray(d) ? d : d?.items || [])).catch(() => {}); }, []);
  useEffect(() => { if (toast) { const t = setTimeout(() => setToast(null), 3000); return () => clearTimeout(t); } }, [toast]);

  const fetchDetails = useCallback(async (runId: string) => {
    if (!runId) { setDetails([]); return; }
    setLoading(true);
    try {
      const data = await apiRequest(`/payroll/run/${runId}/details`).catch(() => []);
      setDetails(Array.isArray(data) ? data : data?.items || []);
    } catch (err: any) {
      setToast({ message: err.message || 'Gagal memuat data', type: 'error' });
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => { fetchDetails(selectedRun); }, [selectedRun, fetchDetails]);

  const toggleCol = (key: string) => {
    setSelectedCols(prev => {
      const next = new Set(prev);
      if (next.has(key)) next.delete(key); else next.add(key);
      return next;
    });
  };

  const activeColumns = ALL_COLUMNS.filter(c => selectedCols.has(c.key));

  const filtered = details.filter((item: any) => {
    if (!search) return true;
    const s = search.toLowerCase();
    return (item.employee_name || item.name || '').toLowerCase().includes(s) || (item.nip || '').toLowerCase().includes(s);
  });

  const handlePrint = () => {
    if (filtered.length === 0 || activeColumns.length === 0) { setToast({ message: 'Tidak ada data untuk dicetak', type: 'error' }); return; }
    const w = window.open('', '_blank');
    if (!w) return;
    w.document.write(`<html><head><title>Custom Payroll Report</title><style>body{font-family:Arial,sans-serif;padding:24px}table{width:100%;border-collapse:collapse;margin-top:16px}th,td{border:1px solid #ddd;padding:6px 10px;font-size:12px}th{background:#f5f5f5}.right{text-align:right}.bold{font-weight:700}</style></head><body>`);
    w.document.write(`<h2 style="margin:0">Custom Payroll Report</h2><p>Dicetak: ${new Date().toLocaleDateString('id-ID')}</p>`);
    w.document.write('<table><thead><tr>');
    activeColumns.forEach(c => { w.document.write(`<th class="${c.align === 'right' ? 'right' : ''}">${c.label}</th>`); });
    w.document.write('</tr></thead><tbody>');
    filtered.forEach((item: any) => {
      w.document.write('<tr>');
      activeColumns.forEach(c => {
        const val = item[c.key];
        const formatted = typeof val === 'number' ? fmt(val) : (val || '-');
        w.document.write(`<td class="${c.align === 'right' ? 'right' : ''}">${formatted}</td>`);
      });
      w.document.write('</tr>');
    });
    w.document.write('</tbody></table></body></html>');
    w.document.close();
    w.print();
  };

  return (
    <div className="erp-page" style={{ display: 'flex', flexDirection: 'column', height: '100%', overflow: 'hidden' }}>
      <div className="erp-topbar" style={{ flexShrink: 0 }}>
        <div>
          <div className="erp-topbar-title">Custom Report</div>
          <div className="erp-topbar-sub">Buat laporan payroll dengan kolom yang dipilih</div>
        </div>
        <div style={{ display: 'flex', gap: 10, alignItems: 'center' }}>
          <select className="erp-select" value={selectedRun} onChange={e => setSelectedRun(e.target.value)} style={{ width: 200 }}>
            <option value="">-- Pilih Payroll Run --</option>
            {runs.map((r: any) => <option key={r.id} value={r.id}>{r.periode || r.period_name} ({r.status})</option>)}
          </select>
          <button className="erp-btn" onClick={() => setShowConfig(!showConfig)}><Settings size={14} /> Kolom</button>
          {canPrint && <button className="erp-btn erp-btn-primary" onClick={handlePrint}><Printer size={14} /> Print</button>}
        </div>
      </div>

      <div className="erp-scroll" style={{ flex: 1, overflowY: 'auto', padding: '20px 24px' }}>
        {showConfig && (
          <div className="erp-card" style={{ padding: 16, marginBottom: 16 }}>
            <div style={{ fontWeight: 700, fontSize: 13, marginBottom: 12, display: 'flex', alignItems: 'center', gap: 8 }}>
              <Settings size={14} /> Pilih Kolom
              <button className="erp-btn" style={{ marginLeft: 'auto', fontSize: 11, padding: '2px 8px' }} onClick={() => setSelectedCols(new Set(ALL_COLUMNS.map(c => c.key)))}>Pilih Semua</button>
              <button className="erp-btn" style={{ fontSize: 11, padding: '2px 8px' }} onClick={() => setSelectedCols(new Set())}>Hapus Semua</button>
            </div>
            <div style={{ display: 'flex', flexWrap: 'wrap', gap: 8 }}>
              {ALL_COLUMNS.map(col => (
                <label key={col.key} style={{ display: 'flex', alignItems: 'center', gap: 6, padding: '4px 10px', borderRadius: 6, border: `1px solid ${selectedCols.has(col.key) ? '#93c5fd' : '#e2e8f0'}`, background: selectedCols.has(col.key) ? '#eff6ff' : '#fff', cursor: 'pointer', fontSize: 12, transition: 'all 0.15s' }}>
                  <input type="checkbox" checked={selectedCols.has(col.key)} onChange={() => toggleCol(col.key)} style={{ accentColor: '#2563eb' }} />
                  {col.label}
                </label>
              ))}
            </div>
          </div>
        )}

        <div className="erp-card">
          {!selectedRun ? (
            <div className="erp-empty"><Eye size={32} style={{ marginBottom: 8 }} /><p style={{ fontWeight: 600, margin: '0 0 4px' }}>Pilih Payroll Run</p><p style={{ fontSize: 12, margin: 0 }}>Pilih payroll run untuk preview data.</p></div>
          ) : loading ? (
            <div className="erp-empty"><Loader2 size={24} className="erp-spin" /><p style={{ margin: '8px 0 0', fontSize: 13 }}>Memuat data...</p></div>
          ) : filtered.length === 0 ? (
            <div className="erp-empty"><List size={32} style={{ marginBottom: 8 }} /><p style={{ fontWeight: 600, margin: '0 0 4px' }}>Tidak Ada Data</p><p style={{ fontSize: 12, margin: 0 }}>Data tidak ditemukan.</p></div>
          ) : activeColumns.length === 0 ? (
            <div className="erp-empty"><Settings size={32} style={{ marginBottom: 8 }} /><p style={{ fontWeight: 600, margin: '0 0 4px' }}>Pilih Kolom</p><p style={{ fontSize: 12, margin: 0 }}>Pilih minimal satu kolom untuk ditampilkan.</p></div>
          ) : (
            <>
              <div style={{ marginBottom: 12 }}>
                <div style={{ position: 'relative' }}>
                  <Search size={14} style={{ position: 'absolute', left: 10, top: '50%', transform: 'translateY(-50%)', color: '#94a3b8' }} />
                  <input className="erp-input" value={search} onChange={e => setSearch(e.target.value)} placeholder="Cari karyawan..." style={{ paddingLeft: 32, width: 220 }} />
                </div>
              </div>
              <table className="erp-table erp-table-compact">
                <thead>
                  <tr>
                    {activeColumns.map(col => (
                      <th key={col.key} style={{ textAlign: col.align }}>{col.label}</th>
                    ))}
                  </tr>
                </thead>
                <tbody>
                  {filtered.map((item: any, idx: number) => (
                    <tr key={idx}>
                      {activeColumns.map(col => {
                        const val = item[col.key];
                        const formatted = typeof val === 'number' ? fmt(val) : (val || '-');
                        return (
                          <td key={col.key} style={{ textAlign: col.align, fontFamily: col.align === 'right' ? 'monospace' : undefined, fontSize: 12, fontWeight: col.key === 'net_salary' ? 700 : 400 }}>
                            {col.align === 'right' && typeof val === 'number' ? `Rp ${formatted}` : formatted}
                          </td>
                        );
                      })}
                    </tr>
                  ))}
                </tbody>
              </table>
            </>
          )}
        </div>
      </div>

      <div className="erp-card-footer" style={{ borderTop: '1px solid var(--border)', background: 'var(--surface)', padding: '12px 24px', flexShrink: 0, display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
        <span style={{ fontSize: 12, color: '#94a3b8' }}>{filtered.length} karyawan | {activeColumns.length} kolom</span>
      </div>

      {toast && (
        <div style={{ position: 'fixed', bottom: 24, right: 24, zIndex: 99999, display: 'flex', alignItems: 'center', gap: 10, padding: '12px 20px', background: toast.type === 'success' ? '#f0fdf4' : '#fef2f2', border: `1px solid ${toast.type === 'success' ? '#bbf7d0' : '#fecaca'}`, borderRadius: 10, boxShadow: '0 4px 12px rgba(0,0,0,0.1)', fontSize: 13, fontWeight: 600, color: toast.type === 'success' ? '#166534' : '#991b1b' }}>
          {toast.type === 'success' ? '✓' : '✕'} {toast.message}
        </div>
      )}
    </div>
  );
}

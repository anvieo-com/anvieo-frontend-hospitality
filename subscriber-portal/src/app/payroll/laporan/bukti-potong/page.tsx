'use client';
import LoadingOverlay from "@/components/LoadingOverlay";
import { useState, useEffect, useCallback } from 'react';
import { apiRequest } from '@/lib/api';
import { Search, Loader2, FileCheck, Download, Printer } from 'lucide-react';
import { usePerm } from '@/components/PermissionGate';

const fmt = (n: number) => new Intl.NumberFormat('id-ID').format(n || 0);

export default function BuktiPotongPage() {
  usePerm('/payroll/laporan/bukti-potong');
  const [runs, setRuns] = useState<any[]>([]);
  const [employees, setEmployees] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [generating, setGenerating] = useState(false);
  const [search, setSearch] = useState('');
  const [selectedYear, setSelectedYear] = useState(new Date().getFullYear().toString());
  const [selectedEmployees, setSelectedEmployees] = useState<Set<string>>(new Set());
  const [toast, setToast] = useState<{ message: string; type: 'success' | 'error' } | null>(null);

  const years = Array.from({ length: 5 }, (_, i) => (new Date().getFullYear() - i).toString());

  const fetchData = useCallback(async () => {
    setLoading(true);
    try {
      const runsData = await apiRequest('/payroll/run').catch(() => []);
      const runList = Array.isArray(runsData) ? runsData : runsData?.items || [];
      setRuns(runList);

      const employeeMap: Record<string, any> = {};
      const yearRuns = runList.filter((r: any) => {
        const runYear = r.year || (r.periode || '').split('/')[1] || (r.run_date || '').substring(0, 4);
        return String(runYear) === selectedYear && (r.status === 'approved' || r.status === 'posted');
      });

      for (const run of yearRuns) {
        try {
          const details = await apiRequest(`/payroll/run/${run.id}/details`).catch(() => []);
          const detailList = Array.isArray(details) ? details : details?.items || [];
          for (const d of detailList) {
            const key = d.employee_id || d.employee_name;
            if (!employeeMap[key]) {
              employeeMap[key] = {
                employee_id: d.employee_id,
                employee_name: d.employee_name || d.name,
                nik: d.nik || d.employee_id || '-',
                ptkp: d.ptkp_status || '-',
                bruto: 0,
                pph21: 0,
              };
            }
            employeeMap[key].bruto += Number(d.gross_salary || d.total_gross || 0);
            employeeMap[key].pph21 += Number(d.pph21 || 0);
          }
        } catch { /* skip */ }
      }

      setEmployees(Object.values(employeeMap));
    } catch (err: any) {
      setToast({ message: err.message || 'Gagal memuat data', type: 'error' });
    } finally {
      setLoading(false);
    }
  }, [selectedYear]);

  useEffect(() => { fetchData(); }, [fetchData]);
  useEffect(() => { if (toast) { const t = setTimeout(() => setToast(null), 3000); return () => clearTimeout(t); } }, [toast]);

  const toggleSelect = (id: string) => {
    setSelectedEmployees(prev => {
      const next = new Set(prev);
      if (next.has(id)) next.delete(id); else next.add(id);
      return next;
    });
  };

  const toggleSelectAll = () => {
    const filteredIds = filtered.map((e: any) => e.employee_id || e.employee_name);
    if (filteredIds.every(id => selectedEmployees.has(id))) {
      setSelectedEmployees(new Set());
    } else {
      setSelectedEmployees(new Set(filteredIds));
    }
  };

  const generateBuktiPotong = (emp?: any) => {
    const targets = emp ? [emp] : filtered.filter((e: any) => selectedEmployees.has(e.employee_id || e.employee_name));
    if (targets.length === 0) { setToast({ message: 'Pilih karyawan terlebih dahulu', type: 'error' }); return; }

    setGenerating(true);
    const w = window.open('', '_blank');
    if (!w) { setGenerating(false); return; }

    w.document.write(`<html><head><title>Bukti Potong 1721-A1 - ${selectedYear}</title><style>body{font-family:Arial,sans-serif;padding:24px}.page{page-break-after:always;margin-bottom:40px}table{width:100%;border-collapse:collapse;margin-top:12px}th,td{border:1px solid #ddd;padding:6px 10px;font-size:12px}th{background:#f5f5f5}.right{text-align:right}.bold{font-weight:700}.header{text-align:center;margin-bottom:20px}.header h2{margin:0}.header p{margin:4px 0;font-size:12px;color:#666}</style></head><body>`);

    targets.forEach((emp: any) => {
      w.document.write(`<div class="page"><div class="header"><h2>BUKTI POTONG PPh 21</h2><p>FORMULIR 1721-A1</p><p>Tahun Pajak: ${selectedYear}</p></div>`);
      w.document.write(`<table><tr><th colspan="2">DATA KARYAWAN</th></tr><tr><td style="width:200px">Nama</td><td class="bold">${emp.employee_name}</td></tr><tr><td>NIK/NPWP</td><td>${emp.nik}</td></tr><tr><td>PTKP</td><td>${emp.ptkp}</td></tr></table>`);
      w.document.write(`<table style="margin-top:12px"><tr><th colspan="2">PENGHASILAN & PAJAK</th></tr><tr><td style="width:200px">Jumlah Bruto</td><td class="right bold">${fmt(emp.bruto)}</td></tr><tr><td>PPh 21 Dipotong</td><td class="right bold">${fmt(emp.pph21)}</td></tr></table>`);
      w.document.write(`<p style="margin-top:40px;font-size:11px;color:#999">Dicetak: ${new Date().toLocaleDateString('id-ID')}</p></div>`);
    });

    w.document.write('</body></html>');
    w.document.close();
    w.print();
    setGenerating(false);
  };

  const filtered = employees.filter((item: any) =>
    !search ||
    (item.employee_name || '').toLowerCase().includes(search.toLowerCase()) ||
    (item.nik || '').toLowerCase().includes(search.toLowerCase())
  );

  const allSelected = filtered.length > 0 && filtered.every((e: any) => selectedEmployees.has(e.employee_id || e.employee_name));

  return (
    <div className="erp-page" style={{ display: 'flex', flexDirection: 'column', height: '100%', overflow: 'hidden' }}>
      <div className="erp-topbar" style={{ flexShrink: 0 }}>
        <div>
          <div className="erp-topbar-title"><FileCheck size={18} style={{ marginRight: 8, verticalAlign: 'middle' }} />Bukti Potong 1721-A1</div>
          <div className="erp-topbar-sub">Generate bukti potong PPh 21 karyawan</div>
        </div>
        <div style={{ display: 'flex', gap: 10, alignItems: 'center' }}>
          <select className="erp-select" value={selectedYear} onChange={e => setSelectedYear(e.target.value)} style={{ width: 120 }}>
            {years.map(y => <option key={y} value={y}>{y}</option>)}
          </select>
          <div style={{ position: 'relative' }}>
            <Search size={14} style={{ position: 'absolute', left: 10, top: '50%', transform: 'translateY(-50%)', color: '#94a3b8' }} />
            <input className="erp-input" value={search} onChange={e => setSearch(e.target.value)} placeholder="Cari karyawan..." style={{ paddingLeft: 32, width: 200 }} />
          </div>
          <button className="erp-btn erp-btn-primary" onClick={() => generateBuktiPotong()} disabled={generating || selectedEmployees.size === 0}>
            {generating ? <Loader2 size={14} className="erp-spin" /> : <Download size={14} />} Generate ({selectedEmployees.size})
          </button>
        </div>
      </div>

      <div className="erp-scroll" style={{ flex: 1, overflowY: 'auto', padding: '0 24px' }}>
        <div className="erp-card" style={{ borderBottom: 'none', borderBottomLeftRadius: 0, borderBottomRightRadius: 0 }}>
          {loading ? (
              <LoadingOverlay loading text="Memuat data..." />
            ) : filtered.length === 0 ? (
            <div className="erp-empty"><FileCheck size={32} style={{ marginBottom: 8 }} /><p style={{ fontWeight: 600, margin: '0 0 4px' }}>Belum Ada Data</p><p style={{ fontSize: 12, margin: 0 }}>Tidak ada data payroll untuk tahun {selectedYear}.</p></div>
          ) : (
            <table className="erp-table erp-table-compact">
              <thead>
                <tr>
                  <th style={{ width: 40 }}>
                    <input type="checkbox" checked={allSelected} onChange={toggleSelectAll} />
                  </th>
                  <th style={{ width: 50 }}>No</th>
                  <th>Nama</th>
                  <th>NIK</th>
                  <th>PTKP</th>
                  <th style={{ textAlign: 'right' }}>Bruto YTD</th>
                  <th style={{ textAlign: 'right' }}>PPh21 YTD</th>
                  <th style={{ width: 80, textAlign: 'center' }}>Aksi</th>
                </tr>
              </thead>
              <tbody>
                {filtered.map((item: any, idx: number) => {
                  const key = item.employee_id || item.employee_name;
                  return (
                    <tr key={key}>
                      <td><input type="checkbox" checked={selectedEmployees.has(key)} onChange={() => toggleSelect(key)} /></td>
                      <td>{idx + 1}</td>
                      <td style={{ fontWeight: 600 }}>{item.employee_name}</td>
                      <td style={{ fontFamily: 'monospace', fontSize: 12 }}>{item.nik}</td>
                      <td>{item.ptkp}</td>
                      <td style={{ textAlign: 'right', fontFamily: 'monospace' }}>{fmt(item.bruto)}</td>
                      <td style={{ textAlign: 'right', fontFamily: 'monospace', fontWeight: 700 }}>{fmt(item.pph21)}</td>
                      <td style={{ textAlign: 'center' }}>
                        <button className="erp-btn-icon" onClick={() => generateBuktiPotong(item)} title="Generate PDF"><Printer size={13} color="#3b82f6" /></button>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          )}
        </div>
      </div>

      <div className="erp-card-footer" style={{ borderTop: '1px solid var(--border)', background: 'var(--surface)', padding: '12px 24px', flexShrink: 0, display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
        <span style={{ fontSize: 12, color: '#94a3b8' }}>{filtered.length} karyawan | {selectedEmployees.size} dipilih</span>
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

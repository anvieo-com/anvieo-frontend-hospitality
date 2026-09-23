'use client';
import { useState, useEffect, useCallback } from 'react';
import { apiRequest } from '@/lib/api';
import { Search, Loader2, List, Printer, Download, FileText, CheckSquare, Square } from 'lucide-react';
import { usePerm } from '@/components/PermissionGate';

const fmt = (n: number) => new Intl.NumberFormat('id-ID').format(n || 0);

export default function SlipGajiPage() {
  const { canPrint } = usePerm('/payroll/laporan/slip-gaji');
  const [periods, setPeriods] = useState<any[]>([]);
  const [selectedPeriod, setSelectedPeriod] = useState('');
  const [payslips, setPayslips] = useState<any[]>([]);
  const [loading, setLoading] = useState(false);
  const [search, setSearch] = useState('');
  const [selected, setSelected] = useState<Set<string>>(new Set());
  const [toast, setToast] = useState<{ message: string; type: 'success' | 'error' } | null>(null);

  useEffect(() => { apiRequest('/payroll/payroll-period').then(d => setPeriods(Array.isArray(d) ? d : d?.items || [])).catch(() => {}); }, []);
  useEffect(() => { if (toast) { const t = setTimeout(() => setToast(null), 3000); return () => clearTimeout(t); } }, [toast]);

  const fetchPayslips = useCallback(async (periodId: string) => {
    if (!periodId) { setPayslips([]); return; }
    setLoading(true);
    try {
      const data = await apiRequest(`/payroll/payslips?period_id=${periodId}`).catch(() => []);
      setPayslips(Array.isArray(data) ? data : data?.items || []);
      setSelected(new Set());
    } catch (err: any) {
      setToast({ message: err.message || 'Gagal memuat payslip', type: 'error' });
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => { fetchPayslips(selectedPeriod); }, [selectedPeriod, fetchPayslips]);

  const filtered = payslips.filter((item: any) => {
    if (!search) return true;
    const s = search.toLowerCase();
    return (item.employee_name || item.name || '').toLowerCase().includes(s) || (item.nip || '').toLowerCase().includes(s);
  });

  const toggleSelect = (id: string) => {
    setSelected(prev => {
      const next = new Set(prev);
      if (next.has(id)) next.delete(id); else next.add(id);
      return next;
    });
  };

  const toggleSelectAll = () => {
    if (selected.size === filtered.length) {
      setSelected(new Set());
    } else {
      setSelected(new Set(filtered.map((f: any) => f.id)));
    }
  };

  const handleBulkPrint = () => {
    if (selected.size === 0) { setToast({ message: 'Pilih payslip terlebih dahulu', type: 'error' }); return; }
    const selectedItems = filtered.filter((f: any) => selected.has(f.id));
    const w = window.open('', '_blank');
    if (!w) return;
    w.document.write(`<html><head><title>Slip Gaji</title><style>body{font-family:Arial,sans-serif;padding:24px}.slip{page-break-after:always;margin-bottom:24px;border:1px solid #ddd;padding:20px}.slip:last-child{page-break-after:auto}table{width:100%;border-collapse:collapse;margin-top:12px}th,td{border:1px solid #ddd;padding:4px 8px;font-size:11px}th{background:#f5f5f5;text-align:left}.right{text-align:right}.header{display:flex;justify-content:space-between;border-bottom:2px solid #333;padding-bottom:8px;margin-bottom:12px}.bold{font-weight:700}</style></head><body>`);
    selectedItems.forEach((p: any) => {
      w.document.write(`<div class="slip"><div class="header"><div><h3 style="margin:0">SLIP GAJI</h3><p style="margin:2px 0;font-size:11px;color:#666">Periode: ${p.period_name || p.periode || '-'}</p></div><div style="text-align:right"><p style="margin:0;font-weight:700">${p.employee_name || p.name || '-'}</p><p style="margin:2px 0;font-size:11px;color:#666">NIP: ${p.nip || '-'}</p></div></div>`);
      w.document.write('<table><tr><th colspan="2">PENGHASILAN</th><th colspan="2">POTONGAN</th></tr>');
      w.document.write(`<tr><td>Gaji Pokok</td><td class="right">${fmt(p.basic_salary || 0)}</td><td>PPh 21</td><td class="right">${fmt(p.pph21 || 0)}</td></tr>`);
      w.document.write(`<tr><td>Tunjangan</td><td class="right">${fmt(p.allowances || 0)}</td><td>BPJS Kes</td><td class="right">${fmt(p.bpjs_kes || 0)}</td></tr>`);
      w.document.write(`<tr><td>Lembur</td><td class="right">${fmt(p.overtime || 0)}</td><td>BPJS JHT</td><td class="right">${fmt(p.bpjs_jht || 0)}</td></tr>`);
      w.document.write(`<tr><td>Bonus</td><td class="right">${fmt(p.bonus || 0)}</td><td>BPJS JP</td><td class="right">${fmt(p.bpjs_jp || 0)}</td></tr>`);
      w.document.write(`<tr><td></td><td></td><td>Pinjaman</td><td class="right">${fmt(p.loan_deduction || 0)}</td></tr>`);
      w.document.write(`<tr class="bold"><td>TOTAL BRUTO</td><td class="right">${fmt(p.gross_salary || p.total_gross || 0)}</td><td>TOTAL POTONGAN</td><td class="right">${fmt(p.total_deduction || 0)}</td></tr>`);
      w.document.write(`</table><div style="margin-top:12px;text-align:right;font-size:14px;font-weight:700">NET PAY: Rp ${fmt(p.net_salary || p.net_pay || 0)}</div></div>`);
    });
    w.document.write('</body></html>');
    w.document.close();
    w.print();
  };

  return (
    <div className="erp-page" style={{ display: 'flex', flexDirection: 'column', height: '100%', overflow: 'hidden' }}>
      <div className="erp-topbar" style={{ flexShrink: 0 }}>
        <div>
          <div className="erp-topbar-title">Slip Gaji</div>
          <div className="erp-topbar-sub">Cetak / download slip gaji karyawan secara bulk</div>
        </div>
        <div style={{ display: 'flex', gap: 10, alignItems: 'center' }}>
          <select className="erp-select" value={selectedPeriod} onChange={e => setSelectedPeriod(e.target.value)} style={{ width: 200 }}>
            <option value="">-- Pilih Periode --</option>
            {periods.map((p: any) => <option key={p.id} value={p.id}>{p.month}/{p.year} ({p.status})</option>)}
          </select>
          <div style={{ position: 'relative' }}>
            <Search size={14} style={{ position: 'absolute', left: 10, top: '50%', transform: 'translateY(-50%)', color: '#94a3b8' }} />
            <input className="erp-input" value={search} onChange={e => setSearch(e.target.value)} placeholder="Cari karyawan..." style={{ paddingLeft: 32, width: 180 }} />
          </div>
          {canPrint && <button className="erp-btn erp-btn-primary" onClick={handleBulkPrint} disabled={selected.size === 0}><Printer size={14} /> Print ({selected.size})</button>}
        </div>
      </div>

      <div className="erp-scroll" style={{ flex: 1, overflowY: 'auto', padding: '0 24px' }}>
        <div className="erp-card" style={{ borderBottom: 'none', borderBottomLeftRadius: 0, borderBottomRightRadius: 0 }}>
          {!selectedPeriod ? (
            <div className="erp-empty"><FileText size={32} style={{ marginBottom: 8 }} /><p style={{ fontWeight: 600, margin: '0 0 4px' }}>Pilih Periode</p><p style={{ fontSize: 12, margin: 0 }}>Pilih periode payroll untuk melihat slip gaji.</p></div>
          ) : loading ? (
            <div className="erp-empty"><Loader2 size={24} className="erp-spin" /><p style={{ margin: '8px 0 0', fontSize: 13 }}>Memuat payslip...</p></div>
          ) : filtered.length === 0 ? (
            <div className="erp-empty"><List size={32} style={{ marginBottom: 8 }} /><p style={{ fontWeight: 600, margin: '0 0 4px' }}>Belum Ada Payslip</p><p style={{ fontSize: 12, margin: 0 }}>Payslip belum tersedia untuk periode ini.</p></div>
          ) : (
            <table className="erp-table erp-table-compact">
              <thead>
                <tr>
                  <th style={{ width: 40 }}>
                    <span onClick={toggleSelectAll} style={{ cursor: 'pointer' }}>
                      {selected.size === filtered.length && filtered.length > 0 ? <CheckSquare size={16} color="#2563eb" /> : <Square size={16} color="#94a3b8" />}
                    </span>
                  </th>
                  <th>Nama</th>
                  <th>NIP</th>
                  <th style={{ textAlign: 'right' }}>Bruto</th>
                  <th style={{ textAlign: 'right' }}>PPh21</th>
                  <th style={{ textAlign: 'right' }}>BPJS</th>
                  <th style={{ textAlign: 'right' }}>Net Pay</th>
                  <th style={{ textAlign: 'center' }}>Status</th>
                </tr>
              </thead>
              <tbody>
                {filtered.map((item: any) => (
                  <tr key={item.id} onClick={() => toggleSelect(item.id)} style={{ cursor: 'pointer', background: selected.has(item.id) ? '#eff6ff' : undefined }}>
                    <td>
                      <span onClick={e => { e.stopPropagation(); toggleSelect(item.id); }}>
                        {selected.has(item.id) ? <CheckSquare size={16} color="#2563eb" /> : <Square size={16} color="#94a3b8" />}
                      </span>
                    </td>
                    <td style={{ fontWeight: 600, fontSize: 12 }}>{item.employee_name || item.name || '-'}</td>
                    <td style={{ fontSize: 12, fontFamily: 'monospace' }}>{item.nip || '-'}</td>
                    <td style={{ textAlign: 'right', fontFamily: 'monospace', fontSize: 12 }}>Rp {fmt(item.gross_salary || item.total_gross || 0)}</td>
                    <td style={{ textAlign: 'right', fontFamily: 'monospace', fontSize: 12 }}>Rp {fmt(item.pph21 || 0)}</td>
                    <td style={{ textAlign: 'right', fontFamily: 'monospace', fontSize: 12 }}>Rp {fmt(item.total_bpjs || item.bpjs_employee || 0)}</td>
                    <td style={{ textAlign: 'right', fontFamily: 'monospace', fontSize: 12, fontWeight: 700 }}>Rp {fmt(item.net_salary || item.net_pay || 0)}</td>
                    <td style={{ textAlign: 'center' }}>
                      <span style={{ display: 'inline-block', padding: '2px 10px', borderRadius: 8, fontSize: 10, fontWeight: 600, background: item.status === 'generated' ? '#dcfce7' : '#dbeafe', color: item.status === 'generated' ? '#166534' : '#1d4ed8' }}>{item.status || 'ready'}</span>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          )}
        </div>
      </div>

      <div className="erp-card-footer" style={{ borderTop: '1px solid var(--border)', background: 'var(--surface)', padding: '12px 24px', flexShrink: 0, display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
        <span style={{ fontSize: 12, color: '#94a3b8' }}>{filtered.length} payslip{selected.size > 0 ? ` | ${selected.size} dipilih` : ''}</span>
      </div>

      {toast && (
        <div style={{ position: 'fixed', bottom: 24, right: 24, zIndex: 99999, display: 'flex', alignItems: 'center', gap: 10, padding: '12px 20px', background: toast.type === 'success' ? '#f0fdf4' : '#fef2f2', border: `1px solid ${toast.type === 'success' ? '#bbf7d0' : '#fecaca'}`, borderRadius: 10, boxShadow: '0 4px 12px rgba(0,0,0,0.1)', fontSize: 13, fontWeight: 600, color: toast.type === 'success' ? '#166534' : '#991b1b' }}>
          {toast.type === 'success' ? '✓' : '✕'} {toast.message}
        </div>
      )}
    </div>
  );
}

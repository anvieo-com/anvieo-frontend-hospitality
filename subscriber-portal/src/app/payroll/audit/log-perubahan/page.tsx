'use client';
import LoadingOverlay from "@/components/LoadingOverlay";
import { useState, useEffect, useCallback } from 'react';
import { apiErrorMessage, apiRequest } from '@/lib/api';
import { Search, Loader2, FileEdit, Download } from 'lucide-react';
import { usePerm } from '@/components/PermissionGate';
import { statusLabel } from '@/components/payroll/shared';

const fmt = (n: number) => new Intl.NumberFormat('id-ID').format(n || 0);

export default function LogPerubahanPage() {
  usePerm('/payroll/audit/log-perubahan');
  const [items, setItems] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState('');
  const [filterEmployee, setFilterEmployee] = useState('');
  const [filterDateFrom, setFilterDateFrom] = useState('');
  const [filterDateTo, setFilterDateTo] = useState('');
  const [toast, setToast] = useState<{ message: string; type: 'success' | 'error' } | null>(null);

  const fetchData = useCallback(async () => {
    setLoading(true);
    try {
      const data = await apiRequest('/payroll/employee-salary');
      const salaryList = Array.isArray(data) ? data : data?.items || [];

      const fields: { key: string; label: string; money?: boolean }[] = [
        { key: 'basic_salary', label: 'Gaji Pokok', money: true },
        { key: 'allowances', label: 'Tunjangan', money: true },
        { key: 'ptkp_status', label: 'PTKP Status' },
        { key: 'tax_method', label: 'Metode Pajak' },
        { key: 'bank_code', label: 'Bank' },
        { key: 'bank_account_no', label: 'No Rekening' },
        { key: 'bank_account_name', label: 'Nama Rekening' },
      ];
      const show = (value: any, money?: boolean) => (value === null || value === undefined || value === '' ? '-' : money ? fmt(value) : String(value));

      // Tiap pengajuan gaji adalah versi baru; yang ditampilkan hanya kolom yang berbeda dari versi disetujui sebelumnya.
      const logs: any[] = [];
      const approved: Record<string, any> = {};
      [...salaryList].sort((a: any, b: any) => a.id - b.id).forEach((salary: any) => {
        const before = approved[salary.employee_id];
        fields.filter(f => (before ? before[f.key] !== salary[f.key] : f.key === 'basic_salary')).forEach(f => {
          logs.push({
            id: `${salary.id}-${f.key}`,
            timestamp: salary.created_at || salary.effective_date || '-',
            user: salary.submitted_by || '-',
            field: `${f.label} (${statusLabel(salary.approval_status)})`,
            old_value: before ? show(before[f.key], f.money) : '-',
            new_value: show(salary[f.key], f.money),
            employee_name: salary.employee_name || '-',
            employee_id: salary.employee_id,
          });
        });
        if (salary.approval_status === 'APPROVED') approved[salary.employee_id] = salary;
      });

      logs.sort((a, b) => (b.timestamp || '').localeCompare(a.timestamp || ''));
      setItems(logs);
    } catch (err: any) {
      setToast({ message: apiErrorMessage(err, 'Gagal memuat data'), type: 'error' });
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => { fetchData(); }, [fetchData]);
  useEffect(() => { if (toast) { const t = setTimeout(() => setToast(null), 3000); return () => clearTimeout(t); } }, [toast]);

  const employees = [...new Set(items.map(i => i.employee_name).filter(Boolean))];

  const filtered = items.filter((item: any) => {
    if (filterEmployee && item.employee_name !== filterEmployee) return false;
    if (filterDateFrom && item.timestamp < filterDateFrom) return false;
    if (filterDateTo && item.timestamp > filterDateTo + 'T23:59:59') return false;
    if (search) {
      const s = search.toLowerCase();
      return (
        (item.employee_name || '').toLowerCase().includes(s) ||
        (item.field || '').toLowerCase().includes(s) ||
        (item.old_value || '').toLowerCase().includes(s) ||
        (item.new_value || '').toLowerCase().includes(s)
      );
    }
    return true;
  });

  const handleExport = () => {
    const w = window.open('', '_blank');
    if (!w) return;
    w.document.write(`<html><head><title>Log Perubahan Data Payroll</title><style>body{font-family:Arial,sans-serif;padding:24px}table{width:100%;border-collapse:collapse;margin-top:16px}th,td{border:1px solid #ddd;padding:6px 10px;font-size:12px}th{background:#f5f5f5}</style></head><body>`);
    w.document.write(`<h2 style="margin:0">Log Perubahan Data Payroll</h2><p>Dicetak: ${new Date().toLocaleDateString('id-ID')}</p>`);
    w.document.write('<table><thead><tr><th>Timestamp</th><th>User</th><th>Employee</th><th>Field</th><th>Old Value</th><th>New Value</th></tr></thead><tbody>');
    filtered.forEach(item => {
      w.document.write(`<tr><td>${item.timestamp}</td><td>${item.user}</td><td>${item.employee_name}</td><td>${item.field}</td><td>${item.old_value}</td><td>${item.new_value}</td></tr>`);
    });
    w.document.write('</tbody></table></body></html>');
    w.document.close();
    w.print();
  };

  return (
    <div className="erp-page" style={{ display: 'flex', flexDirection: 'column', height: '100%', overflow: 'hidden' }}>
      <div className="erp-topbar" style={{ flexShrink: 0 }}>
        <div>
          <div className="erp-topbar-title"><FileEdit size={18} style={{ marginRight: 8, verticalAlign: 'middle' }} />Log Perubahan Data</div>
          <div className="erp-topbar-sub">Riwayat perubahan data penggajian karyawan</div>
        </div>
        <div style={{ display: 'flex', gap: 10, alignItems: 'center' }}>
          <div style={{ position: 'relative' }}>
            <Search size={14} style={{ position: 'absolute', left: 10, top: '50%', transform: 'translateY(-50%)', color: '#94a3b8' }} />
            <input className="erp-input" value={search} onChange={e => setSearch(e.target.value)} placeholder="Cari..." style={{ paddingLeft: 32, width: 180 }} />
          </div>
          <select className="erp-select" value={filterEmployee} onChange={e => setFilterEmployee(e.target.value)} style={{ width: 180 }}>
            <option value="">Semua Karyawan</option>
            {employees.map(emp => <option key={emp} value={emp}>{emp}</option>)}
          </select>
          <input className="erp-input" type="date" value={filterDateFrom} onChange={e => setFilterDateFrom(e.target.value)} style={{ width: 140 }} placeholder="Dari" />
          <input className="erp-input" type="date" value={filterDateTo} onChange={e => setFilterDateTo(e.target.value)} style={{ width: 140 }} placeholder="Sampai" />
          <button className="erp-btn" onClick={handleExport}><Download size={14} /> Export</button>
        </div>
      </div>

      <div className="erp-scroll" style={{ flex: 1, overflowY: 'auto', padding: '0 24px' }}>
        <div className="erp-card" style={{ borderBottom: 'none', borderBottomLeftRadius: 0, borderBottomRightRadius: 0 }}>
          {loading ? (
              <LoadingOverlay loading text="Memuat data..." />
            ) : filtered.length === 0 ? (
            <div className="erp-empty"><FileEdit size={32} style={{ marginBottom: 8 }} /><p style={{ fontWeight: 600, margin: '0 0 4px' }}>Tidak Ada Log Perubahan</p><p style={{ fontSize: 12, margin: 0 }}>Belum ada perubahan data payroll yang tercatat.</p></div>
          ) : (
            <table className="erp-table erp-table-compact">
              <thead>
                <tr>
                  <th style={{ width: 50 }}>No</th>
                  <th>Timestamp</th>
                  <th>User</th>
                  <th>Employee</th>
                  <th>Field</th>
                  <th>Old Value</th>
                  <th>New Value</th>
                </tr>
              </thead>
              <tbody>
                {filtered.map((item: any, idx: number) => (
                  <tr key={item.id}>
                    <td>{idx + 1}</td>
                    <td style={{ fontFamily: 'monospace', fontSize: 12, whiteSpace: 'nowrap' }}>{item.timestamp.slice(0, 16).replace('T', ' ')}</td>
                    <td style={{ fontWeight: 600, fontSize: 12 }}>{item.user}</td>
                    <td style={{ fontWeight: 600, fontSize: 12 }}>{item.employee_name}</td>
                    <td style={{ fontSize: 12 }}>{item.field}</td>
                    <td style={{ fontSize: 12, color: '#dc2626', fontFamily: 'monospace' }}>{item.old_value}</td>
                    <td style={{ fontSize: 12, color: '#16a34a', fontFamily: 'monospace', fontWeight: 600 }}>{item.new_value}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          )}
        </div>
      </div>

      <div className="erp-card-footer" style={{ borderTop: '1px solid var(--border)', background: 'var(--surface)', padding: '12px 24px', flexShrink: 0, display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
        <span style={{ fontSize: 12, color: '#94a3b8' }}>{filtered.length} perubahan tercatat</span>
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

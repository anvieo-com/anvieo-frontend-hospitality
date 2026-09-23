'use client';
import LoadingOverlay from "@/components/LoadingOverlay";
import { useState, useEffect, useCallback } from 'react';
import { apiRequest } from '@/lib/api';
import { Search, Loader2, History, Download } from 'lucide-react';
import { usePerm } from '@/components/PermissionGate';

const fmt = (n: number) => new Intl.NumberFormat('id-ID').format(n || 0);

const statusConfig: Record<string, { bg: string; text: string; label: string }> = {
  draft: { bg: '#f1f5f9', text: '#475569', label: 'Draft' },
  calculated: { bg: '#dbeafe', text: '#1d4ed8', label: 'Calculated' },
  approved: { bg: '#dcfce7', text: '#166534', label: 'Approved' },
  posted: { bg: '#f3e8ff', text: '#7c3aed', label: 'Posted' },
  rejected: { bg: '#fef2f2', text: '#991b1b', label: 'Rejected' },
};

const actionOptions = [
  { value: '', label: 'Semua Aksi' },
  { value: 'draft', label: 'Draft' },
  { value: 'calculated', label: 'Calculated' },
  { value: 'approved', label: 'Approved' },
  { value: 'posted', label: 'Posted' },
  { value: 'rejected', label: 'Rejected' },
];

export default function LogPayrollPage() {
  usePerm('/payroll/audit/log-payroll');
  const [items, setItems] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState('');
  const [filterAction, setFilterAction] = useState('');
  const [filterDateFrom, setFilterDateFrom] = useState('');
  const [filterDateTo, setFilterDateTo] = useState('');
  const [toast, setToast] = useState<{ message: string; type: 'success' | 'error' } | null>(null);

  const fetchData = useCallback(async () => {
    setLoading(true);
    try {
      const data = await apiRequest('/payroll/run').catch(() => []);
      const runList = Array.isArray(data) ? data : data?.items || [];
      const logs = runList.map((run: any) => ({
        id: run.id,
        timestamp: run.run_date || run.created_at || run.updated_at || '-',
        user: run.created_by || run.updated_by || run.user || 'System',
        action: run.status || 'draft',
        periode: run.periode || run.period_name || `${run.month || '-'}/${run.year || '-'}`,
        detail: `Payroll ${run.periode || run.period_name || '-'} | ${run.employee_count || 0} karyawan | Net: Rp ${fmt(run.total_net || 0)}`,
        raw: run,
      }));
      setItems(logs);
    } catch (err: any) {
      setToast({ message: err.message || 'Gagal memuat data', type: 'error' });
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => { fetchData(); }, [fetchData]);
  useEffect(() => { if (toast) { const t = setTimeout(() => setToast(null), 3000); return () => clearTimeout(t); } }, [toast]);

  const filtered = items.filter((item: any) => {
    if (filterAction && item.action !== filterAction) return false;
    if (filterDateFrom && item.timestamp < filterDateFrom) return false;
    if (filterDateTo && item.timestamp > filterDateTo + 'T23:59:59') return false;
    if (search) {
      const s = search.toLowerCase();
      return (
        (item.periode || '').toLowerCase().includes(s) ||
        (item.user || '').toLowerCase().includes(s) ||
        (item.action || '').toLowerCase().includes(s) ||
        (item.detail || '').toLowerCase().includes(s)
      );
    }
    return true;
  });

  const handleExport = () => {
    const w = window.open('', '_blank');
    if (!w) return;
    w.document.write(`<html><head><title>Log Payroll</title><style>body{font-family:Arial,sans-serif;padding:24px}table{width:100%;border-collapse:collapse;margin-top:16px}th,td{border:1px solid #ddd;padding:6px 10px;font-size:12px}th{background:#f5f5f5}</style></head><body>`);
    w.document.write(`<h2 style="margin:0">Audit Log Payroll</h2><p>Dicetak: ${new Date().toLocaleDateString('id-ID')}</p>`);
    w.document.write('<table><thead><tr><th>Timestamp</th><th>User</th><th>Action</th><th>Periode</th><th>Detail</th></tr></thead><tbody>');
    filtered.forEach(item => {
      w.document.write(`<tr><td>${item.timestamp}</td><td>${item.user}</td><td>${item.action}</td><td>${item.periode}</td><td>${item.detail}</td></tr>`);
    });
    w.document.write('</tbody></table></body></html>');
    w.document.close();
    w.print();
  };

  return (
    <div className="erp-page" style={{ display: 'flex', flexDirection: 'column', height: '100%', overflow: 'hidden' }}>
      <div className="erp-topbar" style={{ flexShrink: 0 }}>
        <div>
          <div className="erp-topbar-title"><History size={18} style={{ marginRight: 8, verticalAlign: 'middle' }} />Log Payroll</div>
          <div className="erp-topbar-sub">Audit trail semua proses payroll</div>
        </div>
        <div style={{ display: 'flex', gap: 10, alignItems: 'center' }}>
          <div style={{ position: 'relative' }}>
            <Search size={14} style={{ position: 'absolute', left: 10, top: '50%', transform: 'translateY(-50%)', color: '#94a3b8' }} />
            <input className="erp-input" value={search} onChange={e => setSearch(e.target.value)} placeholder="Cari..." style={{ paddingLeft: 32, width: 180 }} />
          </div>
          <select className="erp-select" value={filterAction} onChange={e => setFilterAction(e.target.value)} style={{ width: 140 }}>
            {actionOptions.map(o => <option key={o.value} value={o.value}>{o.label}</option>)}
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
            <div className="erp-empty"><History size={32} style={{ marginBottom: 8 }} /><p style={{ fontWeight: 600, margin: '0 0 4px' }}>Tidak Ada Log</p><p style={{ fontSize: 12, margin: 0 }}>Belum ada aktivitas payroll yang tercatat.</p></div>
          ) : (
            <table className="erp-table erp-table-compact">
              <thead>
                <tr>
                  <th style={{ width: 50 }}>No</th>
                  <th>Timestamp</th>
                  <th>User</th>
                  <th style={{ textAlign: 'center' }}>Action</th>
                  <th>Periode</th>
                  <th>Detail</th>
                </tr>
              </thead>
              <tbody>
                {filtered.map((item: any, idx: number) => {
                  const sc = statusConfig[item.action] || statusConfig.draft;
                  return (
                    <tr key={item.id}>
                      <td>{idx + 1}</td>
                      <td style={{ fontFamily: 'monospace', fontSize: 12, whiteSpace: 'nowrap' }}>{item.timestamp}</td>
                      <td style={{ fontWeight: 600, fontSize: 12 }}>{item.user}</td>
                      <td style={{ textAlign: 'center' }}>
                        <span style={{ display: 'inline-block', padding: '2px 10px', borderRadius: 999, fontSize: 10, fontWeight: 600, background: sc.bg, color: sc.text }}>{sc.label}</span>
                      </td>
                      <td style={{ fontWeight: 600, fontSize: 12 }}>{item.periode}</td>
                      <td style={{ fontSize: 12, color: '#475569' }}>{item.detail}</td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          )}
        </div>
      </div>

      <div className="erp-card-footer" style={{ borderTop: '1px solid var(--border)', background: 'var(--surface)', padding: '12px 24px', flexShrink: 0, display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
        <span style={{ fontSize: 12, color: '#94a3b8' }}>{filtered.length} log tercatat</span>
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

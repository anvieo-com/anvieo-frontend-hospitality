'use client';
import LoadingOverlay from "@/components/LoadingOverlay";
import { useState, useEffect, useCallback } from 'react';
import { apiErrorMessage, apiRequest } from '@/lib/api';
import { Search, Loader2, CreditCard, Download } from 'lucide-react';
import { usePerm } from '@/components/PermissionGate';

const fmt = (n: number) => new Intl.NumberFormat('id-ID').format(n || 0);

export default function LoanOutstandingPage() {
  usePerm('/payroll/laporan/loan-outstanding');
  const [items, setItems] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState('');
  const [toast, setToast] = useState<{ message: string; type: 'success' | 'error' } | null>(null);

  const fetchData = useCallback(async () => {
    setLoading(true);
    try {
      const data = await apiRequest('/payroll/employee-loan?status=active');
      setItems(data.map((i: any) => ({ ...i, nominal: i.loan_amount, paid_amount: i.loan_amount - i.remaining_balance })));
    } catch (err: any) {
      setToast({ message: apiErrorMessage(err, 'Gagal memuat data'), type: 'error' });
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => { fetchData(); }, [fetchData]);
  useEffect(() => { if (toast) { const t = setTimeout(() => setToast(null), 3000); return () => clearTimeout(t); } }, [toast]);

  const filtered = items.filter((item: any) =>
    !search ||
    (item.employee_name || item.name || '').toLowerCase().includes(search.toLowerCase()) ||
    (item.employee_id || '').toLowerCase().includes(search.toLowerCase())
  );

  const totalOutstanding = filtered.reduce((s: number, i: any) => {
    const paid = i.paid_amount || 0;
    return s + (i.nominal - paid);
  }, 0);

  const handleExport = () => {
    const w = window.open('', '_blank');
    if (!w) return;
    w.document.write(`<html><head><title>Loan Outstanding</title><style>body{font-family:Arial,sans-serif;padding:24px}table{width:100%;border-collapse:collapse;margin-top:16px}th,td{border:1px solid #ddd;padding:6px 10px;font-size:12px}th{background:#f5f5f5}.right{text-align:right}.bold{font-weight:700}</style></head><body>`);
    w.document.write(`<h2 style="margin:0">Loan Outstanding Report</h2><p>Total Outstanding: Rp ${fmt(totalOutstanding)}</p>`);
    w.document.write('<table><thead><tr><th>No</th><th>Nama</th><th class="right">Nominal</th><th class="right">Cicilan/Bulan</th><th class="right">Terbayar</th><th class="right">Sisa</th><th>Estimasi Lunas</th></tr></thead><tbody>');
    filtered.forEach((item: any, idx: number) => {
      const paid = item.paid_amount || 0;
      const remaining = item.nominal - paid;
      const monthsLeft = item.monthly_installment > 0 ? Math.ceil(remaining / item.monthly_installment) : 0;
      const estDate = monthsLeft > 0 ? new Date(Date.now() + monthsLeft * 30 * 86400000).toLocaleDateString('id-ID') : '-';
      w.document.write(`<tr><td>${idx + 1}</td><td>${item.employee_name || item.name || '-'}</td><td class="right">${fmt(item.nominal)}</td><td class="right">${fmt(item.monthly_installment)}</td><td class="right">${fmt(paid)}</td><td class="right bold">${fmt(remaining)}</td><td>${estDate}</td></tr>`);
    });
    w.document.write('</tbody></table></body></html>');
    w.document.close();
    w.print();
  };

  return (
    <div className="erp-page" style={{ display: 'flex', flexDirection: 'column', height: '100%', overflow: 'hidden' }}>
      <div className="erp-topbar" style={{ flexShrink: 0 }}>
        <div>
          <div className="erp-topbar-title"><CreditCard size={18} style={{ marginRight: 8, verticalAlign: 'middle' }} />Loan Outstanding</div>
          <div className="erp-topbar-sub">Daftar pinjaman karyawan yang belum lunas</div>
        </div>
        <div style={{ display: 'flex', gap: 10, alignItems: 'center' }}>
          <div style={{ position: 'relative' }}>
            <Search size={14} style={{ position: 'absolute', left: 10, top: '50%', transform: 'translateY(-50%)', color: '#94a3b8' }} />
            <input className="erp-input" value={search} onChange={e => setSearch(e.target.value)} placeholder="Cari karyawan..." style={{ paddingLeft: 32, width: 220 }} />
          </div>
          <button className="erp-btn" onClick={handleExport}><Download size={14} /> Export</button>
        </div>
      </div>

      <div className="erp-scroll" style={{ flex: 1, overflowY: 'auto', padding: '0 24px' }}>
        <div className="erp-card" style={{ borderBottom: 'none', borderBottomLeftRadius: 0, borderBottomRightRadius: 0 }}>
          {loading ? (
              <LoadingOverlay loading text="Memuat data..." />
            ) : filtered.length === 0 ? (
            <div className="erp-empty"><CreditCard size={32} style={{ marginBottom: 8 }} /><p style={{ fontWeight: 600, margin: '0 0 4px' }}>Tidak Ada Pinjaman Outstanding</p><p style={{ fontSize: 12, margin: 0 }}>Semua pinjaman sudah lunas atau belum ada data.</p></div>
          ) : (
            <table className="erp-table erp-table-compact">
              <thead>
                <tr>
                  <th style={{ width: 50 }}>No</th>
                  <th>Nama</th>
                  <th style={{ textAlign: 'right' }}>Nominal</th>
                  <th style={{ textAlign: 'right' }}>Cicilan/Bulan</th>
                  <th style={{ textAlign: 'right' }}>Terbayar</th>
                  <th style={{ textAlign: 'right' }}>Sisa</th>
                  <th>Estimasi Lunas</th>
                </tr>
              </thead>
              <tbody>
                {filtered.map((item: any, idx: number) => {
                  const paid = item.paid_amount || 0;
                  const remaining = item.nominal - paid;
                  const monthsLeft = item.monthly_installment > 0 ? Math.ceil(remaining / item.monthly_installment) : 0;
                  const estDate = monthsLeft > 0 ? new Date(Date.now() + monthsLeft * 30 * 86400000).toLocaleDateString('id-ID') : '-';
                  return (
                    <tr key={item.id}>
                      <td>{idx + 1}</td>
                      <td style={{ fontWeight: 600 }}>{item.employee_name || item.name || '—'}</td>
                      <td style={{ textAlign: 'right', fontFamily: 'monospace', fontWeight: 600 }}>{fmt(item.nominal)}</td>
                      <td style={{ textAlign: 'right', fontFamily: 'monospace' }}>{fmt(item.monthly_installment)}</td>
                      <td style={{ textAlign: 'right', fontFamily: 'monospace' }}>{fmt(paid)}</td>
                      <td style={{ textAlign: 'right', fontFamily: 'monospace', fontWeight: 700, color: remaining > 0 ? '#dc2626' : '#16a34a' }}>{fmt(remaining)}</td>
                      <td style={{ fontSize: 12 }}>{estDate}</td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          )}
        </div>
      </div>

      <div className="erp-card-footer" style={{ borderTop: '1px solid var(--border)', background: 'var(--surface)', padding: '12px 24px', flexShrink: 0, display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
        <span style={{ fontSize: 12, color: '#94a3b8' }}>{filtered.length} pinjaman outstanding</span>
        <span style={{ fontSize: 13, fontWeight: 700 }}>Total Outstanding: Rp {fmt(totalOutstanding)}</span>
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

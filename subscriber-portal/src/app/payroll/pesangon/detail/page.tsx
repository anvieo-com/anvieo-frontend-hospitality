'use client';
import LoadingOverlay from "@/components/LoadingOverlay";
import { useState, useEffect, useCallback } from 'react';
import { apiRequest } from '@/lib/api';
import { Plus, Edit2, Trash2, Search, Loader2, FileText, X } from 'lucide-react';
import { usePerm } from '@/components/PermissionGate';

export default function DetailPesangonPage() {
  const [items, setItems] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState('');
  const [filterStatus, setFilterStatus] = useState('');
  const [toast, setToast] = useState<{ message: string; type: 'success' | 'error' } | null>(null);
  const { canExport } = usePerm('/payroll/pesangon/detail');

  const endpoint = '/payroll/severance-config';

  const formatCurrency = (val: number) => new Intl.NumberFormat('id-ID').format(val || 0);

  const statusColorMap: Record<string, { bg: string; text: string }> = {
    paid: { bg: '#dcfce7', text: '#166534' },
    approved: { bg: '#dbeafe', text: '#1e40af' },
    pending: { bg: '#fef3c7', text: '#92400e' },
    draft: { bg: '#f1f5f9', text: '#475569' },
    rejected: { bg: '#fef2f2', text: '#991b1b' },
  };

  const statusOptions = [
    { value: '', label: 'Semua Status' },
    { value: 'draft', label: 'Draft' },
    { value: 'pending', label: 'Pending' },
    { value: 'approved', label: 'Approved' },
    { value: 'paid', label: 'Paid' },
    { value: 'rejected', label: 'Rejected' },
  ];

  const fetchData = useCallback(async () => {
    setLoading(true);
    try {
      const params = new URLSearchParams();
      if (filterStatus) params.append('status', filterStatus);
      const qs = params.toString();
      const data = await apiRequest(`${endpoint}${qs ? `?${qs}` : ''}`).catch(() => []);
      setItems(Array.isArray(data) ? data : data?.items || []);
    } catch (err: any) {
      setToast({ message: err.message || 'Gagal memuat data', type: 'error' });
    } finally {
      setLoading(false);
    }
  }, [filterStatus]);

  useEffect(() => { fetchData(); }, [fetchData]);
  useEffect(() => { if (toast) { const t = setTimeout(() => setToast(null), 3000); return () => clearTimeout(t); } }, [toast]);

  const filtered = items.filter((item: any) =>
    !search ||
    (item.employee_name || item.name || '').toLowerCase().includes(search.toLowerCase()) ||
    (item.department || '').toLowerCase().includes(search.toLowerCase())
  );

  return (
    <div className="erp-page" style={{ display: 'flex', flexDirection: 'column', height: '100%', overflow: 'hidden' }}>
      <div className="erp-topbar" style={{ flexShrink: 0 }}>
        <div>
          <div className="erp-topbar-title"><FileText size={18} style={{ marginRight: 8, verticalAlign: 'middle' }} />Detail Pesangon</div>
          <div className="erp-topbar-sub">Daftar pesangon karyawan yang telah diproses</div>
        </div>
        <div style={{ display: 'flex', gap: 10, alignItems: 'center' }}>
          <div style={{ position: 'relative' }}>
            <Search size={14} style={{ position: 'absolute', left: 10, top: '50%', transform: 'translateY(-50%)', color: '#94a3b8' }} />
            <input className="erp-input" value={search} onChange={e => setSearch(e.target.value)} placeholder="Cari karyawan..."
              style={{ paddingLeft: 32, width: 200 }} />
          </div>
          <select className="erp-input" value={filterStatus} onChange={e => setFilterStatus(e.target.value)} style={{ width: 150 }}>
            {statusOptions.map(opt => (
              <option key={opt.value} value={opt.value}>{opt.label}</option>
            ))}
          </select>
          {canExport && (
            <>
              <button className="erp-btn" style={{ fontSize: 12 }}>Export Excel</button>
              <button className="erp-btn" style={{ fontSize: 12 }}>Export PDF</button>
            </>
          )}
        </div>
      </div>

      <div className="erp-scroll" style={{ flex: 1, overflowY: 'auto', padding: '0 24px' }}>
        <div className="erp-card" style={{ borderBottom: 'none', borderBottomLeftRadius: 0, borderBottomRightRadius: 0 }}>
          {loading ? (
              <LoadingOverlay loading text="Memuat data..." />
            ) : filtered.length === 0 ? (
            <div className="erp-empty"><FileText size={32} style={{ marginBottom: 8 }} /><p style={{ fontWeight: 600, margin: '0 0 4px' }}>Belum Ada Data Pesangon</p><p style={{ fontSize: 12, margin: 0 }}>Data pesangon akan muncul setelah proses pesangon dijalankan.</p></div>
          ) : (
            <table className="erp-table erp-table-compact">
              <thead>
                <tr>
                  <th style={{ width: 50 }}>No</th>
                  <th>Nama</th>
                  <th>Departemen</th>
                  <th>Masa Kerja</th>
                  <th style={{ textAlign: 'right' }}>Gaji Pokok</th>
                  <th style={{ textAlign: 'right' }}>Pesangon</th>
                  <th style={{ textAlign: 'center' }}>Status</th>
                </tr>
              </thead>
              <tbody>
                {filtered.map((item: any, idx: number) => {
                  const sc = statusColorMap[item.status] || statusColorMap.draft;
                  return (
                    <tr key={item.id}>
                      <td>{idx + 1}</td>
                      <td style={{ fontWeight: 600 }}>{item.employee_name || item.name || '—'}</td>
                      <td>{item.department || '—'}</td>
                      <td>{item.work_period || item.masa_kerja || '—'}</td>
                      <td style={{ textAlign: 'right', fontFamily: 'monospace', fontWeight: 600 }}>{formatCurrency(item.basic_salary)}</td>
                      <td style={{ textAlign: 'right', fontFamily: 'monospace', fontWeight: 700, color: '#16a34a' }}>{formatCurrency(item.severance_amount || item.total_severance)}</td>
                      <td style={{ textAlign: 'center' }}>
                        <span style={{
                          display: 'inline-block', padding: '2px 10px', borderRadius: 999, fontSize: 11, fontWeight: 600,
                          background: sc.bg, color: sc.text,
                        }}>{item.status || 'draft'}</span>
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
        <span style={{ fontSize: 12, color: '#94a3b8' }}>{filtered.length} data pesangon</span>
        <span style={{ fontSize: 13, fontWeight: 700 }}>Total: Rp {formatCurrency(filtered.reduce((s: number, i: any) => s + (i.severance_amount || i.total_severance || 0), 0))}</span>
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

'use client';
import { useState, useEffect, useCallback } from 'react';
import { apiErrorMessage, apiRequest } from '@/lib/api';
import { StatusBadge } from '@/components/payroll/shared';
import { History, Search, Loader2 } from 'lucide-react';

export default function RiwayatGajiKaryawan() {
  const [items, setItems] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState('');
  const [filterStatus, setFilterStatus] = useState('');
  const [toast, setToast] = useState<{ message: string; type: 'success' | 'error' } | null>(null);

  const endpoint = '/payroll/employee-salary';

  const fetchData = useCallback(async () => {
    setLoading(true);
    try {
      const data = await apiRequest(endpoint);
      setItems(data || []);
    } catch (err: any) {
      setToast({ message: apiErrorMessage(err, 'Gagal memuat data'), type: 'error' });
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => { fetchData(); }, [fetchData]);
  useEffect(() => { if (toast) { const t = setTimeout(() => setToast(null), 3000); return () => clearTimeout(t); } }, [toast]);

  const filtered = items.filter((item: any) => {
    const matchSearch =
      `${item.employee_name || ''} ${item.nip || ''}`.toLowerCase().includes(search.toLowerCase()) ||
      item.ptkp_status?.toLowerCase().includes(search.toLowerCase());
    const matchStatus = filterStatus === '' ||
      (filterStatus === 'active' && item.is_active) ||
      (filterStatus === 'inactive' && !item.is_active);
    return matchSearch && matchStatus;
  });

  return (
    <div className="erp-page">
      {toast && (
        <div className={`erp-toast erp-toast-${toast.type}`}>
          {toast.message}
        </div>
      )}

      <div className="erp-topbar">
        <div className="erp-topbar-left">
          <History size={20} />
          <h1>Riwayat Gaji Karyawan</h1>
        </div>
        <div className="erp-topbar-right">
          <div className="erp-search">
            <Search size={16} />
            <input
              type="text"
              placeholder="Cari karyawan..."
              value={search}
              onChange={(e) => setSearch(e.target.value)}
            />
          </div>
          <select
            className="erp-select erp-select-sm"
            value={filterStatus}
            onChange={(e) => setFilterStatus(e.target.value)}
          >
            <option value="">Semua Status</option>
            <option value="active">Aktif</option>
            <option value="inactive">Nonaktif</option>
          </select>
        </div>
      </div>

      <div className="erp-card">
        {loading ? (
          <div className="erp-loading"><Loader2 size={24} className="erp-spin" /></div>
        ) : (
          <div className="erp-table-wrapper">
            <table className="erp-table">
              <thead>
                <tr>
                  <th>No</th>
                  <th>Karyawan</th>
                  <th>Gaji Pokok</th>
                  <th>PTKP Status</th>
                  <th>Tax Method</th>
                  <th>Tanggal Efektif</th>
                  <th>Tanggal Berakhir</th>
                  <th>Status</th>
                  <th>Approval</th>
                </tr>
              </thead>
              <tbody>
                {filtered.length === 0 ? (
                  <tr><td colSpan={9} className="erp-empty">Tidak ada data</td></tr>
                ) : (
                  filtered.map((item: any, idx: number) => (
                    <tr key={item.id}>
                      <td>{idx + 1}</td>
                      <td>{item.employee_name || '-'} <span style={{ fontSize: 10, color: '#94a3b8' }}>{item.nip}</span></td>
                      <td>Rp {new Intl.NumberFormat('id-ID').format(item.basic_salary)}</td>
                      <td>{item.ptkp_status}</td>
                      <td>{item.tax_method}</td>
                      <td>{item.effective_date ? new Date(item.effective_date).toLocaleDateString('id-ID') : '-'}</td>
                      <td>{item.end_date ? new Date(item.end_date).toLocaleDateString('id-ID') : '-'}</td>
                      <td>
                        <span className={`erp-badge erp-badge-${item.is_active ? 'active' : 'inactive'}`}>
                          {item.is_active ? 'Aktif' : 'Nonaktif'}
                        </span>
                      </td>
                      <td>
                        <StatusBadge row={{ status: item.approval_status, rejection_reason: item.rejection_reason }} />
                      </td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </div>
  );
}

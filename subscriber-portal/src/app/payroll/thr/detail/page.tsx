'use client';

import { useCallback, useEffect, useState } from 'react';
import { apiErrorMessage, apiRequest } from '@/lib/api';
import { DataTable, employeeColumn, PageShell, rupiah, SearchBox, StatusBadge, tanggal, useNotice } from '@/components/payroll/shared';

const thisYear = new Date().getFullYear();

export default function DetailTHRPage() {
  const [notice, notify] = useNotice();
  const [rows, setRows] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState('');
  const [year, setYear] = useState('');
  const [department, setDepartment] = useState('');

  const load = useCallback(async () => {
    try {
      setRows(await apiRequest<any[]>(`/payroll/thr${year ? `?year=${year}` : ''}`));
    } catch (e) {
      notify(apiErrorMessage(e, 'Gagal memuat data THR'), 'error');
    } finally {
      setLoading(false);
    }
  }, [year, notify]);
  useEffect(() => { load(); }, [load]);

  const departments = [...new Set(rows.map(r => r.department).filter(Boolean))];
  const shown = rows.filter(r => (!department || r.department === department) && (r.employee_name || '').toLowerCase().includes(search.toLowerCase()));

  return (
    <PageShell
      title="Detail THR" subtitle="Perhitungan THR yang tersimpan per karyawan" notice={notice}
      tools={<>
        <SearchBox value={search} onChange={setSearch} />
        <select className="erp-select" value={year} onChange={e => setYear(e.target.value)} style={{ width: 130 }} aria-label="Tahun">
          <option value="">Semua tahun</option>
          {[1, 0, -1, -2].map(n => <option key={n} value={thisYear + n}>{thisYear + n}</option>)}
        </select>
        <select className="erp-select" value={department} onChange={e => setDepartment(e.target.value)} style={{ width: 160 }} aria-label="Departemen">
          <option value="">Semua departemen</option>
          {departments.map(d => <option key={d} value={d}>{d}</option>)}
        </select>
      </>}
      footer={<><span>{shown.length} data THR</span><strong>Total: {rupiah(shown.reduce((s, r) => s + r.thr_amount, 0))}</strong></>}
    >
      <div className="erp-card">
        <DataTable loading={loading} rows={shown} empty="Belum ada data THR" columns={[
          employeeColumn,
          { label: 'Tahun', render: r => r.year },
          { label: 'Masa kerja', align: 'right', render: r => `${r.work_months} bulan` },
          { label: 'Dasar THR', align: 'right', render: r => rupiah(r.base_salary) },
          { label: 'THR', align: 'right', render: r => <strong>{rupiah(r.thr_amount)}</strong> },
          { label: 'PPh 21', align: 'right', render: r => rupiah(r.tax_amount) },
          { label: 'Diterima', align: 'right', render: r => rupiah(r.net_amount) },
          { label: 'Dibayar', render: r => tanggal(r.paid_at) },
          { label: 'Status', align: 'center', render: r => <StatusBadge row={r} /> },
        ]} />
      </div>
    </PageShell>
  );
}

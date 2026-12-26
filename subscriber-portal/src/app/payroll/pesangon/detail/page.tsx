'use client';

import { useCallback, useEffect, useState } from 'react';
import { CheckCircle, Wallet, XCircle } from 'lucide-react';
import { apiErrorMessage, apiRequest } from '@/lib/api';
import { usePerm } from '@/components/PermissionGate';
import { alasan } from '@/components/payroll/reasons';
import { DataTable, employeeColumn, PageShell, rupiah, SearchBox, StatusBadge, statusLabel, tanggal, useNotice } from '@/components/payroll/shared';

export default function DetailPesangonPage() {
  const approver = usePerm('/payroll/persetujuan/payroll-run');
  const payer = usePerm('/payroll/persetujuan/disbursement');
  const mayApprove = approver.canCreate || approver.canUpdate;
  const [notice, notify] = useNotice();
  const [rows, setRows] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [busy, setBusy] = useState(false);
  const [search, setSearch] = useState('');
  const [status, setStatus] = useState('');

  const load = useCallback(async () => {
    try {
      setRows(await apiRequest<any[]>('/payroll/severance'));
    } catch (e) {
      notify(apiErrorMessage(e, 'Gagal memuat data pesangon'), 'error');
    } finally {
      setLoading(false);
    }
  }, [notify]);
  useEffect(() => { load(); }, [load]);

  const act = async (row: any, action: string, question: string, done: string) => {
    if (!confirm(question)) return;
    setBusy(true);
    try {
      await apiRequest(`/payroll/severance/${row.id}/${action}`, { method: 'POST' });
      notify(done);
      load();
    } catch (e) {
      notify(apiErrorMessage(e, 'Gagal memproses pesangon'), 'error');
    } finally {
      setBusy(false);
    }
  };

  const shown = rows.filter(r => (!status || r.status === status) && (r.employee_name || '').toLowerCase().includes(search.toLowerCase()));

  return (
    <PageShell
      title="Detail Pesangon" subtitle="Perhitungan pesangon yang tersimpan, persetujuan, dan pembayarannya" notice={notice}
      tools={<>
        <SearchBox value={search} onChange={setSearch} />
        <select className="erp-select" value={status} onChange={e => setStatus(e.target.value)} style={{ width: 150 }} aria-label="Status">
          <option value="">Semua status</option>
          {['DRAFT', 'APPROVED', 'REJECTED', 'PAID'].map(s => <option key={s} value={s}>{statusLabel(s)}</option>)}
        </select>
      </>}
      footer={<><span>{shown.length} data pesangon</span><strong>Total: {rupiah(shown.filter(r => r.status !== 'REJECTED').reduce((s, r) => s + r.total_amount, 0))}</strong></>}
    >
      <div className="erp-card">
        <DataTable
          loading={loading} rows={shown} empty="Belum ada data pesangon"
          columns={[
            employeeColumn,
            { label: 'Berhenti', render: r => tanggal(r.termination_date) },
            { label: 'Alasan', render: r => alasan(r.reason_code) },
            { label: 'Pesangon', align: 'right', render: r => rupiah(r.pesangon_amount) },
            { label: 'Penghargaan', align: 'right', render: r => rupiah(r.upmk_amount) },
            { label: 'Penggantian hak', align: 'right', render: r => rupiah(r.uph_amount) },
            { label: 'PPh 21', align: 'right', render: r => rupiah(r.tax_amount) },
            { label: 'Diterima', align: 'right', render: r => <strong>{rupiah(r.net_amount ?? r.total_amount)}</strong> },
            { label: 'Status', align: 'center', render: r => <StatusBadge row={r} /> },
          ]}
          actions={row => (
            <>
              {mayApprove && row.status === 'DRAFT' && (
                <button className="erp-btn-icon" title="Setujui" disabled={busy}
                  onClick={() => act(row, 'approve', `Setujui pesangon ${row.employee_name} sebesar ${rupiah(row.total_amount)}? Bebannya langsung dijurnal.`, 'Pesangon disetujui dan dijurnal')}><CheckCircle size={15} color="#16a34a" /></button>
              )}
              {mayApprove && (row.status === 'DRAFT' || row.status === 'APPROVED') && (
                <button className="erp-btn-icon" title="Tolak" disabled={busy}
                  onClick={() => act(row, 'reject', `Tolak pesangon ${row.employee_name}?${row.status === 'APPROVED' ? ' Jurnalnya akan dibalik.' : ''}`, 'Pesangon ditolak')}><XCircle size={15} color="#dc2626" /></button>
              )}
              {(payer.canCreate || payer.canUpdate) && row.status === 'APPROVED' && (
                <button className="erp-btn-icon" title="Bayar" disabled={busy}
                  onClick={() => act(row, 'pay', `Tandai pesangon ${row.employee_name} sudah dibayar? Pembayarannya dijurnal hari ini.`, 'Pembayaran pesangon dijurnal')}><Wallet size={15} color="#2563eb" /></button>
              )}
            </>
          )}
        />
      </div>
    </PageShell>
  );
}
